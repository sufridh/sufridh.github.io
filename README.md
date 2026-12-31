# Geospatial Analysis — portfolio

Five interactive geospatial analyses plus one methodology write-up, sharing a single
design system and a single navigation shell. Every page is a self-contained HTML file
with its data embedded, so the whole site is static — no build step, no server code.

## Contents

| Page | File | Layout |
| --- | --- | --- |
| Portfolio home: a full-screen illustrated map; click a landmark or an island to open each analysis | `index.html` | full-screen app |
| Badak Jawa — 3D storymap (MapLibre GL, terrain) | `ujung-kulon.html` | full-screen app |
| Badak Jawa — 2D storymap (Leaflet, lighter fallback) | `ujung-kulon-2d.html` | full-screen app |
| Jakarta Waste Infrastructure | `jakarta-waste.html` | full-screen app |
| Methodology & Data Sources | `jakarta-waste-methodology.html` | scrolling |
| Trayek Angkutan Umum 4 Kota | `trayek4kota.html` | scrolling |
| Perubahan Tutupan Lahan Jawa | `perubahan-lahan-jawa.html` | scrolling |
| Populasi Pesisir Utara | `pesisir-utara.html` | full-screen app |
| Rusunawa Nasional | `Rusunawa.html` | full-screen app |
| Gaza Food Security | `gaza-food-security.html` | full-screen app |

The `survei/` and `botabek/` folders are separate sites and do not use the shared shell.

## Shared assets

- **`theme.css`**: colour tokens (navy, blue, white, yellow), the top bar and the project
  directory. `--pf-*` are the names the dashboards use, `--at-*` the names the shapes use.
- **`atlas.css`**: the shapes, loaded last on every page. Coast header (`.at-sea`, `.at-hero`),
  ribbon titles, arrow signs (`.at-arrow`), hand-cut map sheets for panels that float over a
  map, and the shared storymap card (`body.at-story`).
- **`shell.js`**: injects the top bar and the project directory into each analysis page, and
  tells `theme.css` whether the page is a full-height `app` or a scrolling `page`.
- **`art/`**: the seven landmark drawings as SVG files, taken from the homepage map.

Each page keeps a short `atlas redesign: this page only` style block at the end of its head.
Rules of the look: one large number instead of a row of equal boxes, boxes only around things
that float over a map, yellow only for the main action and the current place, chart and map
colours untouched. The Gaza page has no drawings on purpose.

### 3D storymap services
`ujung-kulon.html` loads MapLibre GL JS 4.7.1 (unpkg), the OpenFreeMap vector basemap
(falls back to Esri Light Gray if unreachable), Esri World Imagery, and AWS Terrain Tiles
(terrarium) for relief. If the terrain tiles fail it continues as a pitched 2D map; if WebGL is
unavailable it links to `ujung-kulon-2d.html`. No API keys are needed.

### Homepage data
`index.html` embeds a simplified Natural Earth coastline (via the `world-atlas` npm package)
and small extracts of each dashboard's own data (land cover series, route counts, rusunawa
points, coastal regencies, IPC phases, tsunami hazard shares) for its charts. If a dashboard's
numbers change, the homepage charts need regenerating too.

## Publishing to GitHub Pages

1. Create a repository and copy this folder into its root.
2. Commit and push:

   ```bash
   git init
   git add .
   git commit -m "Geospatial analysis portfolio"
   git branch -M main
   git remote add origin https://github.com/<username>/<repo>.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages**, set *Source* to **Deploy from a branch**,
   pick `main` and the `/ (root)` folder, then save.
4. The site appears at `https://<username>.github.io/<repo>/` within a minute or two.

`.nojekyll` is included so GitHub serves every file as-is instead of running Jekyll over it.

Two pages are close to 3 MB because their geometry is embedded. That is under GitHub's
100 MB per-file limit and fine for Pages, but the first load on a slow connection takes a
moment. If you later want them lighter, the fix is to move the embedded GeoJSON into
separate `.json` files and fetch them — which does require serving over HTTP rather than
opening the file directly.

## Adding another analysis

1. Drop the HTML file into the repo root.
2. Add an entry to the `PROJECTS` array at the top of `shell.js`.
3. Before `</head>` in the new file, add:

   ```html
   <link rel="stylesheet" href="theme.css">
   <script defer src="shell.js" data-base="" data-dir="" data-project="your-id" data-layout="app"></script>
   ```

   Use `data-layout="page"` instead if the page scrolls normally rather than filling
   the viewport.
4. In the script of `index.html`, add an entry to the `PROJ` list (panel text and chart), to `LM` (where its landmark stands) and to `ART` (the landmark drawing).

## Sources

DKI Jakarta open data · BPS · WorldPop · Ministry of Environment and Forestry (KLHK)
land cover · Esri Sentinel-2 10m Land Use/Land Cover (Impact Observatory, Microsoft, Esri; CC BY 4.0) · Ditjen Dukcapil Kemendagri · Ministry of Public Works and Housing (PUPR) ·
IPC Acute Food Insecurity classifications. Basemaps © CARTO, © OpenStreetMap
contributors, Esri World Imagery.
