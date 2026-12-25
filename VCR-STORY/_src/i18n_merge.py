"""Merge the numbered translation files (i18n/t*.txt) into i18n/id.json and i18n/ja.json.

Each file holds blocks of '#N', 'id: ...', 'ja: ...', where N is a line of i18n/en_units.txt.
Tags in the English are written there as ⟨n⟩…⟨/n⟩ and ⟨n/⟩; this puts the real tags back.
"""
import json, pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent / "i18n"
keys = json.loads((HERE / "en_keys.json").read_text(encoding="utf-8"))
VOID = {"br", "img", "input", "wbr", "meta", "link", "hr", "source", "area", "base", "col", "embed", "param", "track"}

def tags_of(k):
    opens, closes, stack, n = {}, {}, [], 0
    for m in re.finditer(r"<[a-zA-Z/][^<>]*>", k):
        tag = m.group(0)
        if tag.startswith("</"):
            i = stack.pop() if stack else None
            if i is not None:
                closes[i] = tag
            continue
        n += 1
        name = re.match(r"<([a-zA-Z0-9]+)", tag).group(1).lower()
        opens[n] = tag
        if not (name in VOID or tag.endswith("/>")):
            stack.append(n)
    return opens, closes

def restore(k, t):
    opens, closes = tags_of(k)
    def rep(m):
        slash, i, void = m.group(1), int(m.group(2)), m.group(3)
        if slash:
            return closes[i]
        return opens[i]
    return re.sub(r"⟨(/?)(\d+)(/?)⟩", rep, t)

tr = {"id": {}, "ja": {}}
problems = []
for f in sorted(HERE.glob("t*.txt")):
    cur = None
    for line in f.read_text(encoding="utf-8").splitlines():
        if line.startswith("#"):
            cur = int(line[1:])
        elif line[:4] in ("id: ", "ja: ") and cur:
            lang, text = line[:2], line[4:]
            k = keys[cur - 1]
            want = sorted(re.findall(r"⟨/?\d+/?⟩", re.sub(r"<[a-zA-Z/][^<>]*>", "", "")))
            src_ph = sorted(re.findall(r"⟨/?\d+/?⟩", _ph := None or ""))
            try:
                full = restore(k, text)
            except KeyError as e:
                problems.append((f.name, cur, lang, "bad tag", str(e)))
                continue
            # check tags and ${} placeholders
            if sorted(re.findall(r"<[^<>]+>", full)) != sorted(re.findall(r"<[^<>]+>", k)):
                problems.append((f.name, cur, lang, "tags differ"))
            if set(re.findall(r"⟦\d+⟧", full)) - set(re.findall(r"⟦\d+⟧", k)):
                problems.append((f.name, cur, lang, "unknown ${} slot"))
            tr[lang][k] = full
for lang in tr:
    (HERE / f"{lang}.json").write_text(json.dumps(tr[lang], ensure_ascii=False, indent=1), encoding="utf-8")
print({l: len(v) for l, v in tr.items()}, "problems:", problems[:20], len(problems))
