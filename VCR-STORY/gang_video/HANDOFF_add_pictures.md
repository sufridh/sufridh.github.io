# Handoff: the GTA map and profile pictures in the gang video

**Update, 22 Dec:** the map and the pictures are now built in. The script uses `../display-map.webp` and `../avatars/` by default, draws each gang member's picture in a ring of the gang's colour during the close look (`draw_member()` → `ring_avatar()`), and shows the bosses' pictures in the side panel and in the ending. The rest of this note still describes where things are, for any further edits.

This note is for an AI agent that will edit `make_gang_video.py`. Read all of it before changing code.

## What the script makes

`make_gang_video.py` renders a 1920×1080 MP4 (and a 960 px GIF) about the five gangs in VCR STORY 2026 (a GTA V roleplay server), 16–19 Dec 2026, from FollowBoard's position archive.

Layout of every frame: a 1080×1080 map square on the left, a 840 px info panel on the right (gang, boss, crew rating bar, members streaming, heists not failed, one icon per heist).

For each day (Day 4 to Day 7) the video does five things:

1. **Overview (3.5 s):** the whole city; a coloured glow builds up showing where each gang spent the night (18:00–03:00 JST). No dots here.
2. **Zoom in (1.2 s):** eases from the whole city to one key moment.
3. **Close look (9 s):** about 40 minutes of play around the moment when most members of one gang were together away from their usual spot. Members of that gang are drawn large with short trails; everyone else is drawn small and dimmed. A white ring marks "where they spent most of the night".
4. **Zoom out (1.2 s).**
5. **Day note (5 s):** a text box with that day's heists; the panel rings the new heist icons.

Then a 29-second ending (`class Ending`): the five crews ranked by crew rating, re-sorted by share of heists not failed, then fact panels on Paulownia Crane and Foxy Tempest computed from the data (`gang_stats()`; `check_claims()` warns if the wording stops matching the numbers), then a closing card. Its texts are in `ENDING` near the top.

The key moments are found automatically (`find_moment()`), or can be fixed by hand in `MOMENTS` near the top.

## The folder

The script lives in `VCR-STORY/gang_video/`. Everything it needs is in `VCR-STORY/`:

```
VCR-STORY/
├── display-map.webp          the GTA V atlas FollowBoard uses, 3145 × 4096 px, RGB
├── avatars/s-XXXX.webp       one profile picture per streamer, 96 × 96 px, RGB, named by FollowBoard slug
├── avatars.json              {"s-0011": "avatars/s-0011.webp", ...}  slug → path (relative to VCR-STORY/)
├── trails.png                the player-trail drawing used when no atlas is given (half atlas resolution, RGBA)
└── gang_video/
    ├── make_gang_video.py    the script to edit
    ├── HANDOFF_add_pictures.md   this file
    ├── .gitignore            keeps raw/ and the rendered videos out of git
    └── raw/replay_2026-12-16.json … replay_2026-12-19.json   FollowBoard day archives (input data)
```

Not every streamer has a file in `avatars/`. Always fall back to the coloured dot when the file is missing.

## How to run it

```
pip install numpy pandas opencv-python pillow
winget install Gyan.FFmpeg        (then open a new terminal)
cd VCR-STORY\gang_video
py make_gang_video.py --raw-dir raw --trails ..\trails.png --map ..\display-map.webp
```

For quick tests, render one day only and skip the GIF:

```
py make_gang_video.py --raw-dir raw --map ..\display-map.webp --only-day 7 --no-gif --out test
```

A full render takes a few minutes. Check results by pulling stills: `ffmpeg -ss 12 -i test.mp4 -frames:v 1 still.png` (try several times: one in the overview, one in the close look, one on the day note).

## Task 1: the GTA map under the data

This already works with `--map ..\display-map.webp`. The atlas is drawn by `city_image()` (marked **HOOK 2** in the code). It is greyed and darkened so the gang colours stay readable:

```python
grey = cv2.cvtColor(cv2.cvtColor(a, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2RGB).astype(np.float32)
return np.clip(bg * 0.5 + grey * 0.35, 0, 255).astype(np.uint8)
```

What you may tune:

- Brightness: raise `0.35` for a brighter map. Keep it dark enough that the glow and the dots stand out (check a close-look still).
- Colour instead of grey: use `a` (converted BGR→RGB) in place of `grey`, multiplied by about 0.4, and desaturate partly if the map's own colours clash with the gang colours.

Do not change `CX, CY, HS`, `WR` or the crop arithmetic: positions are already aligned to the atlas pixels.

## Task 2: profile pictures for gang members

Every gang member on the map is drawn by one function, `draw_member()` (marked **HOOK 1**):

```python
def draw_member(img, x, y, gang, slug, size=6.0, dim=False):
```

- `img`: the 1080×1080 map as an **RGB** `uint8` numpy array. Draw on it in place; return nothing.
- `x, y`: the member's position in pixels of that map (floats; can be slightly outside the image).
- `gang`: gang name, a key of `RGB` (the gang colour as an RGB tuple).
- `slug`: FollowBoard id such as `"s-0575"`, the same as the file name in `avatars/`.
- `size`: dot radius in px. It is about 5.5 in normal views and up to 8 when zoomed in.
- `dim=True`: this member is not in the gang being looked at. Draw it small and faded.

It is called only during the zoom-in and the close look (`draw_people()`), never in the overview.

What to build:

1. Load each avatar once and cache it (a module-level dict). Path: `Path(__file__).resolve().parent.parent / "avatars" / f"{slug}.webp"`. Better: read `../avatars.json` once and use its paths. Add a `--avatars` argument (default `..`) if you want it configurable.
2. For members where `dim` is False: draw the picture as a circle of radius about `2.6 * size` (roughly 15–21 px), with a 3 px ring in `RGB[gang]` and a 1 px dark outline (`(15, 10, 18)`) around it. Resize with `cv2.INTER_AREA`, make a circular alpha mask with antialiasing (draw the mask at 4× and downscale, or use `cv2.circle(..., cv2.LINE_AA)` on a float mask), and alpha-blend into `img`. Clip the paste box to the image edges.
3. For `dim=True`: keep the current small faded dot. Pictures for every player on screen would be unreadable.
4. When the file is missing: keep the current coloured dot.

The focus gang's members bunch together (up to 13 people within ~15 m), so pictures will overlap. That is expected. If it looks too messy, a simple fix is to draw the pictures smaller (`2.0 * size`) and let the ring colour do the work. Do not move members away from their true positions.

Keep the dot code path working: the script must still run if `avatars/` does not exist.

## Task 3 (optional): boss pictures in the side panel

`Painter.panel()` draws the right-hand panel. Each gang row starts at `y` (296, then +116 per gang) and draws a 10 px colour bar at `X`, the gang name at `X + 28`, the boss name below it. A 64 px round boss picture could go just left of the name if you shift the name and boss text right by about 76 px; check that "Crew rating" (`X + 290`) still has room; gang names are already shrunk to fit 250 px by `fit_font()`, so give them `250 - 76` instead, or shrink the bar width (`bw = int(POWER[g] / 55 * 170)`).

The panel is built with PIL (`im` is a PIL image, `dr` its `ImageDraw`). Paste with a circular mask: `im.paste(avatar_rgb, (px, py), mask)`.

Boss slugs (from the archive):

| Gang | Boss | Slug |
|---|---|---|
| Foxy Tempest | 巫神こん | s-0258 |
| SHENRIR | あっと | s-0846 |
| Capella | 千凛あゆむ | s-0440 |
| Snow Rabbit | 兎咲ミミ | s-0575 |
| Paulownia Crane | おなつのにびたし | s-0789 |

Panels are cached in `self._panels`, so loading pictures there costs nothing per frame.

## Do not change

- The data and the numbers: `GANGS`, `POWER`, `HEISTS`, `DAYS`, `TRANSFORM`, `load_positions()`, `find_moment()`. The heist record and crew ratings come from @Sanzou3506's posts and were checked by hand.
- The texts (`TITLE`, `SUBTITLE`, `INTRO`, `DAY_NOTES`, `OUTRO`, `CREDITS`) unless Yusuf asks. Their numbers were checked against the heist record.
- Frame size 1920×1080, the 1080 px map square, and FPS 25.

## Check before handing back

1. Render `--only-day 7 --no-gif` with and without `--map`, and with the `avatars` folder renamed (the dot fallback must still work).
2. Look at stills from the close look: pictures sit on the trail ends, rings are the right gang colour, nothing is cut off at the map edge, text boxes are still readable over the brighter map.
3. Then render the full video and the GIF (800 px wide, 10 fps, to keep it near 15–20 MB).

## A note for Yusuf

The atlas is Rockstar's game art and the profile pictures are the streamers'. Check that you're fine using them before posting publicly, and ask FollowBoard about using their position data, as discussed. `.gitignore` in this folder keeps `raw/` and the rendered videos out of your public github.io repo. Profile pictures in `avatars/` are already in the repo folder.
