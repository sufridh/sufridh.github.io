"""Compare your codes with Gemini's, and (after coding) check the meeting rule.

    python agreement.py --human my_codes.csv
    python agreement.py --human my_codes.csv --key ..\\video_coding_KEY_do_not_open_before_coding.csv

--human: the coding sheet exported from Google Sheets as CSV after you coded it.
--key:   only after all coding is finished. Reports how often the 2-minute meetings
         and the near misses really were interactions, by your codes and by Gemini's.
Writes disagreements.csv: clips where you and Gemini differ, to look at again.
No extra packages needed.
"""
import argparse
import csv
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ORDER = ["conversation", "brief", "nearby_no_contact", "apart", "no_video"]
INTER = {"conversation", "brief"}


def kappa(pairs):
    """Cohen's kappa for a list of (a, b) labels; returns (kappa, n, observed agreement)."""
    n = len(pairs)
    if not n:
        return float("nan"), 0, float("nan")
    po = sum(a == b for a, b in pairs) / n
    ca, cb = Counter(a for a, _ in pairs), Counter(b for _, b in pairs)
    pe = sum(ca[k] * cb[k] for k in set(ca) | set(cb)) / n ** 2
    return ((po - pe) / (1 - pe) if pe < 1 else float("nan")), n, po


def combine(rows):
    """Merge Gemini's answers from both players' videos into one code per clip and run."""
    what = min((r["what_happened"] for r in rows if r["what_happened"] in ORDER),
               key=ORDER.index, default="")
    tog = [r["together_on_screen"] for r in rows]
    together = "yes" if "yes" in tog else ("no" if tog and all(t == "no" for t in tog if t != "unclear") and "no" in tog else "unclear")
    return what, together


def table(pairs, labels, title):
    print(f"\n{title} (rows: you, columns: Gemini)")
    print(" " * 20 + "".join(f"{l[:12]:>13}" for l in labels))
    c = Counter(pairs)
    for a in labels:
        print(f"{a[:19]:<20}" + "".join(f"{c[(a, b)]:>13}" for b in labels))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--human", required=True)
    ap.add_argument("--gemini", default=str(HERE / "gemini_codes.csv"))
    ap.add_argument("--key", default="")
    a = ap.parse_args()

    human = {r["clip_id"]: r for r in csv.DictReader(open(a.human, encoding="utf-8-sig"))
             if r.get("what_happened", "").strip() in ORDER}
    g = defaultdict(list)
    for r in csv.DictReader(open(a.gemini, encoding="utf-8-sig")):
        if not r["error"] and str(r.get("video_tokens", "")).isdigit() and int(r["video_tokens"]) > 0:
            g[(r["clip_id"], r["run"])].append(r)   # only answers where Gemini really got the video
    gem = defaultdict(dict)
    for (cid, run), rows in g.items():
        gem[cid][run] = combine(rows)

    # Gemini against itself
    selfp = [(v["1"][0], v["2"][0]) for v in gem.values() if "1" in v and "2" in v]
    k, n, po = kappa([(x in INTER, y in INTER) for x, y in selfp])
    print(f"Gemini run 1 vs run 2, interaction yes/no: kappa {k:.2f}, agreement {po:.0%}, n = {n}")

    # You against Gemini (run 1)
    both = [c for c in human if "1" in gem.get(c, {})]
    pi = [(human[c]["what_happened"] in INTER, gem[c]["1"][0] in INTER) for c in both]
    k, n, po = kappa(pi)
    print(f"You vs Gemini, interaction yes/no:         kappa {k:.2f}, agreement {po:.0%}, n = {n}   (target: 0.70)")
    pw = [(human[c]["what_happened"], gem[c]["1"][0]) for c in both]
    k, n, po = kappa(pw)
    print(f"You vs Gemini, all five codes:             kappa {k:.2f}, agreement {po:.0%}, n = {n}")
    pt = [(human[c].get("together_on_screen", ""), gem[c]["1"][1]) for c in both
          if human[c].get("together_on_screen", "") in ("yes", "no", "unclear")]
    k, n, po = kappa(pt)
    print(f"You vs Gemini, together on screen:         kappa {k:.2f}, agreement {po:.0%}, n = {n}")
    table(pw, ORDER, "What happened")

    with open(HERE / "disagreements.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["clip_id", "you", "gemini", "gemini_evidence"])
        for c in both:
            if (human[c]["what_happened"] in INTER) != (gem[c]["1"][0] in INTER):
                ev = " | ".join(r["evidence_time"] + " " + r["evidence"] for r in g[(c, "1")])
                w.writerow([c, human[c]["what_happened"], gem[c]["1"][0], ev])
    print("\nDisagreements on interaction saved to disagreements.csv")

    if a.key:
        key = {r["clip_id"]: r for r in csv.DictReader(open(a.key, encoding="utf-8-sig"))}
        print("\nAfter unblinding: share of clips coded as an interaction")
        for who, codes in (("You", {c: human[c]["what_happened"] for c in human}),
                           ("Gemini", {c: v["1"][0] for c, v in gem.items() if "1" in v})):
            for grp in ("encounter", "near miss"):
                cs = [c for c in codes if c in key and key[c]["group"] == grp and codes[c] != "no_video"]
                hit = sum(codes[c] in INTER for c in cs)
                label = "2-min meetings" if grp == "encounter" else "near misses"
                print(f"  {who:<7}{label:<16}{hit}/{len(cs)} = {hit / len(cs):.0%}" if cs else f"  {who:<7}{label:<16}none coded")
        print("  Targets from the design: 70% or more for meetings (precision), under 30% for near misses.")


if __name__ == "__main__":
    main()
