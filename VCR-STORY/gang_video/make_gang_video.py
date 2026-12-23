"""VCR STORY 2026: where the five gangs were on 16-19 Dec, and how their heists went.

Makes an MP4 (1920x1080) and a GIF (800x450) from FollowBoard's archive.

    pip install numpy pandas opencv-python pillow
    (and ffmpeg: winget install Gyan.FFmpeg)
    py make_gang_video.py --raw-dir path\\to\\raw_daily_archives

Options:
    --map gta_atlas.webp  draw the 3145 x 4096 GTA V atlas under the data instead of
                          the player-trail drawing (the atlas FollowBoard uses)
    --trails trails.png   the player-trail drawing (default: trails.png next to this script)
    --out NAME            output name without extension (default: vcr_gang_nights)

Each night: the whole night's turf glow builds up, the view zooms into one moment when a
gang moved out together (found in the data, or set in MOMENTS), then the night's heists.

Everything you are likely to want to change is near the top: the text, the colours,
the heist record, and draw_member(), which draws each gang member on the map.
"""
import argparse
import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
import pandas as pd
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent

# ---------------------------------------------------------------- text you may edit
TITLE = "VCR STORY 2026 · gang activity"
SUBTITLE = "Where members of the five gangs were on 16–19 Dec, and how each gang's heists went"
INTRO = ("Gang activity, 16–19 Dec",
         "For each night: where every gang spent its time, then a closer look at one moment when a crew moved out together.")
DAY_NOTES = {   # shown at the end of each night; checked against @Sanzou3506's heist record
    4: "16 Dec: 4 heists. Paulownia Crane's airfield job succeeded and Snow Rabbit's partly; "
       "SHENRIR's and Foxy Tempest's jewellery store jobs both failed.",
    5: "17 Dec: 13 heists, 9 at least partly successful. Snow Rabbit succeeded at the jewellery store twice, "
       "Capella failed there twice, and SHENRIR's Union Depository attempt failed.",
    6: "18 Dec: 11 heists, 10 successful. Capella succeeded three times, and SHENRIR's second attempt "
       "at the Union Depository worked.",
    7: "19 Dec: 16 heists. 5 failed, 3 are unconfirmed and the rest at least partly worked. The oil rig was "
       "hit for the first time: twice by Paulownia Crane, once by SHENRIR.",
}
# The ending. Numbers in {braces} are computed from the data when the video is made.
ENDING = {
    "paper": ("On paper", "How each crew was rated when the gangs formed. Foxy Tempest looked strongest; "
              "Paulownia Crane and Snow Rabbit shared last place."),
    "streets": ("On the streets", "Share of heists that did not fail, 16–19 Dec. The crew rated joint-lowest "
                "comes out on top, and the highest-rated one drops into the bottom group."),
    "pc": ("Paulownia Crane: less time out, fewer mistakes",
           ["Members on the map, in total: {pc_hours:.0f} hours, the least of any gang",
            "Distance covered per member-hour: {pc_kmh:.1f} km, the least of any gang",
            "Heists that failed: {pc_failed} of {pc_heists}, the fewest of any gang"]),
    "ft": ("Foxy Tempest: strongest crew, most scattered",
           ["Time a member had a gang-mate within 50 m: {ft_mate:.0f}%, the least of any gang",
            "Heists attempted: {ft_heists}, the fewest of any gang",
            "Heists that failed: {ft_failed} of {ft_heists}"]),
    "close": ("20 Dec is already in the archive",
              "Four nights is a small sample, and the heist record is fan-made. "
              "The next update will show whether Paulownia Crane keeps it up."),
}
CREDITS = ["Crew rating: how each roster was rated when the gang formed. Heist record up to 19 Dec.",
           "Both are fan-made and unofficial, by @Sanzou3506. Positions from FollowBoard's archive:",
           "only members who were streaming at the time appear on the map."]
# One moment per night to look at closely: (gang, JST clock of the peak). None = find it in the data:
# the time when the most members of one gang were together, at least 400 m from where that gang spent most time.
MOMENTS = {4: None, 5: None, 6: None, 7: None}

# ---------------------------------------------------------------- gangs and heists
GANGS = {  # FollowBoard team label -> gang name
    "あっとチーム": "SHENRIR", "ままとも（みみたやチーム）": "Snow Rabbit", "巫神チーム": "Foxy Tempest",
    "千凛チーム": "Capella", "おなつのにびたしチーム": "Paulownia Crane",
    "SHENRIR": "SHENRIR", "Snow Rabbit": "Snow Rabbit", "Foxy Tempest": "Foxy Tempest",
    "Capella": "Capella", "Paulownia Crane": "Paulownia Crane"}
ORDER = ["Foxy Tempest", "SHENRIR", "Capella", "Snow Rabbit", "Paulownia Crane"]
COLOR = {"Foxy Tempest": "#ff9a3c", "SHENRIR": "#ff4d5e", "Capella": "#4da3ff",
         "Snow Rabbit": "#ff8fd1", "Paulownia Crane": "#b48cff"}
POWER = {"Foxy Tempest": 52.5, "SHENRIR": 49, "Capella": 44, "Snow Rabbit": 43.5, "Paulownia Crane": 43.5}
BOSS_SLUG = {"Foxy Tempest": "s-0258", "SHENRIR": "s-0846", "Capella": "s-0440",
             "Snow Rabbit": "s-0575", "Paulownia Crane": "s-0789"}
BOSS = {"Foxy Tempest": "巫神こん", "SHENRIR": "あっと", "Capella": "千凛あゆむ",
        "Snow Rabbit": "兎咲ミミ", "Paulownia Crane": "おなつのにびたし"}
# (day, target, outcome): F won, P partly, U unconfirmed, X failed. Source: @Sanzou3506, Day 7 ranking.
HEISTS = {
    "Paulownia Crane": [(4, "Airfield", "F"), (5, "Cruise ship", "P"), (5, "Airfield", "F"), (5, "Cruise ship", "P"),
                        (6, "Jewellery", "F"), (7, "Oil rig", "P"), (7, "Jewellery", "X"), (7, "Jewellery", "F"),
                        (7, "Oil rig", "F")],
    "Snow Rabbit": [(4, "Airfield", "P"), (5, "Airfield", "X"), (5, "Jewellery", "F"), (5, "Jewellery", "F"),
                    (6, "Cruise ship", "F"), (6, "Jewellery", "X"), (6, "Airfield", "F"), (7, "Jewellery", "U"),
                    (7, "Airfield", "X"), (7, "Cruise ship", "P"), (7, "Cruise ship", "F")],
    "SHENRIR": [(4, "Jewellery", "X"), (5, "Jewellery", "F"), (5, "Cruise ship", "F"), (5, "Union Depository", "X"),
                (6, "Airfield", "F"), (6, "Union Depository", "F"), (7, "Cruise ship", "X"), (7, "Oil rig", "F"),
                (7, "Airfield", "F")],
    "Capella": [(5, "Cruise ship", "F"), (5, "Jewellery", "X"), (5, "Jewellery", "X"), (6, "Cruise ship", "F"),
                (6, "Cruise ship", "F"), (6, "Airfield", "F"), (7, "Airfield", "U"), (7, "Jewellery", "U"),
                (7, "Union Depository", "X")],
    "Foxy Tempest": [(4, "Jewellery", "X"), (5, "Airfield", "F"), (6, "Airfield", "F"), (6, "Cruise ship", "F"),
                     (7, "Cruise ship", "X"), (7, "Airfield", "F")],
}
DAYS = {"2026-12-16": 4, "2026-12-17": 5, "2026-12-18": 6, "2026-12-19": 7}

# ---------------------------------------------------------------- layout and timing
WW, HH, MW = 1920, 1080, 1080           # frame size; the map is the square on the left
CX, CY, HS = 1300, 2860, 650            # the whole city: centre and half-size, in atlas pixels
WR = 2160                               # resolution of the city image that zooms crop from
FPS = 25
OVERVIEW_S, ZOOM_S, MOMENT_S, NOTE_S = 3.5, 1.2, 9.0, 5.0
BEFORE_MIN, AFTER_MIN = 25, 15          # the close look runs from 25 min before the peak to 15 min after
STEP = 30                               # seconds between position samples
TRANSFORM = dict(ax=0.3307388004537984, bx=1453.481940936805, ay=-0.3285708819940501, by=2761.5076498419553)
BG, PANEL, INK, SUB, ACCENT = (23, 18, 28), (30, 23, 36), (246, 240, 247), (203, 191, 211), (255, 107, 87)
GR = 270                                # glow grid across the whole city
M_PER_PX = 1 / TRANSFORM["ax"]          # metres per atlas pixel

FONT_FILES = {  # first file that exists is used; add your own paths here
    "bold": ["FiraSans-Bold.ttf", "C:/Windows/Fonts/seguisb.ttf", "C:/Windows/Fonts/arialbd.ttf",
             "/System/Library/Fonts/Supplemental/Arial Bold.ttf"],
    "regular": ["FiraSans-Regular.ttf", "C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf",
                "/System/Library/Fonts/Supplemental/Arial.ttf"],
    "japanese": ["NotoSansCJKjp-Medium.otf", "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc",
                 "/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc"],
}


def font(kind, size):
    for f in FONT_FILES[kind]:
        for p in (Path(f), HERE / f):
            if p.exists():
                return ImageFont.truetype(str(p), size)
    try:  # Linux and Mac: ask fontconfig
        fam = {"bold": "Fira Sans:style=Bold", "regular": "Fira Sans", "japanese": "Noto Sans CJK JP:style=Medium"}[kind]
        p = subprocess.run(["fc-match", "-f", "%{file}", fam], capture_output=True, text=True).stdout
        if p:
            return ImageFont.truetype(p, size)
    except OSError:
        pass
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if kind == "bold" else
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def fit_font(kind, size, text, width):
    """The largest font up to `size` in which `text` fits in `width` pixels."""
    f = font(kind, size)
    while size > 12 and f.getlength(text) > width:
        size -= 1; f = font(kind, size)
    return f


RGB = {g: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for g, h in COLOR.items()}
FULL = (CX, CY, HS)                     # a view: centre x, centre y, half-size (atlas pixels)


def to_screen(xy, view=FULL):
    vx, vy, vh = view; s = MW / (2 * vh)
    return np.stack([(xy[..., 0] - vx + vh) * s, (xy[..., 1] - vy + vh) * s], -1)


AVATAR_DIR = HERE.parent / "avatars"   # VCR-STORY/avatars/s-XXXX.webp; set by --avatars
_AV = {}


def avatar(slug, d):
    """(RGB array d x d, alpha mask d x d in 0..1) for a streamer's picture, or None if there is no file."""
    key = (slug, d)
    if key not in _AV:
        f = AVATAR_DIR / f"{slug}.webp"
        if not f.exists():
            _AV[key] = None
        else:
            im = np.asarray(Image.open(f).convert("RGB"))
            im = cv2.resize(im, (d, d), interpolation=cv2.INTER_AREA if d < im.shape[0] else cv2.INTER_CUBIC)
            mask = np.zeros((d * 4, d * 4), np.uint8)
            cv2.circle(mask, (d * 2, d * 2), d * 2 - 2, 255, -1, cv2.LINE_AA)
            mask = cv2.resize(mask, (d, d), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
            _AV[key] = (im, mask)
    return _AV[key]


def paste(img, pic, mask, cx, cy):
    """Alpha-blend pic (d x d) centred at (cx, cy) into img (RGB numpy array), clipped to the edges."""
    d = pic.shape[0]; x0, y0 = int(round(cx - d / 2)), int(round(cy - d / 2))
    a0, b0 = max(0, -x0), max(0, -y0); a1, b1 = min(d, img.shape[1] - x0), min(d, img.shape[0] - y0)
    if a1 <= a0 or b1 <= b0: return
    m = mask[b0:b1, a0:a1, None]; reg = img[y0 + b0:y0 + b1, x0 + a0:x0 + a1]
    reg[:] = (pic[b0:b1, a0:a1] * m + reg * (1 - m)).astype(np.uint8)


def ring_avatar(img, x, y, slug, color, d):
    """A d-pixel round picture in a ring of `color`; False if there is no picture."""
    av = avatar(slug, d)
    if av is None: return False
    c = (int(x * 16), int(y * 16))
    cv2.circle(img, c, (d // 2 + 5) * 16, (15, 10, 18), -1, cv2.LINE_AA, shift=4)
    cv2.circle(img, c, (d // 2 + 3) * 16, color, -1, cv2.LINE_AA, shift=4)
    paste(img, av[0], av[1], x, y)
    return True


# ======================================================================================
# HOOK 1: how one gang member is drawn on the map. To show something else for each
# member (an icon, a picture), change this function. `slug` is FollowBoard's id for the
# streamer (for example "s-0575"); `size` is the dot radius in pixels; `img` is the map
# as an RGB numpy array, drawn on in place.
# ======================================================================================
def draw_member(img, x, y, gang, slug, size=6.0, dim=False):
    if not dim and ring_avatar(img, x, y, slug, RGB[gang], int(round(size * 4.4)) // 2 * 2):
        return
    c = (int(x * 16), int(y * 16)); r = int(size * 16)
    color = tuple(int(v * 0.45 + b * 0.55) for v, b in zip(RGB[gang], BG)) if dim else RGB[gang]
    if not dim:
        cv2.circle(img, c, r + 32, (15, 10, 18), -1, cv2.LINE_AA, shift=4)
    cv2.circle(img, c, r, color, -1, cv2.LINE_AA, shift=4)


# ---------------------------------------------------------------- data
def load_positions(raw_dir):
    """Gang members' positions every STEP seconds, per night, in atlas pixels."""
    out = {}
    for day, dn in DAYS.items():
        j = json.load(open(Path(raw_dir) / f"replay_{day}.json", encoding="utf-8"))
        gang = {s["streamerSlug"]: GANGS.get(s.get("affiliation")) for s in j["streamers"]}
        slugs = [s for s, g in gang.items() if g]
        t0, t1 = pd.Timestamp(j["startAt"]), pd.Timestamp(j["endAt"])
        n = int((t1 - t0).total_seconds() // STEP) + 1
        grid = np.arange(n) * STEP
        pos = np.full((n, len(slugs), 2), np.nan, np.float32)
        for tr in j["tracks"]:
            if tr["streamerSlug"] not in slugs or not tr["points"]:
                continue
            k = slugs.index(tr["streamerSlug"])
            p = np.array(tr["points"], float)            # [seconds from start, x, y]
            idx = np.searchsorted(p[:, 0], grid, side="right") - 1
            ok = (idx >= 0) & (grid - p[np.clip(idx, 0, None), 0] <= 45)
            pos[ok, k, 0] = TRANSFORM["ax"] * p[idx[ok], 1] + TRANSFORM["bx"]
            pos[ok, k, 1] = TRANSFORM["ay"] * p[idx[ok], 2] + TRANSFORM["by"]
        out[dn] = dict(day=day, t0=t0, slugs=slugs, gang=np.array([gang[s] for s in slugs]), pos=pos)
    return out


def clock_of(night, f):
    return (night["t0"] + pd.Timedelta(seconds=float(f) * STEP) + pd.Timedelta(hours=9)).strftime("%H:%M")


def direction(dx, dy):  # atlas y grows southwards
    a = (math.degrees(math.atan2(-dy, dx)) + 360) % 360
    return ["east", "north-east", "north", "north-west", "west", "south-west", "south", "south-east"][int((a + 22.5) // 45) % 8]


def find_moment(night, dn):
    """The time when most members of one gang were close together (within ~15 m), at least
    400 m from the spot where that gang spent most of the night."""
    P, gang = night["pos"], night["gang"]; n = P.shape[0]; best = None
    want = MOMENTS.get(dn)
    for g in ORDER:
        if want and want[0] != g:
            continue
        Q = P[:, gang == g]; q_all = Q.reshape(-1, 2); q_all = q_all[~np.isnan(q_all[:, 0])]
        cells = pd.Series(list(zip((q_all[:, 0] // 30).astype(int), (q_all[:, 1] // 30).astype(int)))).value_counts()
        home = (np.array(cells.index[0]) + 0.5) * 30
        ts = range(0, n - 2, 2)
        if want:
            t_want = (pd.Timestamp(f"{night['day']} {want[1]}") - pd.Timedelta(hours=9) - night["t0"]).total_seconds() / STEP
            if t_want < 0: t_want += 86400 / STEP
            ts = [int(round(t_want))]
        for t in ts:
            q = Q[t]; q = q[~np.isnan(q[:, 0])]
            if len(q) < 4: continue
            d = np.hypot(q[:, None, 0] - q[None, :, 0], q[:, None, 1] - q[None, :, 1])
            nb = (d < 45).sum(1); i = int(nb.argmax()); c = q[d[i] < 45].mean(0)
            away = np.hypot(*(c - home)) * M_PER_PX
            if (away >= 400 or want) and (best is None or (nb[i], away) > (best["size"], best["away"])):
                best = dict(gang=g, t=t, size=int(nb[i]), centre=c, home=home, away=away)
    b = best
    dx, dy = b["centre"] - b["home"]
    b["text"] = (f"{clock_of(night, b['t'])} JST · {b['size']} {b['gang']} members together, "
                 f"{b['away'] / 1000:.1f} km {direction(dx, dy)} of the spot where the gang spent most of the night")
    span = max(abs(dx), abs(dy)) / 2 + 170
    b["view"] = ((b["centre"][0] + b["home"][0]) / 2, (b["centre"][1] + b["home"][1]) / 2, float(np.clip(span, 220, HS)))
    return b


def position_at(P, f):
    """Positions at fractional sample f; no sliding across jumps (respawns, teleports)."""
    n = P.shape[0]
    f0 = int(np.clip(math.floor(f), 0, n - 1)); f1 = min(f0 + 1, n - 1); t = f - f0
    a, b = P[f0], P[f1]; out = a.copy()
    both = ~np.isnan(a[:, 0]) & ~np.isnan(b[:, 0])
    m = both & (np.hypot(*(b - a).T) <= 250)
    out[m] = a[m] + (b[m] - a[m]) * t
    later = np.isnan(a[:, 0]) & ~np.isnan(b[:, 0]) & (t > 0.5)
    out[later] = b[later]
    return out


# ======================================================================================
# HOOK 2: the picture under the data. With --map, the 3145 x 4096 GTA V atlas (the
# image FollowBoard's map uses) is drawn, greyed and darkened so the gang colours stay
# readable. Without it, the player-trail drawing (trails.png) is used.
# ======================================================================================
def city_image(trails_path, atlas_path):
    """The whole city at WR x WR pixels, RGB."""
    x0, y0, side = CX - HS, CY - HS, 2 * HS
    bg = np.zeros((WR, WR, 3), np.float32); bg[:] = BG
    if atlas_path:
        a = cv2.imread(str(atlas_path), cv2.IMREAD_COLOR)
        if a is None: sys.exit(f"Could not read the map image {atlas_path}")
        if a.shape[:2] != (4096, 3145): a = cv2.resize(a, (3145, 4096), interpolation=cv2.INTER_AREA)
        a = cv2.resize(a[y0:y0 + side, x0:x0 + side], (WR, WR), interpolation=cv2.INTER_AREA)
        grey = cv2.cvtColor(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2RGB).astype(np.float32)
        return np.clip(bg * 0.45 + grey * 0.36, 0, 255).astype(np.uint8)
    t = cv2.imread(str(trails_path), cv2.IMREAD_UNCHANGED)     # half the atlas resolution
    t = cv2.resize(t[y0 // 2:(y0 + side) // 2, x0 // 2:(x0 + side) // 2], (WR, WR), interpolation=cv2.INTER_LINEAR)
    a = t[:, :, 3:4].astype(np.float32) / 255 * 0.55
    return (bg * (1 - a) + cv2.cvtColor(t[:, :, :3], cv2.COLOR_BGR2RGB) * a).astype(np.uint8)


def glow_rgba(D, size, scale=6.0):
    acc = np.zeros((GR, GR, 3), np.float32); w = np.zeros((GR, GR), np.float32); top = np.zeros((GR, GR), np.float32)
    for g in ORDER:
        a = np.clip(np.sqrt(cv2.GaussianBlur(D[g], (0, 0), 2.0) / scale), 0, 1)
        acc += a[..., None] * np.array(RGB[g], np.float32); w += a; top = np.maximum(top, a)
    return cv2.resize(acc / np.maximum(w, 1e-6)[..., None], (size, size)), cv2.resize(top, (size, size))


def with_glow(city, D, strength=0.8, scale=6.0):
    col, a = glow_rgba(D, city.shape[0], scale); w = (a * strength)[..., None]
    return np.clip(city.astype(np.float32) * (1 - w) + col * w, 0, 255).astype(np.uint8)


def crop_view(world, view):
    """Cut a view out of the whole-city image and scale it to the map square."""
    vx, vy, vh = view; s = WR / (2 * HS)
    x0, y0 = (vx - vh - (CX - HS)) * s, (vy - vh - (CY - HS)) * s; side = 2 * vh * s
    M = np.float32([[MW / side, 0, -x0 * MW / side], [0, MW / side, -y0 * MW / side]])
    return cv2.warpAffine(world, M, (MW, MW), flags=cv2.INTER_LINEAR, borderValue=BG)


def ease(t):
    return t * t * (3 - 2 * t)


def wrap(text, fnt, width, dr):
    words, lines, cur = text.split(" "), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if dr.textlength(t, font=fnt) <= width: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]


class Painter:
    def __init__(self):
        self.f = {k: font(k2, s) for k, (k2, s) in dict(
            title=("bold", 44), sub=("regular", 23), day=("bold", 30), head=("bold", 19), gang=("bold", 31),
            boss=("japanese", 18), num=("bold", 28), small=("regular", 17), note=("regular", 25),
            card=("bold", 52), cardsub=("regular", 25), pill=("bold", 16), legend=("regular", 19),
            cap=("bold", 24)).items()}
        self._panels = {}

    @staticmethod
    def day_label(dn):
        d = pd.Timestamp([k for k, v in DAYS.items() if v == dn][0])
        return f"Day {dn} · {d:%a} {d.day} Dec"

    def outcome_icon(self, dr, cx, cy, r, color, o):
        if o == "F": dr.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
        elif o == "P":
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=3)
            dr.pieslice([cx - r, cy - r, cx + r, cy + r], 90, 270, fill=color)
        elif o == "U":
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=3)
            dr.text((cx, cy), "?", font=self.f["pill"], fill=color, anchor="mm")
        else:
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(120, 108, 130), width=3)
            for s in (1, -1):
                dr.line([cx - r * .5, cy - s * r * .5, cx + r * .5, cy + s * r * .5], fill=(160, 148, 170), width=3)

    def panel(self, dn, upto, ring, headline, focus):
        key = (dn, upto, ring, headline, focus)
        if key in self._panels:
            return self._panels[key]
        im = Image.new("RGB", (WW - MW, HH), PANEL); dr = ImageDraw.Draw(im); X = 56
        dr.text((X, 48), TITLE, font=fit_font("bold", 44, TITLE, WW - MW - 2 * X), fill=INK)
        y = 104
        for line in wrap(SUBTITLE, self.f["sub"], WW - MW - 2 * X, dr):
            dr.text((X, y), line, font=self.f["sub"], fill=SUB); y += 30
        if dn: dr.text((X, 192), self.day_label(dn), font=self.f["day"], fill=INK)
        if headline: dr.text((X, 192), headline, font=self.f["day"], fill=INK)
        for x, l in ((0, "Gang and boss"), (290, "Crew rating"), (535, "Streaming"), (660, "Not failed")):
            dr.text((X + x, 262), l, font=self.f["head"], fill=SUB)
        y = 296
        for g in ORDER:
            c = RGB[g] if not focus or focus == g else tuple(int(v * 0.5 + b * 0.5) for v, b in zip(RGB[g], PANEL))
            dr.rounded_rectangle([X, y, X + 10, y + 96], radius=5, fill=c)
            tx = X + 28
            av = avatar(BOSS_SLUG[g], 52)
            if av is not None:      # the boss's picture
                dr.ellipse([X + 22, y - 2, X + 80, y + 56], fill=c)
                im.paste(Image.fromarray(av[0]), (X + 25, y + 1), Image.fromarray((av[1] * 255).astype(np.uint8)))
                tx = X + 92
            dr.text((tx, y - 4), g, font=fit_font("bold", 31, g, 290 - (tx - X) - 12), fill=c)
            dr.text((tx, y + 36), BOSS[g], font=self.f["boss"], fill=SUB)
            bw = int(POWER[g] / 55 * 170)
            dr.rounded_rectangle([X + 290, y + 10, X + 290 + bw, y + 28], radius=6, fill=c)
            dr.text((X + 298 + bw, y + 19), f"{POWER[g]:g}", font=self.f["head"], fill=INK, anchor="lm")
            done = [h for h in HEISTS[g] if h[0] <= upto]
            if done:
                won = sum(h[2] != "X" for h in done)
                dr.text((X + 660, y + 2), f"{won} of {len(done)}", font=self.f["num"], fill=INK)
            else:
                dr.text((X + 660, y + 2), "–", font=self.f["num"], fill=SUB)
            x = X + 28
            for (d, tgt, o) in done:
                self.outcome_icon(dr, x + 11, y + 79, 11, c, o)
                if ring and d == ring: dr.ellipse([x - 4, y + 64, x + 26, y + 94], outline=INK, width=2)
                x += 30
            y += 116
        ly = HH - 150; x = X
        for o, l in (("F", "succeeded"), ("P", "partly"), ("U", "unconfirmed"), ("X", "failed")):
            self.outcome_icon(dr, x + 11, ly + 12, 11, SUB, o)
            dr.text((x + 30, ly + 12), l, font=self.f["legend"], fill=SUB, anchor="lm")
            x += 30 + dr.textlength(l, font=self.f["legend"]) + 26
        for i, l in enumerate(CREDITS):
            dr.text((X, ly + 44 + i * 24), l, font=self.f["small"], fill=SUB)
        self._panels[key] = im
        return im

    def compose(self, m, dn=None, clock=None, live=None, upto=3, ring=None, headline=None, focus=None,
                card=None, card_alpha=0.0, note=None, note_alpha=0.0, caption=None, legend=True):
        im = Image.new("RGB", (WW, HH)); im.paste(Image.fromarray(m), (0, 0))
        im.paste(self.panel(dn, upto, ring, headline, focus), (MW, 0))
        dr = ImageDraw.Draw(im, "RGBA")
        if legend:
            dr.text((28, HH - 44), "Coloured glow: where each gang spent its time that night   ·   Dots: members streaming at that moment",
                    font=self.f["legend"], fill=SUB)
        if clock:
            cx = MW + 56 + (dr.textlength(self.day_label(dn), font=self.f["day"]) + 24 if dn else 0)
            dr.text((cx, 192), f"{clock} JST", font=self.f["day"], fill=ACCENT)
        y = 296
        for g in ORDER:
            dr.text((MW + 56 + 580, y + 19), str(live[g]) if live else "–", font=self.f["num"],
                    fill=INK if live else SUB, anchor="mm"); y += 116
        if caption:
            lines = wrap(caption, self.f["cap"], MW - 100, dr)
            dr.rounded_rectangle([28, 24, MW - 28, 24 + 26 + 32 * len(lines)], radius=12, fill=BG + (225,))
            for i, line in enumerate(lines):
                dr.text((48, 36 + 32 * i), line, font=self.f["cap"], fill=INK)
        if card and card_alpha > 0:
            a = int(255 * card_alpha); lines = wrap(card[1], self.f["cardsub"], 560, dr)
            h = 70 + 32 * len(lines)
            dr.rounded_rectangle([MW / 2 - 330, HH / 2 - h / 2 - 30, MW / 2 + 330, HH / 2 + h / 2 + 20], radius=18, fill=BG + (int(a * .9),))
            dr.text((MW / 2, HH / 2 - h / 2 + 8), card[0], font=self.f["card"], fill=fade(INK, a, BG), anchor="mm")
            for i, line in enumerate(lines):
                dr.text((MW / 2, HH / 2 - h / 2 + 62 + i * 32), line, font=self.f["cardsub"], fill=fade(SUB, a, BG), anchor="mm")
        if note and note_alpha > 0:
            a = int(255 * note_alpha); lines = wrap(note, self.f["note"], MW - 120, dr)
            top = HH - 96 - 36 * len(lines)
            dr.rounded_rectangle([40, top - 18, MW - 40, HH - 72], radius=14, fill=BG + (int(a * .92),))
            for i, line in enumerate(lines):
                dr.text((64, top + i * 36), line, font=self.f["note"], fill=fade(INK, a, BG))
        return np.asarray(im)


def draw_people(m, night, f, view, focus=None, trail_steps=6):
    """Dots and short trails for everyone streaming at sample f; the focus gang drawn large."""
    P, gang, slugs = night["pos"], night["gang"], night["slugs"]
    zoom = HS / view[2]
    trail = [position_at(P, f - s) for s in np.linspace(trail_steps, 0, trail_steps * 2 + 1)]
    ov = m.copy()
    for k, g in enumerate(gang):
        if focus and g != focus: continue
        pts = [t[k] for t in trail if not np.isnan(t[k, 0])]
        for a, b in zip(pts[:-1], pts[1:]):
            if np.hypot(*(b - a)) > 300: continue
            pa, pb = to_screen(a, view), to_screen(b, view)
            cv2.line(ov, tuple(np.int32(pa * 16)), tuple(np.int32(pb * 16)), RGB[g], 3, cv2.LINE_AA, shift=4)
    m = cv2.addWeighted(ov, 0.65, m, 0.35, 0)
    now = trail[-1]; sc = to_screen(now, view); live = {g: 0 for g in ORDER}
    order = sorted(range(len(gang)), key=lambda k: gang[k] == focus)   # focus gang on top
    for k in order:
        if np.isnan(now[k, 0]): continue
        live[gang[k]] += 1
        dim = bool(focus) and gang[k] != focus
        draw_member(m, sc[k, 0], sc[k, 1], gang[k], slugs[k], size=(5.5 + 2.5 * min(zoom - 1, 1)) * (0.7 if dim else 1), dim=dim)
    return m, live



# ---------------------------------------------------------------- the ending
def gang_stats(data):
    """Per gang over all nights: member-hours on the map, km per member-hour, % of time with a
    gang-mate within 50 m, heists and failures."""
    out = {g: dict(hours=0.0, km=0.0, with_mate=0, obs=0) for g in ORDER}
    for night in data.values():
        P, gang = night["pos"], night["gang"]
        for g in ORDER:
            Q = P[:, gang == g]; m = Q.shape[1]; ok = ~np.isnan(Q[:, :, 0])
            d = np.hypot(Q[:, :, None, 0] - Q[:, None, :, 0], Q[:, :, None, 1] - Q[:, None, :, 1]) * M_PER_PX
            d[:, np.arange(m), np.arange(m)] = np.nan
            near = (np.nan_to_num(d, nan=1e9) < 50).sum(2)
            st = np.hypot(*np.diff(Q, axis=0).transpose(2, 0, 1)) * M_PER_PX
            o = out[g]
            o["hours"] += ok.sum() * STEP / 3600; o["obs"] += int(ok.sum())
            o["with_mate"] += int(((near > 0) & ok).sum())
            o["km"] += np.nansum(np.where(st < 250, st, np.nan)) / 1000     # steps over 250 m / 30 s are jumps
    for g, o in out.items():
        h = HEISTS[g]; o["heists"] = len(h); o["failed"] = sum(x[2] == "X" for x in h)
        o["ok_pct"] = 100 * (o["heists"] - o["failed"]) / o["heists"]
        o["kmh"] = o["km"] / o["hours"]; o["mate"] = 100 * o["with_mate"] / o["obs"]
    return out


def check_claims(st):
    """Warn if the ending's 'least/fewest' wording no longer matches the numbers (e.g. after editing data)."""
    pc, ft = "Paulownia Crane", "Foxy Tempest"
    tests = [("PC fewest hours", min(ORDER, key=lambda g: st[g]["hours"]) == pc),
             ("PC least km per hour", min(ORDER, key=lambda g: st[g]["kmh"]) == pc),
             ("PC fewest failures", min(ORDER, key=lambda g: st[g]["failed"]) == pc),
             ("FT least time with a gang-mate", min(ORDER, key=lambda g: st[g]["mate"]) == ft),
             ("FT fewest heists", min(ORDER, key=lambda g: st[g]["heists"]) == ft)]
    for name, ok in tests:
        if not ok: print(f"WARNING: the ending says '{name}', which the data no longer shows. Edit ENDING.")


def fade(c, a, base=PANEL):
    """Colour c faded towards the panel background (a = 0..255). PIL's text ignores alpha on RGB images."""
    k = a / 255
    return tuple(int(v * k + b * (1 - k)) for v, b in zip(c[:3], base))


def muted(c, amount=0.55, base=PANEL):
    return tuple(int(v * (1 - amount) + b * amount) for v, b in zip(c, base))


class Ending:
    """The last ~25 s: crew ratings re-sorted by heist record, then what set two gangs apart."""
    X, W = 56, WW - MW - 112

    def __init__(self, painter, city, D_all, st):
        self.p, self.st = painter, st
        self.v = dict(pc_hours=st["Paulownia Crane"]["hours"], pc_kmh=st["Paulownia Crane"]["kmh"],
                      pc_failed=st["Paulownia Crane"]["failed"], pc_heists=st["Paulownia Crane"]["heists"],
                      ft_mate=st["Foxy Tempest"]["mate"], ft_heists=st["Foxy Tempest"]["heists"],
                      ft_failed=st["Foxy Tempest"]["failed"])
        zero = np.zeros((GR, GR), np.float32)
        self.map_all = crop_view(with_glow(city, D_all, scale=18), FULL)
        self.map_solo = {g: crop_view(with_glow(city, {h: D_all[h] if h == g else zero for h in ORDER}, scale=18), FULL)
                         for g in ORDER}
        self.rank_a = sorted(ORDER, key=lambda g: -POWER[g])
        self.rank_b = sorted(ORDER, key=lambda g: -st[g]["ok_pct"])

    def header(self, dr, title, sub, alpha=1.0):
        a = int(255 * alpha); X = self.X
        dr.text((X, 52), title, font=fit_font("bold", 50, title, self.W), fill=fade(INK, a))
        y = 124
        for line in wrap(sub, self.p.f["sub"], self.W, dr):
            dr.text((X, y), line, font=self.p.f["sub"], fill=fade(SUB, a)); y += 31

    def ranking(self, t, title, sub, title_alpha=1.0):
        im = Image.new("RGB", (WW - MW, HH), PANEL); dr = ImageDraw.Draw(im, "RGBA"); X = self.X
        self.header(dr, title, sub, title_alpha)
        e = ease(min(max(t, 0), 1)); y0, dy = 300, 118
        for g in ORDER:
            y = y0 + dy * (self.rank_a.index(g) * (1 - e) + self.rank_b.index(g) * e)
            c = RGB[g]
            av = avatar(BOSS_SLUG[g], 64)
            if av is not None:
                dr.ellipse([X - 2, y - 2, X + 70, y + 70], fill=c)
                im.paste(Image.fromarray(av[0]), (X + 2, int(y) + 2), Image.fromarray((av[1] * 255).astype(np.uint8)))
            dr.text((X + 90, y - 4), g, font=self.p.f["gang"], fill=c)
            frac = (POWER[g] / 55) * (1 - e) + (self.st[g]["ok_pct"] / 100) * e
            bw = int(frac * 520)
            dr.rounded_rectangle([X + 90, y + 42, X + 90 + bw, y + 64], radius=7, fill=c)
            lab = f"{POWER[g]:g} rating" if e < 0.5 else f"{self.st[g]['ok_pct']:.0f}% not failed  ({self.st[g]['heists'] - self.st[g]['failed']} of {self.st[g]['heists']})"
            dr.text((X + 100 + bw, y + 53), lab, font=self.p.f["legend"], fill=INK, anchor="lm")
        dr.text((X, HH - 70), "Crew rating and heist record: fan-made and unofficial, by @Sanzou3506.",
                font=self.p.f["small"], fill=SUB)
        return im

    def facts(self, key, alpha):
        title, lines = ENDING[key]; feat = "Paulownia Crane" if key == "pc" else "Foxy Tempest"
        metrics = {"pc": [("hours", "{:.0f} h"), ("kmh", "{:.1f} km"), ("failed", "{:d}")],
                   "ft": [("mate", "{:.0f}%"), ("heists", "{:d}"), ("failed", "{:d}")]}[key]
        im = Image.new("RGB", (WW - MW, HH), PANEL); dr = ImageDraw.Draw(im, "RGBA"); X = self.X
        tf = fit_font("bold", 44, title, self.W)
        av = avatar(BOSS_SLUG[feat], 76)
        if av is not None:
            dr.ellipse([X - 3, 47, X + 79, 129], fill=RGB[feat])
            im.paste(Image.fromarray(av[0]), (X + 1, 51), Image.fromarray((av[1] * 255).astype(np.uint8)))
        for i, line in enumerate(wrap(title, self.p.f["card"], self.W - 100, dr)):
            dr.text((X + 100, 50 + i * 58), line, font=fit_font("bold", 44, line, self.W - 100), fill=RGB[feat])
        y = 210
        for k, (line, (m, fmt)) in enumerate(zip(lines, metrics)):
            a = int(255 * min(1, max(0, alpha * 3 - k)))          # facts appear one after another
            for j, l in enumerate(wrap(line.format(**self.v), self.p.f["note"], self.W, dr)):
                dr.text((X, y + j * 33), l, font=self.p.f["note"], fill=fade(INK, a))
            y += 33 * (j + 1) + 12
            top = max(self.st[g][m] for g in ORDER)
            for g in ORDER:
                c = RGB[g] if g == feat else muted(RGB[g])
                dr.text((X, y + 9), g, font=self.p.f["small"], fill=fade(c if g == feat else SUB, a), anchor="lm")
                bw = max(3, int(self.st[g][m] / top * 400))
                dr.rounded_rectangle([X + 170, y + 2, X + 170 + bw, y + 16], radius=4, fill=fade(c, a))
                dr.text((X + 178 + bw, y + 9), fmt.format(self.st[g][m]), font=self.p.f["small"],
                        fill=fade(INK if g == feat else SUB, a), anchor="lm")
                y += 22
            y += 34
        dr.text((X, HH - 70), "Positions: FollowBoard archive, members streaming at the time, 30-second samples.",
                font=self.p.f["small"], fill=SUB)
        return im

    def frame(self, m, panel, caption=None, card=None, card_alpha=0.0):
        im = Image.new("RGB", (WW, HH)); im.paste(Image.fromarray(m), (0, 0)); im.paste(panel, (MW, 0))
        dr = ImageDraw.Draw(im, "RGBA")
        if caption:
            dr.rounded_rectangle([28, HH - 70, 28 + dr.textlength(caption, font=self.p.f["legend"]) + 36, HH - 28],
                                 radius=10, fill=BG + (220,))
            dr.text((46, HH - 49), caption, font=self.p.f["legend"], fill=INK, anchor="lm")
        if card and card_alpha > 0:
            a = int(255 * card_alpha); lines = wrap(card[1], self.p.f["cardsub"], 600, dr)
            h = 76 + 32 * len(lines)
            dr.rounded_rectangle([MW / 2 - 350, HH / 2 - h / 2 - 30, MW / 2 + 350, HH / 2 + h / 2 + 20], radius=18,
                                 fill=BG + (int(a * .92),))
            dr.text((MW / 2, HH / 2 - h / 2 + 8), card[0], font=self.p.f["card"], fill=fade(INK, a, BG), anchor="mm")
            for i, line in enumerate(lines):
                dr.text((MW / 2, HH / 2 - h / 2 + 64 + i * 32), line, font=self.p.f["cardsub"], fill=fade(SUB, a, BG), anchor="mm")
        return np.asarray(im)

    def run(self, put):
        n = 0; f = lambda s: int(s * FPS)
        cap_all = "Where each gang spent 16–19 Dec, all four nights together"
        for i in range(f(4)):                                     # on paper
            put(self.frame(self.map_all, self.ranking(0, *ENDING["paper"], min(1, i / 10)), cap_all)); n += 1
        for i in range(f(6)):                                     # re-sorted by heist record
            t = (i - f(0.8)) / f(2.2)
            put(self.frame(self.map_all, self.ranking(t, *ENDING["streets"], min(1, i / 8)), cap_all)); n += 1
        for key, g in (("pc", "Paulownia Crane"), ("ft", "Foxy Tempest")):
            cap = f"Where {g}'s members spent 16–19 Dec"
            for i in range(f(7)):
                k = min(1, i / 15)
                m = cv2.addWeighted(self.map_solo[g], k, self.map_all, 1 - k, 0)
                put(self.frame(m, self.facts(key, min(1, i / f(3.5))), cap)); n += 1
        panel = self.p.panel(None, 7, None, "Totals up to 19 Dec", None)
        for i in range(f(5)):                                     # closing card
            put(self.frame(self.map_all, panel, None, ENDING["close"], min(1, i / 10))); n += 1
        return n


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--raw-dir", default=str(HERE))
    ap.add_argument("--trails", default=str(HERE / "trails.png"))
    ap.add_argument("--map", default=str(HERE.parent / "display-map.webp") if (HERE.parent / "display-map.webp").exists() else "",
                    help="the 3145 x 4096 map image (default: ../display-map.webp if it is there); '' for the trail drawing")
    ap.add_argument("--avatars", default=str(HERE.parent / "avatars"), help="folder of s-XXXX.webp pictures (default: ../avatars)")
    ap.add_argument("--out", default="vcr_gang_nights")
    ap.add_argument("--only-day", type=int, default=0, help="quick test: render only this day (4-7)")
    ap.add_argument("--no-gif", action="store_true", help="skip the GIF")
    a = ap.parse_args()
    global AVATAR_DIR
    AVATAR_DIR = Path(a.avatars)
    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg not found: install it (winget install Gyan.FFmpeg) and open a new terminal.")

    data = load_positions(a.raw_dir)
    st = gang_stats(data); check_claims(st)
    for g in ORDER:
        o = st[g]
        print(f"{g}: {o['hours']:.1f} member-h, {o['kmh']:.2f} km per member-h, gang-mate within 50 m "
              f"{o['mate']:.1f}% of the time, {o['heists']} heists, {o['failed']} failed")
    D_all = {g: np.zeros((GR, GR), np.float32) for g in ORDER}
    city = city_image(a.trails, a.map)
    painter = Painter()
    mp4 = f"{a.out}.mp4"
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{WW}x{HH}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast",
                           "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4], stdin=subprocess.PIPE)
    put = lambda fr: ff.stdin.write(np.ascontiguousarray(fr).tobytes())
    full_city = crop_view(city, FULL)
    total = 0
    for i in range(int(3.5 * FPS)):
        put(painter.compose(full_city, headline="Crew ratings at formation", card=INTRO,
                            card_alpha=min(1, 0.3 + i / 12), legend=False)); total += 1
    for dn, night in data.items():
        if a.only_day and dn != a.only_day:
            continue
        P, gang = night["pos"], night["gang"]; n = P.shape[0]
        mo = find_moment(night, dn)
        print(f"Day {dn}: {mo['text']}")
        D = {g: np.zeros((GR, GR), np.float32) for g in ORDER}
        def add(t0, t1):
            for s in range(t0, t1):
                sc = to_screen(P[s]) * GR / MW
                for k, g in enumerate(gang):
                    if not np.isnan(sc[k, 0]) and 0 <= sc[k, 0] < GR and 0 <= sc[k, 1] < GR:
                        D[g][int(sc[k, 1]), int(sc[k, 0])] += 1
        # 1. the whole night: glow builds up, no dots
        nf = int(OVERVIEW_S * FPS); last = 0
        title = (f"Day {dn}", pd.Timestamp(night["day"]).strftime("%A %d December").replace(" 0", " ") + ", 18:00 to 03:00 JST")
        for i in range(nf):
            f = i * (n - 1) / (nf - 1); add(last, int(f) + 1); last = int(f) + 1
            m = with_glow(full_city, D)
            put(painter.compose(m, dn, clock_of(night, f), None, upto=dn - 1, card=title,
                                card_alpha=1 if i < 12 else max(0, 1 - (i - 12) / 10))); total += 1
        world = with_glow(city, D)                     # the whole night's glow, as context for the close look
        f0 = max(0, mo["t"] - BEFORE_MIN * 2); f1 = min(n - 1, mo["t"] + AFTER_MIN * 2)
        # 2. zoom in
        nz = int(ZOOM_S * FPS)
        for i in range(nz):
            e = ease(i / (nz - 1)); view = tuple(np.array(FULL) * (1 - e) + np.array(mo["view"]) * e)
            m, live = draw_people(crop_view(world, view), night, f0, view, mo["gang"])
            put(painter.compose(m, dn, clock_of(night, f0), live, upto=dn - 1, focus=mo["gang"])); total += 1
        # 3. the close look
        nm = int(MOMENT_S * FPS)
        for i in range(nm):
            f = f0 + (f1 - f0) * i / (nm - 1)
            m = crop_view(world, mo["view"])
            hx, hy = to_screen(mo["home"], mo["view"])
            cv2.circle(m, (int(hx * 16), int(hy * 16)), 34 * 16, (225, 215, 230), 2, cv2.LINE_AA, shift=4)
            m, live = draw_people(m, night, f, mo["view"], mo["gang"])
            im = Image.fromarray(m); ImageDraw.Draw(im).text((hx, hy + 44), "where they spent most of the night",
                                                             font=painter.f["legend"], fill=INK, anchor="mt")
            put(painter.compose(np.asarray(im), dn, clock_of(night, f), live, upto=dn - 1, focus=mo["gang"],
                                caption=mo["text"])); total += 1
        # 4. zoom out and read the night's heists
        for i in range(nz):
            e = ease(i / (nz - 1)); view = tuple(np.array(mo["view"]) * (1 - e) + np.array(FULL) * e)
            put(painter.compose(crop_view(world, view), dn, clock_of(night, f1), None, upto=dn - 1)); total += 1
        add(last, n)
        for g in ORDER: D_all[g] += D[g]
        world_full = crop_view(with_glow(city, D), FULL)
        for i in range(int(NOTE_S * FPS)):
            put(painter.compose(world_full, dn, None, None, upto=dn, ring=dn, note=DAY_NOTES[dn],
                                note_alpha=min(1, i / 8))); total += 1
    total += Ending(painter, city, D_all, st).run(put)
    ff.stdin.close(); ff.wait()
    if a.no_gif:
        print(f"{total} frames, {total / FPS:.0f} s: {mp4}"); return

    gif = f"{a.out}.gif"; pal = f"{a.out}_palette.png"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp4, "-vf",
                    "fps=10,scale=800:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff", pal], check=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp4, "-i", pal, "-lavfi",
                    "fps=10,scale=800:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle",
                    gif], check=True)
    Path(pal).unlink(missing_ok=True)
    print(f"{total} frames, {total / FPS:.0f} s: {mp4}, {gif}")


if __name__ == "__main__":
    main()
