"""
Find real profile pictures for the VCR STORY map explorer.

Run on YOUR computer (needs internet):
    pip install pillow
    python find_avatars.py

Reads data.json, writes avatars/<id>.webp, avatars.json, avatars_report.json and
avatars_preview.html (open that one in a browser to eyeball the results).

How it works
  Every FollowBoard stream page is a timeline of everyone who was live at the same time, and each
  entry on it carries that streamer's id ("slug", identical to your player id) and their avatar URL.
  So the script
    1. reads those entries from every page already saved in .cache/,
    2. downloads the page of any player that no cached page mentions (and reads that too),
    3. looks each player up by id and downloads exactly that picture.
  Your own pictures always win over what the pages say, for players with no FollowBoard page:
    - drop image files into a manual_avatars/ folder, named after the player's id (s-0123.png)
      or exactly after the player's name (小森めと.jpg), or
    - avatars_manual.json: {"<id or name>": "https://image-url"} or {"<id or name>": "path/to/file.jpg"}
  Every image must be roughly square and at least 40px, and is saved as a 96x96 webp.
  Pictures that are already saved are kept if they came from the same URL; anything else is redone,
  so it is safe to run this on top of results from the older scripts.

Options
  --debug ID    show what the pages say about one player (id or name) and exit
  --dry-run     work out which players resolve, without downloading any pictures
  --workers 8   parallel picture downloads
  --delay 1.0   seconds between FollowBoard page requests (only for pages that are not cached)
"""
import argparse, glob, hashlib, html as htmllib, io, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("This script needs Pillow:  pip install pillow")

BASE = "https://followboard.jp"
UA = {"User-Agent": "Mozilla/5.0 (VCR-STORY-map-explorer avatar finder)"}
CACHE = ".cache"
SIZE = 96

# one streamer entry inside a page's embedded data (after HTML-unescaping)
ENTRY = re.compile(
    r'"slug":\[0,"(s-\d+)"\],"displayName":\[0,"([^"]*)"\],"isGroup":\[0,(?:true|false)\]'
    r'(?:,"avatarUrl":\[0,"([^"]*)"\])?')


def get(url, binary=False, timeout=30, retries=2):
    last = None
    for n in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
            return data if binary else data.decode("utf-8", "replace")
        except Exception as e:
            last = e
            time.sleep(1 + n)
    raise last


def clean_url(u):
    return u.replace("\\u0026", "&").replace("&amp;", "&").rstrip("\\")


def scan_entries(doc):
    """{slug: (displayName, avatarUrl or None)} for every streamer mentioned on one page."""
    out = {}
    for slug, name, av in ENTRY.findall(htmllib.unescape(doc)):
        av = clean_url(av) if av else None
        if slug not in out or (av and not out[slug][1]):
            out[slug] = (name, av)
    return out


def merge(into, found):
    for slug, (name, av) in found.items():
        if slug not in into or (av and not into[slug][1]):
            into[slug] = (name, av)


def read_cache():
    amap = {}
    for f in glob.glob(os.path.join(CACHE, "*.html")):
        merge(amap, scan_entries(open(f, encoding="utf-8", errors="replace").read()))
    return amap


def fetch_page(p):
    os.makedirs(CACHE, exist_ok=True)
    doc = get(BASE + p["fb"])
    open(os.path.join(CACHE, p["id"] + ".html"), "w", encoding="utf-8").write(doc)
    return doc


def square(im):
    w, h = im.size
    return min(w, h) >= 40 and 0.85 <= w / h <= 1.18


def flatten(im):
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.alpha_composite(im)
        im = bg
    return im.convert("RGB")


def norm(s):
    return re.sub(r"[\W_]+", "", s.lower())


def folder_images():
    """{normalised file name: path} for pictures dropped into manual_avatars/."""
    out = {}
    for f in sorted(glob.glob(os.path.join("manual_avatars", "*"))):
        stem, ext = os.path.splitext(os.path.basename(f))
        if ext.lower() in (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"):
            out[norm(stem)] = f
    return out


def is_local(src):
    return not re.match(r"https?://", src)


def download(pid, url):
    """Fetch (or read, for a local file), validate and save one picture. Returns the saved path."""
    raw = open(url, "rb").read() if is_local(url) else get(url, binary=True)
    im = Image.open(io.BytesIO(raw))
    im.load()
    if not square(im):
        raise ValueError(f"not avatar-shaped ({im.size[0]}x{im.size[1]})")
    dest = f"avatars/{pid}.webp"
    ImageOps.fit(flatten(im), (SIZE, SIZE), Image.LANCZOS).save(dest, "WEBP", quality=82)
    return dest


def still_good(path):
    try:
        with Image.open(path) as im:
            return square(im)
    except Exception:
        return False


def write_preview(players, result):
    cells = "".join(
        f'<div><img src="{result[p["id"]]}" width="72" height="72"><br>{htmllib.escape(p["name"])}</div>'
        for p in players if p["id"] in result)
    open("avatars_preview.html", "w", encoding="utf-8").write(
        "<meta charset=utf-8><title>avatars</title><style>body{font:12px sans-serif;display:flex;"
        "flex-wrap:wrap;gap:12px;background:#111;color:#ddd;padding:12px}div{width:92px;text-align:center}"
        "img{border-radius:50%;background:#333}</style>" + cells)


def save_json(path, obj):
    json.dump(obj, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--debug")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--delay", type=float, default=1.0)
    a = ap.parse_args()
    os.chdir(os.path.dirname(os.path.abspath(__file__)))

    players = json.load(open("data.json", encoding="utf-8"))["players"]
    manual = json.load(open("avatars_manual.json", encoding="utf-8")) if os.path.exists("avatars_manual.json") else {}
    report = json.load(open("avatars_report.json", encoding="utf-8")) if os.path.exists("avatars_report.json") else {}

    amap = read_cache()
    print(f"Read {len(amap)} streamers from {len(glob.glob(os.path.join(CACHE, '*.html')))} cached pages.")

    if a.debug:
        p = next(x for x in players if x["id"] == a.debug or x["name"] == a.debug)
        print(p["name"], p["id"], BASE + p.get("fb", ""))
        print("  page data:", amap.get(p["id"], "not found in any cached page"))
        print("  manual   :", manual.get(p["id"]) or manual.get(p["name"]))
        return

    files = folder_images()
    used_files = set()

    def manual_url(p):
        src = manual.get(p["id"]) or manual.get(p["name"])
        if not src:
            for key in (norm(p["id"]), norm(p["name"])):
                if key in files:
                    src = files[key]
                    break
        if src:
            used_files.add(src)
        return src

    # players that no cached page mentions: fetch their own page (it always lists the player itself)
    lookup = [p for p in players if not manual_url(p) and not (amap.get(p["id"]) or (0, None))[1] and p.get("fb")]
    if lookup and not a.dry_run:
        print(f"{len(lookup)} players are not in the cached pages, fetching their pages...")
        for i, p in enumerate(lookup, 1):
            try:
                time.sleep(a.delay)
                merge(amap, scan_entries(fetch_page(p)))
                print(f"[page {i}/{len(lookup)}] {p['name']}: ok")
            except Exception as e:
                print(f"[page {i}/{len(lookup)}] {p['name']}: {e}")

    # decide the URL for every player
    todo, result, missing, kept = [], {}, [], 0
    for p in players:
        pid = p["id"]
        url, source = manual_url(p), "manual"
        if not url:
            url, source = (amap.get(pid) or (None, None))[1], "followboard"
        if not url:
            missing.append(f'{pid} {p["name"]}')
            continue
        path = f"avatars/{pid}.webp"
        if not is_local(url):
            pass
        elif not os.path.exists(url):
            print(f"{p['name']}: file not found: {url}")
            missing.append(f'{pid} {p["name"]}')
            continue
        if not is_local(url) and os.path.exists(path) and report.get(pid, {}).get("url") == url and still_good(path):
            result[pid] = path
            kept += 1
        else:
            todo.append((p, url, source))
    print(f"{len(players)} players: {kept} already correct, {len(todo)} to download, {len(missing)} without any picture URL.")
    for f in files.values():
        if f not in used_files:
            print(f"Note: {f} matches no player. Rename it to a player id (s-0123) or the exact player name.")

    if a.dry_run:
        print("Dry run, nothing downloaded.")
        if missing:
            print("No picture URL for:", ", ".join(missing))
        return

    os.makedirs("avatars", exist_ok=True)
    failed, done = [], 0
    with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
        futs = {ex.submit(download, p["id"], url): (p, url, source) for p, url, source in todo}
        for fut in as_completed(futs):
            p, url, source = futs[fut]
            done += 1
            try:
                result[p["id"]] = fut.result()
                report[p["id"]] = {"name": p["name"], "source": source, "url": url}
                print(f"[{done}/{len(todo)}] {p['name']}: ok")
            except Exception as e:
                failed.append(f'{p["id"]} {p["name"]}')
                print(f"[{done}/{len(todo)}] {p['name']}: {e}")
            if done % 20 == 0:
                save_json("avatars.json", result)
                save_json("avatars_report.json", report)

    # tidy up: forget reports of pictures we no longer have, delete saved files nobody uses
    report = {k: v for k, v in report.items() if k in result}
    for f in glob.glob("avatars/s-*.webp"):
        if os.path.basename(f)[:-5] not in result:
            try:
                os.remove(f)
            except OSError:
                pass
    result = dict(sorted(result.items()))
    save_json("avatars.json", result)
    save_json("avatars_report.json", report)
    write_preview(players, result)

    # identical pictures for different players are possible (shared default avatars), so only report
    groups = {}
    for p in players:
        if p["id"] in result:
            groups.setdefault(hashlib.sha1(open(result[p["id"]], "rb").read()).hexdigest(), []).append(p["name"])
    same = [g for g in groups.values() if len(g) > 1]

    print(f"\nDone: {len(result)} pictures, {len(missing) + len(failed)} missing. Open avatars_preview.html to check them.")
    if same:
        print("Players that ended up with an identical picture (probably a shared default avatar):")
        for g in same:
            print("  ", ", ".join(g))
    if missing or failed:
        print("Still missing (id name). Put a picture named <id>.png in manual_avatars/, or add")
        print('{"id": "https://image-url"} / {"id": "path/to/file.jpg"} to avatars_manual.json, then run again:')
        print("\n".join("  " + m for m in missing + failed))


if __name__ == "__main__":
    main()