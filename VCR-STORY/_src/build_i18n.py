"""Write the Indonesian and Japanese pages next to the English ones.

Run by build_pages.py after the English pages are written. For each language in LANGS it
- translates the page text, attributes and the inline script with _src/i18n/<lang>.json,
- writes <page>.<lang>.html and landuse/lumap.<lang>.js,
- translates group labels, dates, facts and land-use names in the data as it loads (TXD),
- adds a language switcher to every page, English included.
Text without a translation stays English; the build prints how many such pieces remain.
"""
import hashlib, json, pathlib, re, shutil, subprocess, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import i18n_tools as T

LANGS = {"en": "EN", "id": "ID", "ja": "日本語"}
NAMES = {"en": "English", "id": "Bahasa Indonesia", "ja": "日本語"}
CACHE = HERE / "i18n" / "js_literals_cache.json"


def literals_cached():
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    orig = T.js_literals

    def get(js):
        h = hashlib.sha256(js.encode("utf-8")).hexdigest()
        if h not in cache:
            if not shutil.which("node"):
                raise SystemExit("node and acorn are needed once for a changed script (npm i acorn acorn-walk)")
            cache[h] = orig(js)
            CACHE.write_text(json.dumps(cache), encoding="utf-8")
        return cache[h]
    T.js_literals = get


TXD = r"""(function(T){const t=s=>{if(typeof s!=='string')return s;if(T[s]!=null)return T[s];if(s.includes(' · '))return s.split(' · ').map(x=>T[x]??x).join(' · ');return s;};
const rekey=o=>{if(!o||typeof o!=='object'||Array.isArray(o))return o;const r={};for(const [k,v] of Object.entries(o))r[t(k)]=v;return r;};
window.TXD={t,
data(d){d.days=d.days.map(t);d.note=t(d.note);for(const p of d.players)if(p.fac)for(const k in p.fac)p.fac[k]=t(p.fac[k]);for(const h of d.hubs||[])h.f=t(h.f);for(const e of d.edges||[]){e[0]=t(e[0]);e[1]=t(e[1]);}return d;},
analysis(a){for(const f of a.facts||[]){f.k=t(f.k);f.v=t(f.v);f.t=t(f.t);}if(a.matrix){a.matrix.facs=a.matrix.facs.map(t);for(const r of a.matrix.rows){r.a=t(r.a);r.b=t(r.b);}}a.ba=rekey(a.ba);a.baTests=rekey(a.baTests);return a;},
od(o){if(o&&o.zones)for(const z of o.zones)z[2]=t(z[2]);return o;},
layers(L){for(const k in L.coverNames)L.coverNames[k]=t(L.coverNames[k]);for(const k in L.top)L.top[k]=t(L.top[k]);L.vcrCol=rekey(L.vcrCol);
for(const b of L.blocks){b[2]=t(b[2]);b[3]=t(b[3]);}for(const b of L.buildings)for(const i of [2,3,4,6,7,8])b[i]=t(b[i]);return L;}};})"""

SWITCH_CSS = """<style>
.langnav{display:flex;gap:4px;align-items:center;align-self:center}
.langnav a{font-size:13px;font-weight:600;color:var(--sub);text-decoration:none;border:1px solid var(--line);border-radius:999px;padding:3px 10px;min-height:28px;display:inline-flex;align-items:center}
.langnav a[aria-current="true"]{color:var(--bg);background:var(--ink);border-color:var(--ink)}
header .langnav{margin-left:auto;padding-left:6px}
header nav#viewnav + .langnav{margin-left:12px}
:lang(ja) h1,:lang(ja) h2,:lang(ja) h3{font-family:"Noto Sans JP",Barlow,sans-serif;letter-spacing:0}
:lang(ja) p,:lang(ja) li,:lang(ja) td{line-break:strict}
</style>"""


def switcher(page_file, lang):
    base = page_file[:-5]
    links = []
    for code, lab in LANGS.items():
        href = f"{base}.html" if code == "en" else f"{base}.{code}.html"
        cur = ' aria-current="true"' if code == lang else ""
        links.append(f'<a href="{href}" hreflang="{code}" lang="{code}" title="{NAMES[code]}"{cur}>{lab}</a>')
    js = ("<script>document.querySelectorAll('.langnav a').forEach(a=>a.addEventListener('click',()=>{"
          "try{localStorage.setItem('vcrLang',a.hreflang);}catch(e){}"
          "a.href=a.getAttribute('href').split('#')[0]+location.hash;}));</script>")
    return f'<nav class="langnav" aria-label="Language">{"".join(links)}</nav>{js}'


def add_switcher(html, page_file, lang):
    i = html.index("</header>")
    html = html[:i] + switcher(page_file, lang) + html[i:]
    alts = "".join(f'<link rel="alternate" hreflang="{c}" href="{page_file[:-5]}{"" if c == "en" else "." + c}.html">' for c in LANGS)
    return html.replace("</head>", SWITCH_CSS + alts + "</head>", 1)


def build(pages):
    literals_cached()
    report = {}
    english = {f: (ROOT / f).read_text(encoding="utf-8") for f in pages}
    lumap_en = (ROOT / "landuse" / "lumap.js").read_text(encoding="utf-8")
    page_re = re.compile(r"(?<![\w./-])(" + "|".join(re.escape(f[:-5]) for f in pages) + r")\.html")
    for lang in [l for l in LANGS if l != "en"]:
        table = json.loads((HERE / "i18n" / f"{lang}.json").read_text(encoding="utf-8"))
        missing = set()
        # land-use script
        lm = T.translate_js(lumap_en, table, missing)
        a = "L=prepare(raw)"
        assert lm.count(a) == 1
        lm = lm.replace(a, "L=prepare(window.TXD?TXD.layers(raw):raw)")
        (ROOT / "landuse" / f"lumap.{lang}.js").write_text(lm, encoding="utf-8")
        kinds = {}
        for line, k in zip((HERE / "i18n" / "en_units.txt").read_text(encoding="utf-8").splitlines(),
                           json.loads((HERE / "i18n" / "en_keys.json").read_text(encoding="utf-8"))):
            kinds[k] = line.split("\t")[1]
        data_tab = {k: v for k, v in table.items() if kinds.get(k) in ("data", "js", "lumap") and "<" not in k and "⟦" not in k}
        for f in pages:
            h = english[f]
            h = T.translate_html(h, table, missing)
            # inline scripts (the main script is the longest)
            scripts = list(re.finditer(r"<script>(.*?)</script>", h, re.S))
            main = max(scripts, key=lambda m: len(m.group(1)))
            js = T.translate_js(main.group(1), table, missing)
            for old, new in [("D=d;A=a;", "D=TXD.data(d);A=TXD.analysis(a);"),
                             (".catch(()=>null);EX=", ".catch(()=>null);OD=TXD.od(OD);EX=")]:
                assert js.count(old) == 1, old
                js = js.replace(old, new)
            h = h[:main.start(1)] + js + h[main.end(1):]
            h = page_re.sub(lambda m: f"{m.group(1)}.{lang}.html", h)
            h = h.replace('src="landuse/lumap.js"', f'src="landuse/lumap.{lang}.js"')
            h = h.replace('<html lang="en">', f'<html lang="{lang}">', 1)
            h = h.replace("</head>", "<script>" + TXD + "(" + json.dumps(data_tab, ensure_ascii=False) + ");</script></head>", 1)
            h = add_switcher(h, f, lang)
            (ROOT / f"{f[:-5]}.{lang}.html").write_text(h, encoding="utf-8")
        report[lang] = sorted(missing)
    for f in pages:
        (ROOT / f).write_text(add_switcher(english[f], f, "en"), encoding="utf-8")
    (HERE / "i18n" / "untranslated.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    return {k: len(v) for k, v in report.items()}
