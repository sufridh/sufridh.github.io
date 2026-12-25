"""Find and replace the English text of the explorer, for translated builds.

Units are keyed by their English text (whitespace collapsed). Translations live in
_src/i18n/<lang>.json as {english: translation}. A unit with no translation stays English.
"""
import html as _html, json, os, pathlib, re, subprocess
from html.parser import HTMLParser

HERE = pathlib.Path(__file__).resolve().parent
NODE_HELPER = HERE / "jsstrings.cjs"

INLINE = {"a", "b", "strong", "em", "i", "span", "small", "sup", "sub", "br", "code", "abbr",
          "kbd", "mark", "u", "s", "time", "wbr", "img", "input", "bdi", "q", "cite"}
VOID = {"br", "img", "input", "wbr", "meta", "link", "hr", "source", "area", "base", "col", "embed", "param", "track"}
RAWTEXT = {"script", "style"}
ATTRS = ("alt", "title", "aria-label", "placeholder", "data-tip")
LETTERS = re.compile(r"[A-Za-z]{2,}")


def norm(s):
    return re.sub(r"\s+", " ", s).strip()


def human(text):
    """True if a piece of text has words a reader sees (not just numbers, names or code)."""
    t = re.sub(r"<[^>]*>", " ", text)
    t = re.sub(r"⟦\d+⟧", " ", t)
    t = _html.unescape(t)
    return bool(LETTERS.search(t))


class _Units(HTMLParser):
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.lines = [0]
        for m in re.finditer("\n", src):
            self.lines.append(m.end())
        self.stack = []   # [tag, inner_start, has_block_child]
        self.units = []   # (start, end)
        self.attrs = []   # (start, end) of attribute values
        self.raw = 0

    def off(self):
        ln, col = self.getpos()
        return self.lines[ln - 1] + col

    def handle_starttag(self, tag, attrs):
        start = self.off()
        text = self.get_starttag_text()
        end = start + len(text)
        if not self.raw:
            for m in re.finditer(r'\s(%s)\s*=\s*("([^"]*)"|\'([^\']*)\')' % "|".join(map(re.escape, ATTRS)), text):
                g = 3 if m.group(3) is not None else 4
                if human(m.group(g)):
                    self.attrs.append((start + m.start(g), start + m.end(g)))
        if tag in RAWTEXT:
            self.raw += 1
        if tag in VOID:
            return
        if tag not in INLINE:
            for s in self.stack:
                s[2] = True
        self.stack.append([tag, end, False])

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in RAWTEXT:
            self.raw = max(0, self.raw - 1)
        pos = self.off()
        while self.stack:
            t, inner, block = self.stack.pop()
            if t == tag:
                if not block and t not in INLINE and t not in RAWTEXT and not self._inside_raw():
                    seg = self.src[inner:pos]
                    if human(seg):
                        self.units.append((inner, pos))
                elif t in INLINE and not self._parent_is_unit_candidate():
                    seg = self.src[inner:pos]
                    if human(seg) and self._loose_inline():
                        self.units.append((inner, pos))
                break

    def _inside_raw(self):
        return any(s[0] in RAWTEXT for s in self.stack)

    def _parent_is_unit_candidate(self):
        return bool(self.stack) and not self.stack[-1][2]

    def _loose_inline(self):
        return False


def html_units(src):
    """Return (units, attrs): lists of (start, end) spans of translatable text in src."""
    p = _Units(src)
    p.feed(src)
    p.close()
    units = sorted(set(p.units))
    # drop units nested in another unit (an inline wrapper inside a leaf block)
    out = []
    for s, e in units:
        if out and s >= out[-1][0] and e <= out[-1][1]:
            continue
        out.append((s, e))
    return out, sorted(set(p.attrs))


def loose_text(src):
    """English text outside units and outside script/style: for checking what was missed."""
    units, attrs = html_units(src)
    keep = []
    last = 0
    for s, e in units:
        keep.append(src[last:s])
        last = e
    keep.append(src[last:])
    rest = "".join(keep)
    rest = re.sub(r"<script.*?</script>|<style.*?</style>", " ", rest, flags=re.S)
    rest = re.sub(r"<[^>]*>", "\n", rest)
    return [norm(x) for x in rest.split("\n") if human(x)]


# ---------- JavaScript ----------

SKIP_JS = re.compile(r"^(\s*\d{3} \d+px |#[0-9a-fA-F]{3,8}$|aria-|data-|\.|\[|\((prefers|max-|min-)|image/|https?:|[\w-]+\.(json|png|webp|js|txt)$|vcr-|claude:|use strict$)")


def js_literals(js):
    r = subprocess.run(["node", str(NODE_HELPER)], input=js, capture_output=True, text=True,
                       cwd=os.environ.get("ACORN_DIR", "/home/claude/tools"))
    if r.returncode:
        raise RuntimeError(r.stderr[:2000])
    return json.loads(r.stdout)


def _runs(text):
    """Split literal text into runs between HTML tags; yields (start, end) within text."""
    pos = 0
    for m in re.finditer(r"<[a-zA-Z/!][^<>]*>", text):
        if m.start() > pos:
            yield pos, m.start()
        pos = m.end()
    if pos < len(text):
        yield pos, len(text)


ATTR_IN_RUN = re.compile(r'(\b(?:title|aria-label|alt|placeholder)=")([^"<>$]*[A-Za-z]{2}[^"<>$]*)(")')


def _usable_run(run):
    if not human(run):
        return False
    if re.search(r'="|=\'|\{|\}|;|=>|\bvar\(|px\b.*\b(sans|serif)', run):
        return False
    s = run.strip()
    if SKIP_JS.match(s):
        return False
    return True


def js_units(js):
    """Keys (English, with ⟦i⟧ for ${...}) of every translatable run in the script."""
    keys = []
    for lit in js_literals(js):
        if lit["isKey"]:
            continue
        text, _ = _lit_text(js, lit)
        for a, b in _runs(text):
            run = text[a:b]
            if _usable_run(run):
                keys.append(norm(run))
    return keys


def _lit_text(js, lit):
    if lit["kind"] == "str":
        return js[lit["start"] + 1:lit["end"] - 1], []
    parts, exprs = [], []
    for i, q in enumerate(lit["quasis"]):
        parts.append(js[q["start"]:q["end"]])
        if i < len(lit["exprs"]):
            parts.append(f"⟦{i}⟧")
            exprs.append(lit["exprs"][i])
    return "".join(parts), exprs


def translate_js(js, table, missing=None):
    lits = [l for l in js_literals(js) if not l["isKey"]]
    lits.sort(key=lambda l: (l["start"], -l["end"]))

    def tr_span(a, b):
        out, pos = [], a
        for l in lits:
            if l["start"] < pos or l["start"] >= b:
                continue
            if l["end"] > b:
                continue
            out.append(js[pos:l["start"]])
            out.append(tr_lit(l))
            pos = l["end"]
        out.append(js[pos:b])
        return "".join(out)

    def tr_text(text, quote):
        res, pos = [], 0
        for a, b in _runs(text):
            res.append(text[pos:a])
            run = text[a:b]
            key = norm(run)
            if not _usable_run(run) and ATTR_IN_RUN.search(run):
                def _sub(m):
                    k2 = norm(m.group(2))
                    if k2 in table:
                        return m.group(1) + table[k2].replace('"', "&quot;").replace(quote, "\\" + quote if quote in "'\"" else quote) + m.group(3)
                    if missing is not None and human(k2):
                        missing.add(k2)
                    return m.group(0)
                res.append(ATTR_IN_RUN.sub(_sub, run))
                pos = b
                continue
            if _usable_run(run) and key in table:
                lead = run[:len(run) - len(run.lstrip())]
                trail = run[len(run.rstrip()):]
                t = table[key]
                if quote in ("'", '"'):
                    t = t.replace("\\", "\\\\").replace(quote, "\\" + quote)
                elif quote == "`":
                    t = t.replace("`", "\\`")
                res.append(lead + t + trail)
            else:
                if _usable_run(run) and missing is not None:
                    missing.add(key)
                res.append(run)
            pos = b
        res.append(text[pos:])
        return "".join(res)

    def tr_lit(l):
        if l["kind"] == "str":
            q = js[l["start"]]
            return q + tr_text(js[l["start"] + 1:l["end"] - 1], q) + q
        text, exprs = _lit_text(js, l)
        t = tr_text(text, "`")
        for i, e in enumerate(exprs):
            t = t.replace(f"⟦{i}⟧", "${" + tr_span(e["start"], e["end"]) + "}", 1)
        return "`" + t + "`"

    return tr_span(0, len(js))


# ---------- HTML ----------

def translate_html(src, table, missing=None):
    units, attrs = html_units(src)
    spans = [(s, e, "u") for s, e in units] + [(s, e, "a") for s, e in attrs]
    spans.sort()
    out, pos = [], 0
    for s, e, kind in spans:
        if s < pos:
            continue
        out.append(src[pos:s])
        seg = src[s:e]
        key = norm(seg)
        if key in table:
            lead = seg[:len(seg) - len(seg.lstrip())]
            trail = seg[len(seg.rstrip()):]
            t = table[key]
            if kind == "a":
                t = t.replace('"', "&quot;")
            out.append(lead + t + trail)
        else:
            if missing is not None:
                missing.add(key)
            out.append(seg)
        pos = e
    out.append(src[pos:])
    return "".join(out)
