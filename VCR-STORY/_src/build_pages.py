"""Build the VCR STORY explorer pages from one template.

Usage (from the VCR-STORY folder):  python _src/build_pages.py

_src/explorer_template.html holds every section once. This script writes one page per
research section (index.html is the replay map), plus map.html, which forwards old links
such as map.html#turf to the page that now holds that section. All pages share the same
script and data files; each page shows only its own sections. "Show on map" buttons on a
section page save the map state in sessionStorage and open index.html, which restores it.
"""
import json, pathlib, re

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
T = (HERE / "explorer_template.html").read_text(encoding="utf-8")

# page key -> file, menu label, <title>, header (None = section has its own heading)
PAGES = [
    ("map", "index.html", "Map", "Map explorer", None),
    ("copresence", "copresence.html", "Co-presence", "Co-presence: who meets whom",
     ("Co-presence: who meets whom",
      "Research section 1. When and where players are together, whether they meet more often than chance would give, "
      "whether meetings repeat (H1a–H1d), and who links the groups.")),
    ("territory", "territory.html", "Territory", "Territory: gang turf",
     ("Territory: gang turf",
      "Research section 2. How the five gangs formed after the 15 December lottery, and how their core areas shrank and overlapped.")),
    ("power", "power.html", "Power", "Power: policing and conflict",
     ("Power: policing and conflict",
      "Research section 3. Heists, where police gathered, and the moments viewers reacted to.")),
    ("mobility", "mobility.html", "Mobility", "Mobility and flows",
     ("Mobility and flows",
      "Research section 4. How far each role roams, where trips go, and which roads carry them.")),
    ("space", "space.html", "Designed vs produced", "Designed against produced space",
     ("Designed against produced space",
      "Research section 5. The game map traced into land cover, building uses and zoning blocks, "
      "and how far VCR players depart from the city's design.")),
    ("players", "players.html", "Players", "Every player", None),
    ("methods", "methods.html", "Methods", "Methods and limits", None),
]
KEYS = [p[0] for p in PAGES]
FILE = {p[0]: p[1] for p in PAGES}

# which page each topic section goes to, by the start of its heading
RETAG = {
    "The town is busiest": "copresence", "Half of all time": "copresence", "Who meets whom": "copresence",
    "Meeting someone today": "copresence", "The players who link": "copresence",
    "After the 15 December": "territory", "Gang turf shrank": "territory",
    "More heists failed": "power",
    "Gang members roam": "mobility", "Most trips are short": "mobility", "A few arterial": "mobility",
    "Explore the land-use": "space", "The city drawn": "space", "Zoning blocks": "space", "Players mostly follow": "space",
}
OLDVIEW = {"people": "copresence", "trips": "mobility", "gangs": "territory", "landuse": "space"}

h = T

# 1. retag topic sections
def retag(m):
    tag, body = m.group(1), m.group(2)
    h2 = re.search(r"<h2>(.*?)</h2>", body, re.S)
    title = re.sub("<[^>]+>", "", h2.group(1)) if h2 else ""
    for k, v in RETAG.items():
        if title.startswith(k):
            return re.sub(r'data-view="[a-z]+"', f'data-view="{v}"', tag, count=1) + body
    return m.group(0)
h = re.sub(r'(<section class="(?:finding|lumap)"[^>]*data-view="[a-z]+"[^>]*>)(.*?</section>)', retag, h, flags=re.S)
h = re.sub(r'(<section id="lumap" class="lumap" data-view=")landuse(")', r"\1space\2", h)

# 2. section headers
h = re.sub(r'<section class="vhead" data-view="[a-z]+">.*?</section>', "", h, flags=re.S)
heads = "".join(f'<section class="vhead" data-view="{k}"><h2>{hd[0]}</h2><p>{hd[1]}</p></section>'
                for k, _, _, _, hd in PAGES if hd)
h = h.replace("<main>", "<main>" + heads, 1)

# 3. menu, "more" links and the CSS that hides other pages' sections
nav = "".join(f'<a href="{f}" data-v="{k}">{lab}</a>' for k, f, lab, _, _ in PAGES)
h = re.sub(r'<nav aria-label="Sections" id="viewnav">.*?</nav>', f'<nav aria-label="Sections" id="viewnav">{nav}</nav>', h, flags=re.S)
more = "".join(f'<nav class="vnext" data-view="{k}" aria-label="More">' +
               "".join(f'<a href="{f2}">{l2}</a>' for k2, f2, l2, _, _ in PAGES if k2 != k) + "</nav>"
               for k, *_ in PAGES)
h = re.sub(r'(<div class="vnextwrap"[^>]*>).*?(</div>)', lambda m: m.group(1) + more + m.group(2), h, count=1, flags=re.S)
hide = ",".join(f'body:not([data-view="{k}"]) [data-view="{k}"]' for k in KEYS)
h = re.sub(r'body:not\(\[data-view="map"\]\) \[data-view="map"\],[^{]*\{display:none!important\}', hide + "{display:none!important}", h, count=1)

assert not re.search(r'data-view="(people|trips|gangs|landuse)"', h), "a section kept an old view name"

# 4. where each id lives, for links between pages
where = {}
for m in re.finditer(r'\sid="([^"]+)"', h):
    sec_open = h.rfind("<section", 0, m.start())
    sv = re.search(r'data-view="([a-z]+)"', h[sec_open:h.find(">", sec_open)])
    if sv and h.find("</section>", sec_open) > m.start():
        where[m.group(1)] = sv.group(1)
for k, v in OLDVIEW.items():
    where[k] = v
where.update({"facts": "map", "table": "players", "map": "map"})

# 5. router: each page shows its own sections; other pages are separate files
router = """(()=>{const PAGE=document.body.dataset.page;const FILE=%s;const WHERE=%s;
function show(v,anchor){if(v===PAGE||!FILE[v]){if(anchor){const el=document.getElementById(anchor);if(el)requestAnimationFrame(()=>siv.call(el,{block:'start'}));}return;}
  location.href=FILE[v]+(anchor?'#'+encodeURIComponent(anchor):'');}
function fromHash(){const k=decodeURIComponent(location.hash.slice(1));if(!k)return;if(FILE[k]){show(k);return;}
  const p=WHERE[k];if(p&&p!==PAGE){show(p,k);return;}show(PAGE,k);}
window.addEventListener('hashchange',fromHash);
const siv=Element.prototype.scrollIntoView;
Element.prototype.scrollIntoView=function(o){const sec=this.closest&&this.closest('[data-view]:not(body)');
  if(sec&&sec.dataset.view!==PAGE){if(sec.dataset.view==='map'&&window.__handoff){window.__handoff();return;}show(sec.dataset.view,this.id||null);return;}
  return siv.call(this,o);};
document.querySelectorAll('#viewnav a').forEach(a=>{if(a.dataset.v===PAGE)a.setAttribute('aria-current','page');});
window.showView=show;fromHash();})();""" % (json.dumps(FILE), json.dumps(where, ensure_ascii=False))
scripts = list(re.finditer(r"<script>(.*?)</script>", h, re.S))
rs = [s for s in scripts if "const VIEWS=" in s.group(1)]
assert len(rs) == 1
h = h[:rs[0].start(1)] + router + h[rs[0].end(1):]

# 6. main script: no replay or map download on section pages; hand map actions over to index.html
a = "    autoMap();\n"
assert h.count(a) == 1
h = h.replace(a, "    if(PAGE==='map')autoMap();\n")
a = "    await setRDay(2);\n"
assert h.count(a) == 1
h = h.replace(a, """    if(PAGE==='map'){let ho=null;try{ho=JSON.parse(sessionStorage.getItem('vcrHandoff')||'null');sessionStorage.removeItem('vcrHandoff');}catch(e){}
      if(ho&&Date.now()-ho.t<180000){Object.assign(st,ho.st);if(ho.hist){hist=ho.hist;hpos=hist.length-1;}sync();if(ho.watch)await watch(ho.watch);else{await setRDay(st.rday);if(st.mode!=='replay')sync();}}
      else await setRDay(2);}
""")
a = "\nstart();\n}"
assert h.count(a) == 1
h = h.replace(a, """
// pages: section pages send map actions to index.html with the map's state
const PAGE=document.body.dataset.page||'map';
function handoff(extra){try{sessionStorage.setItem('vcrHandoff',JSON.stringify({st,hist,t:Date.now(),...extra}));}catch(e){}location.href='index.html';}
if(PAGE!=='map'){watch=function(o){handoff({watch:o});};window.__handoff=()=>handoff({});}
start();
}""")


# 7. write one file per page
for k, f, lab, title, hd in PAGES:
    p = h.replace('<body data-view="map">', f'<body data-view="{k}" data-page="{k}">', 1)
    assert p != h
    p = re.sub(r"<title>(.*?)</title>", lambda m: f"<title>{title} · VCR STORY 2026</title>", p, count=1)
    if k != "space":
        p = p.replace('<script src="landuse/lumap.js" defer></script>\n', "")
    (ROOT / f).write_text(p, encoding="utf-8")

# 8. map.html forwards old links to the new pages
fwd = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>VCR STORY map explorer</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>(function(){{var FILE={json.dumps(FILE)},WHERE={json.dumps(where, ensure_ascii=False)};
var k=decodeURIComponent(location.hash.slice(1));var v=FILE[k]?k:(WHERE[k]||'map');
location.replace(FILE[v]+(k&&!FILE[k]?'#'+encodeURIComponent(k):''));}})();</script></head>
<body style="background:#17121c;color:#f6f0f7;font-family:system-ui,sans-serif;padding:24px">
<p>The explorer has moved to <a style="color:#ff6b57" href="index.html">index.html</a>, with one page per research section.</p></body></html>
"""
(ROOT / "map.html").write_text(fwd, encoding="utf-8")
print("built", ", ".join(p[1] for p in PAGES), "and map.html")

# 9. Indonesian and Japanese pages, and the language switcher on every page
if (HERE / "i18n" / "id.json").exists():
    import build_i18n
    left = build_i18n.build([p[1] for p in PAGES])
    print("translated pages written; untranslated pieces per language:", left)
