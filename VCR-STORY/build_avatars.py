"""
Build avatars.json (+ an avatars/ folder) for the VCR STORY map explorer.

Run this on YOUR computer (it needs internet):
    pip install pillow            # optional, only to shrink images
    python build_avatars.py       # reads data.json, writes avatars/ and avatars.json

How it finds each picture, in order:
  1. avatars_manual.json  ->  {"<player id or name>": "https://...profile_image-300x300.png"}
  2. the player's FollowBoard stream page (the "fb" path in data.json): og:image, then the
     first Twitch / YouTube avatar URL found in the page.
Players it cannot resolve are listed at the end; the site simply shows the coloured dot for them.

Options:
  --hotlink   store the original image URLs instead of downloading copies
  --debug ID  print every candidate image URL found on one player's page (e.g. --debug s-0011)
  --delay 1.0 seconds between FollowBoard requests (be polite)
"""
import argparse, io, json, os, re, sys, time, urllib.request

BASE = "https://followboard.jp"
UA = {"User-Agent": "Mozilla/5.0 (VCR-STORY-map-explorer avatar builder)"}
PAT = [
    r"https://static-cdn\.jtvnw\.net/jtv_user_pictures/[^\"'\s\\)<>]+",
    r"https://yt3\.(?:ggpht|googleusercontent)\.com/[^\"'\s\\)<>]+",
]

def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read()
    return data if binary else data.decode("utf-8", "replace")

def candidates(html):
    out = []
    m = re.search(r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)', html) \
        or re.search(r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image', html)
    if m and "/images/og/" not in m.group(1):
        out.append(m.group(1))
    for p in PAT:
        out += re.findall(p, html)
    seen, uniq = set(), []
    for u in out:
        u = u.replace("\\u0026", "&").replace("&amp;", "&")
        if u not in seen:
            seen.add(u); uniq.append(u)
    return uniq

def save_image(url, dest_base):
    raw = get(url, binary=True)
    try:
        from PIL import Image
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        im.thumbnail((96, 96))
        dest = dest_base + ".webp"
        im.save(dest, "WEBP", quality=82)
    except ImportError:
        ext = os.path.splitext(url.split("?")[0])[1] or ".png"
        dest = dest_base + ext
        open(dest, "wb").write(raw)
    return dest.replace("\\", "/")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--hotlink", action="store_true")
    ap.add_argument("--debug")
    ap.add_argument("--delay", type=float, default=1.0)
    a = ap.parse_args()
    here = os.path.dirname(os.path.abspath(__file__))
    os.chdir(here)
    players = json.load(open("data.json", encoding="utf-8"))["players"]
    manual = json.load(open("avatars_manual.json", encoding="utf-8")) if os.path.exists("avatars_manual.json") else {}
    result = json.load(open("avatars.json", encoding="utf-8")) if os.path.exists("avatars.json") else {}
    os.makedirs("avatars", exist_ok=True)

    if a.debug:
        p = next(x for x in players if x["id"] == a.debug or x["name"] == a.debug)
        print(p["name"], BASE + p["fb"])
        for u in candidates(get(BASE + p["fb"])): print(" ", u)
        return

    missing = []
    for i, p in enumerate(players, 1):
        pid = p["id"]
        if pid in result:
            continue
        url = manual.get(pid) or manual.get(p["name"])
        try:
            if not url and p.get("fb"):
                time.sleep(a.delay)
                c = candidates(get(BASE + p["fb"]))
                url = c[0] if c else None
            if not url:
                missing.append(p["name"]); print(f"[{i}/{len(players)}] {p['name']}: no image found"); continue
            result[pid] = url if a.hotlink else save_image(url, f"avatars/{pid}")
            print(f"[{i}/{len(players)}] {p['name']}: ok")
        except Exception as e:
            missing.append(p["name"]); print(f"[{i}/{len(players)}] {p['name']}: {e}")
        if i % 10 == 0:
            json.dump(result, open("avatars.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    json.dump(result, open("avatars.json", "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"\nDone: {len(result)} pictures, {len(missing)} missing.")
    if missing:
        print("Missing (add to avatars_manual.json as {\"name\": \"image url\"} and run again):")
        print(", ".join(missing))

if __name__ == "__main__":
    main()
