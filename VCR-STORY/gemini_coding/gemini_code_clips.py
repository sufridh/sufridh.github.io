"""Code the VCR STORY video sample with Gemini, blind, using CODEBOOK.md.

Run on your own computer:
    pip install google-genai
    python gemini_code_clips.py --dry-run          # shows what it would send, no API calls
    python gemini_code_clips.py --only-calibration # the 35 clips you also code by hand
    python gemini_code_clips.py                    # every clip with a YouTube link

Your API key: save it alone in a text file outside this folder (default
%USERPROFILE%\\.secrets\\gemini_key.txt, or pass --key-file). The script reads it only
to start the Gemini client and never prints or saves it. Never put the key in this
folder: it sits inside your public github.io repository.

Gemini only sees YouTube links (public videos). Twitch-only clips are listed in
gemini_skipped.csv for you to code by hand. The answer key is never read.
Results are appended to gemini_codes.csv, so you can stop and run again: clips
already done are skipped.
"""
import argparse
import csv
import json
import random
import re
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlparse

HERE = Path(__file__).resolve().parent
CODEBOOK = (HERE / "CODEBOOK.md").read_text(encoding="utf-8")

TOGETHER = ["yes", "no", "unclear"]
WHAT = ["conversation", "brief", "nearby_no_contact", "apart", "no_video"]
IDENT = ["name_heard", "name_tag", "voice", "outfit_or_vehicle", "not_identified"]

PROMPT = """You are a research assistant coding one clip from a GTA V roleplay stream (VCR STORY 2026, Japanese).
Follow this codebook exactly.

{codebook}

This video is the live stream of {pov}. The clip you see is the coding window.
Question: did {pov} and {other} interact in this window?
{other} is another streamer; their in-game character may use a different name, so say how you identified them.
Judge only what you can see or hear. If you cannot identify {other}, use "unclear" and "apart" or "no_video" as appropriate, and say so.
Give the time of your main evidence as mm:ss from the start of the clip, and quote or describe it briefly (Japanese quotes are fine).
Return JSON only."""

SCHEMA = {
    "type": "object",
    "properties": {
        "together_on_screen": {"type": "string", "enum": TOGETHER},
        "what_happened": {"type": "string", "enum": WHAT},
        "evidence_time": {"type": "string", "description": "mm:ss from the start of the clip, or empty"},
        "evidence": {"type": "string", "description": "short quote or description of the main evidence"},
        "identified_other_by": {"type": "string", "enum": IDENT},
        "confidence": {"type": "number", "description": "0 to 1"},
    },
    "required": ["together_on_screen", "what_happened", "evidence", "identified_other_by", "confidence"],
}

OUT_FIELDS = ["clip_id", "pov", "run", "model", "video_id", "start_s", "end_s",
              "together_on_screen", "what_happened", "evidence_time", "evidence",
              "identified_other_by", "confidence", "video_tokens", "audio_tokens", "text_tokens", "error"]

PROBE = """This is a clip from the live stream of {pov} playing GTA V roleplay (VCR STORY).
To prove you are watching the clip itself, describe exactly what is on screen and what is said at
00:30, 01:30 and 02:30 from the start of the clip: the place, vehicles, characters, any on-screen text
or overlay, and a short quote of speech (Japanese is fine). If you cannot see the video, say so plainly."""


def youtube_parts(url):
    """Return (clean watch URL, start seconds) for a YouTube link, else None."""
    if not url or "youtu" not in url:
        return None
    u = urlparse(url)
    q = parse_qs(u.query)
    vid = q.get("v", [None])[0] or (u.path.strip("/") if "youtu.be" in u.netloc else None)
    if not vid:
        return None
    t = q.get("t", ["0"])[0]
    m = re.fullmatch(r"(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?", t)
    secs = int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + int(m.group(3) or 0) if m else 0
    return f"https://www.youtube.com/watch?v={vid}", secs, vid


def minutes(text):
    m = re.search(r"(\d+(?:\.\d+)?)\s*min", text or "")
    return float(m.group(1)) if m else 3.0


def calibration_ids(rows, n=35, seed=20261221):
    """A fixed random sample of clips that have a YouTube link, for you to code by hand too."""
    yt = [r["clip_id"] for r in rows if youtube_parts(r["video_A"]) or youtube_parts(r["video_B"])]
    return sorted(random.Random(seed).sample(yt, min(n, len(yt))))


def make_client(key_file):
    from google import genai  # pip install google-genai
    return genai.Client(api_key=Path(key_file).expanduser().read_text(encoding="utf-8").strip())


def describe(e, key_file):
    """Google's own error message, short, with the key removed in case it ever appears."""
    parts = [type(e).__name__, str(getattr(e, "code", "") or ""), str(getattr(e, "status", "") or ""),
             str(getattr(e, "message", "") or e)]
    msg = " ".join(p for p in parts if p)[:400]
    try:
        key = Path(key_file).expanduser().read_text(encoding="utf-8").strip()
        if key:
            msg = msg.replace(key, "[key]")
    except OSError:
        pass
    return msg


def ask(client, model, url, start, end, pov, other):
    """One Gemini call. Returns the parsed answer, or raises with a short message only."""
    from google.genai import types
    # Clip times only work in "static" processing (Google's docs), so ask for it explicitly.
    video = types.Part(file_data=types.FileData(file_uri=url, mime_type="video/mp4"),
                       video_metadata=types.VideoMetadata(start_offset=f"{start}s", end_offset=f"{end}s"),
                       media_processing=types.MediaProcessing.STATIC)
    text = PROMPT.format(codebook=CODEBOOK, pov=pov, other=other)
    resp = client.models.generate_content(
        model=model,
        contents=types.Content(parts=[video, types.Part(text=text)]),
        config=types.GenerateContentConfig(temperature=0, response_mime_type="application/json",
                                           response_schema=SCHEMA),
    )
    ans = json.loads(resp.text)
    ans.update(modality_tokens(resp))
    return ans


def modality_tokens(resp):
    """How many prompt tokens were video, audio and text: video 0 means Gemini did not watch the clip."""
    out = {"video_tokens": 0, "audio_tokens": 0, "text_tokens": 0}
    u = getattr(resp, "usage_metadata", None)
    for d in (getattr(u, "prompt_tokens_details", None) or []):
        m = str(getattr(d, "modality", "")).split(".")[-1].lower()
        if m in ("video", "audio", "text"):
            out[f"{m}_tokens"] += int(getattr(d, "token_count", 0) or 0)
    return out


def probe(client, model, url, start, end, pov):
    """Ask for checkable details of the clip, to verify by eye that Gemini really watched it."""
    from google.genai import types
    video = types.Part(file_data=types.FileData(file_uri=url, mime_type="video/mp4"),
                       video_metadata=types.VideoMetadata(start_offset=f"{start}s", end_offset=f"{end}s"),
                       media_processing=types.MediaProcessing.STATIC)
    resp = client.models.generate_content(model=model, contents=types.Content(parts=[video, types.Part(text=PROBE.format(pov=pov))]),
                                          config=types.GenerateContentConfig(temperature=0))
    return resp.text, modality_tokens(resp)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--sheet", default=str(HERE / "video_coding_sheet.csv"))
    ap.add_argument("--out", default=str(HERE / "gemini_codes.csv"))
    ap.add_argument("--key-file", default=str(Path.home() / ".secrets" / "gemini_key.txt"))
    ap.add_argument("--model", default="gemini-3.5-flash-lite", help="any Gemini model that accepts video (3.5 Flash-Lite worked on the free tier on 21 Dec when the bigger models were busy)")
    ap.add_argument("--runs", type=int, default=2, help="repeat each call to check consistency")
    ap.add_argument("--only-calibration", action="store_true")
    ap.add_argument("--limit", type=int, default=0, help="stop after this many clips (0 = all)")
    ap.add_argument("--pause", type=float, default=4.0, help="seconds between calls")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--probe", default="", help="clip id: check by eye that Gemini really sees that clip")
    a = ap.parse_args()

    rows = list(csv.DictReader(open(a.sheet, encoding="utf-8-sig")))
    cal = calibration_ids(rows)
    (HERE / "calibration_clips.txt").write_text("\n".join(cal) + "\n", encoding="utf-8")
    if a.only_calibration:
        rows = [r for r in rows if r["clip_id"] in cal]

    if a.probe:
        r = next((r for r in rows if r["clip_id"] == a.probe), None)
        side = r and next(((r[f"player_{s}"], youtube_parts(r[f"video_{s}"])) for s in "AB" if youtube_parts(r[f"video_{s}"])), None)
        if not side:
            print(f"{a.probe}: not found or no YouTube link"); return
        pname, (url, s0, vid) = side
        text, tok = probe(make_client(a.key_file), a.model, url, s0, s0 + 180, pname)
        m, s = divmod(s0, 60); h, m = divmod(m, 60)
        print(f"Open https://youtu.be/{vid}?t={s0} (starts at {h}:{m:02d}:{s:02d}) and compare:\n")
        print(text)
        print(f"\nTokens sent: video {tok['video_tokens']}, audio {tok['audio_tokens']}, text {tok['text_tokens']}. "
              "Video 0 means it did not watch the clip.")
        return

    done = set()
    out = Path(a.out)
    if out.exists():
        old = list(csv.DictReader(open(out, encoding="utf-8-sig")))
        if old and set(OUT_FIELDS) - set(old[0]):   # older file: add the new columns
            with open(out, "w", newline="", encoding="utf-8-sig") as f:
                w = csv.DictWriter(f, fieldnames=OUT_FIELDS); w.writeheader()
                w.writerows({k: r.get(k, "") for k in OUT_FIELDS} for r in old)
        for r in csv.DictReader(open(out, encoding="utf-8-sig")):
            if not r["error"] and str(r.get("video_tokens", "")).isdigit() and int(r["video_tokens"]) > 0:
                done.add((r["clip_id"], r["pov"], r["run"]))   # rows without video tokens are redone

    jobs, skipped = [], []
    for r in rows:
        win = int(minutes(r["watch_for"]) * 60) + 30          # the window plus the 15 s lead and 15 s spare
        sides = []
        for pov, other, link in (("A", "B", r["video_A"]), ("B", "A", r["video_B"])):
            yt = youtube_parts(link)
            if yt:
                sides.append((pov, r[f"player_{pov}"], r[f"player_{other}"], yt))
        if not sides:
            skipped.append(r["clip_id"])
            continue
        for pov, pname, oname, (url, s0, vid) in sides:
            for run in range(1, a.runs + 1):
                if (r["clip_id"], pov, str(run)) not in done:
                    jobs.append((r["clip_id"], pov, run, pname, oname, url, s0, s0 + win, vid))

    with open(HERE / "gemini_skipped.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["clip_id", "reason"]); w.writerows([c, "no YouTube link: code by hand"] for c in skipped)

    clips = sorted({j[0] for j in jobs})
    if a.limit:
        keep = set(clips[:a.limit]); jobs = [j for j in jobs if j[0] in keep]
    print(f"{len({j[0] for j in jobs})} clips, {len(jobs)} calls to make; {len(skipped)} Twitch-only clips left for you; "
          f"calibration sample in calibration_clips.txt")
    if a.dry_run:
        for j in jobs[:10]:
            print(f"  {j[0]} POV {j[1]} run {j[2]}: {j[5]} from {j[6]} s to {j[7]} s, {j[3]} with {j[4]}")
        return
    if not jobs:
        return

    client = make_client(a.key_file)
    new = not out.exists()
    with open(out, "a", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=OUT_FIELDS)
        if new:
            w.writeheader()
        for k, (cid, pov, run, pname, oname, url, s0, s1, vid) in enumerate(jobs, 1):
            row = {"clip_id": cid, "pov": pov, "run": run, "model": a.model, "video_id": vid,
                   "start_s": s0, "end_s": s1, "error": ""}
            for attempt in range(3):
                try:
                    ans = ask(client, a.model, url, s0, s1, pname, oname)
                    row.update({k2: ans.get(k2, "") for k2 in OUT_FIELDS if k2 in ans})
                    row["error"] = "" if ans.get("video_tokens", 0) > 0 else "no video tokens: Gemini did not watch the clip"
                    break
                except Exception as e:
                    row["error"] = describe(e, a.key_file)
                    print(f"    attempt {attempt + 1}: {row['error']}")
                    if getattr(e, "code", None) in (400, 403, 404):
                        break  # a request problem: trying again won't help
                    time.sleep(60 * (attempt + 1) if getattr(e, "code", None) in (429, 503) else a.pause * (attempt + 2))
            w.writerow(row); f.flush()
            print(f"[{k}/{len(jobs)}] {cid} POV {pov} run {run}: "
                  f"{row.get('what_happened') or '-'} / {row.get('together_on_screen') or '-'}"
                  f"  (video tokens {row.get('video_tokens', '-')}) {row['error']}")
            time.sleep(a.pause)
    print(f"Saved to {out.name}. Rows with an error are tried again on the next run.")


if __name__ == "__main__":
    sys.exit(main())
