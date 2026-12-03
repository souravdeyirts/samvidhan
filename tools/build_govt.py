"""Build data/govt.js (window.COI_GOVT) from the research files in tools/govt-src/.

Inputs (JSON, one per research batch):
  union1.json .. union3.json  {ministries, elections, newParties, unverified}
  union4.json                 {governorsGeneral, presidents, vicePresidents, deputyPMs, lokSabhas,
                               presidentsRule, events, newParties, sources, unverified}
  states1.json .. states4.json {states, newParties, unverified}
  parties-seed.json           {id: full name}

People are keyed by Wikidata Q-id when known, otherwise by a slug of the name.
Run:  python -I tools/build_govt.py tools/govt-src data/govt.js
It also prints a consistency report (overlaps, gaps, unknown ids).
"""
import json, re, sys, glob, os, unicodedata

sys.stdout.reconfigure(encoding="utf-8")
SRC, OUT = sys.argv[1], sys.argv[2]
CHECKED = "December 2026"

def load(name):
    p = os.path.join(SRC, name)
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}

seed = load("parties-seed.json")
unions = [load(f"union{i}.json") for i in (1, 2, 3)]
u4 = load("union4.json")
states_src = [load(f"states{i}.json") for i in (1, 2, 3, 4)]
batches = unions + [u4] + states_src

# ---------------------------------------------------------------- parties
names = dict(seed)
for b in batches:
    for k, v in (b.get("newParties") or {}).items():
        names.setdefault(k, v if isinstance(v, str) else v.get("name", k))

SHORT = {"gpdf": "PDF", "inc": "INC", "incr": "INC(R)", "inco": "INC(O)", "inci": "INC(I)", "bjp": "BJP", "bjs": "BJS", "janata": "JNP",
         "jds": "JD(S)", "jdu": "JD(U)", "jd": "JD", "jds_sj": "SJP", "bld": "BLD", "lkd": "LKD", "cpi": "CPI", "cpim": "CPI(M)",
         "psp": "PSP", "ssp": "SSP", "swa": "SWA", "dmk": "DMK", "aiadmk": "AIADMK", "tdp": "TDP", "brs": "BRS", "ysrcp": "YSRCP",
         "sp": "SP", "bsp": "BSP", "rjd": "RJD", "aitc": "AITC", "bjd": "BJD", "ss": "SHS", "ssubt": "SS(UBT)", "ncp": "NCP",
         "sad": "SAD", "aap": "AAP", "jknc": "JKNC", "jkpdp": "PDP", "agp": "AGP", "jmm": "JMM", "mnf": "MNF", "zpm": "ZPM",
         "npf": "NPF", "ndpp": "NDPP", "npp": "NPP", "skm": "SKM", "sdf": "SDF", "mgp": "MGP", "inld": "INLD", "kc": "KC",
         "ind": "IND", "none": "—"}
# conventional colours as commonly used in Indian election graphics
COLOUR = {"inc": "#19aaed", "incr": "#19aaed", "inci": "#19aaed", "inco": "#5b8fb0", "bjp": "#f47216", "bjs": "#e8803a",
          "janata": "#2e7d32", "bld": "#3f8f45", "lkd": "#4e9a51", "jd": "#2c8a5a", "jds": "#127a3c", "jdu": "#1b5e20",
          "jds_sj": "#5f8f3a", "cpi": "#d32f2f", "cpim": "#b71c1c", "psp": "#8e5aa8", "ssp": "#a05ab5", "swa": "#7a6a2f",
          "dmk": "#c62828", "aiadmk": "#2e7d32", "tdp": "#e3c210", "brs": "#e6528f", "ysrcp": "#1569c7", "sp": "#d81b1b",
          "bsp": "#22409a", "rjd": "#0b7a3e", "aitc": "#20c646", "bjd": "#2e8b57", "ss": "#f57c00", "ssubt": "#ef6c00",
          "ncp": "#00897b", "sad": "#0d47a1", "aap": "#0072b0", "jknc": "#b71c1c", "jkpdp": "#1b5e20", "agp": "#00a2e8",
          "jmm": "#196f3d", "mnf": "#2a5caa", "zpm": "#e07b00", "npf": "#7b1fa2", "ndpp": "#d35400", "npp": "#c0392b",
          "skm": "#e53935", "sdf": "#f9a825", "mgp": "#ad1457", "inld": "#1e8449", "kc": "#795548", "ind": "#808080",
          "none": "#9e9e9e"}
FALLBACK = ["#6d4c41", "#00838f", "#8e24aa", "#c0ca33", "#5d4037", "#3949ab", "#00796b", "#d81b60", "#7cb342", "#546e7a",
            "#f4511e", "#6a1b9a", "#827717", "#0277bd", "#ad1457", "#4e342e"]

used_parties = set()

# ---------------------------------------------------------------- people
def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def normname(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower())

QID = re.compile(r"^Q\d+$")
name2wd = {}
def harvest(o):
    if isinstance(o, dict):
        n, w = o.get("name"), o.get("wd")
        if isinstance(n, str) and isinstance(w, str) and QID.match(w):
            name2wd.setdefault(normname(n), w)
        for v in o.values(): harvest(v)
    elif isinstance(o, list):
        for v in o: harvest(v)
for b in batches: harvest(b)

people = {}
def person(rec):
    """rec: dict with name/wd (or {'name','wd'} nested). Returns person id."""
    if not rec: return None
    if isinstance(rec, str): rec = {"name": rec}
    n = (rec.get("name") or "").strip()
    w = rec.get("wd") if isinstance(rec.get("wd"), str) and QID.match(rec.get("wd") or "") else name2wd.get(normname(n))
    pid = w or slug(n)
    if not pid: return None
    if pid not in people:
        people[pid] = {"n": n}
        if w: people[pid]["wd"] = w
    return pid

def party(pid):
    pid = (pid or "").strip() or "none"
    pid = {"incr": "inc", "inci": "inc"}.get(pid, pid)  # one label for the Congress led by Indira Gandhi after 1969
    used_parties.add(pid)
    return pid

def clean_d(d):
    if d in (None, "", "present", "incumbent"): return None
    d = str(d).strip()
    return d if re.match(r"^\d{4}(-\d{2}(-\d{2})?)?$", d) else None

def office(r, extra=()):
    o = {"p": person(r), "from": clean_d(r.get("from")), "to": clean_d(r.get("to"))}
    if r.get("acting"): o["acting"] = True
    for k in extra:
        if r.get(k) not in (None, "", [], False): o[k] = r[k]
    return o

def sources(lst):
    out = []
    for s in lst or []:
        if isinstance(s, str): s = {"t": s, "u": s}
        u = s.get("u") or s.get("url")
        if u and re.match(r"^https?://", u): out.append({"t": s.get("t") or s.get("title") or u, "u": u})
    return out

# ---------------------------------------------------------------- union
ministries, elections = [], []
for b in unions:
    for m in b.get("ministries") or []:
        pm = person(m.get("pm"))
        cab = []
        for c in m.get("cabinet") or []:
            o = {"p": person(c), "party": party(c.get("party")), "ports": [p for p in (c.get("ports") or []) if p]}
            if clean_d(c.get("from")): o["from"] = clean_d(c.get("from"))
            if clean_d(c.get("to")): o["to"] = clean_d(c.get("to"))
            if c.get("note"): o["note"] = c["note"]
            cab.append(o)
        kind = m.get("kind") or ""
        ministries.append({
            "id": m["id"], "name": m.get("name") or m["id"], "pm": pm, "from": clean_d(m.get("from")), "to": clean_d(m.get("to")),
            "ls": m.get("ls"), "party": party(m.get("party")), "partners": [party(x) for x in (m.get("partners") or [])],
            "alliance": m.get("alliance") or "", "kind": kind, "acting": bool(m.get("acting") or (m.get("pm") or {}).get("acting")), "formed": m.get("formed") or "", "ended": m.get("ended") or "",
            "cabinet": cab, "events": [x if isinstance(x, str) else x.get("text", "") for x in (m.get("events") or [])],
            "sources": sources(m.get("sources"))})
    for el in b.get("elections") or []:
        elections.append({"n": el.get("n"), "name": el.get("name"), "from": clean_d(el.get("from")), "to": clean_d(el.get("to")),
                          "seats": el.get("seats"), "turnout": el.get("turnout"),
                          "results": [{"party": party(r.get("party")), "seats": r.get("seats") or 0} for r in (el.get("results") or [])],
                          "note": el.get("note") or "", "sources": sources(el.get("sources"))})
ministries.sort(key=lambda m: m["from"] or "")
elections.sort(key=lambda e: e["from"] or "")
seen_ids = set()
for m in ministries:
    if m["id"] in seen_ids: print("DUPLICATE ministry id", m["id"])
    seen_ids.add(m["id"])

union = {
    "governorsGeneral": [office(r, ("note",)) for r in u4.get("governorsGeneral") or []],
    "presidents": [office(r, ("note",)) for r in u4.get("presidents") or []],
    "vicePresidents": [office(r, ("note",)) for r in u4.get("vicePresidents") or []],
    "deputyPMs": [office(r) for r in u4.get("deputyPMs") or []],
    "ministries": ministries, "elections": elections,
    "lokSabhas": [{"n": l.get("n"), "from": clean_d(l.get("from")), "to": clean_d(l.get("to")),
                   "speakers": [office(s, ("note",)) for s in l.get("speakers") or []]} for l in u4.get("lokSabhas") or []],
    "presidentsRule": sorted([{k: v for k, v in {"state": r.get("state"), "unit": r.get("unit"), "from": clean_d(r.get("from")),
                                "to": clean_d(r.get("to")), "kind": r.get("kind") or "art356", "basis": r.get("basis"), "reason": r.get("reason") or ""}.items() if v not in (None, "")}
                              for r in u4.get("presidentsRule") or []], key=lambda r: r.get("from") or ""),
    "events": sorted([{"date": clean_d(e.get("date")), "title": e.get("title"), "text": e.get("text") or "", "tags": e.get("tags") or []}
                      for e in u4.get("events") or [] if clean_d(e.get("date"))], key=lambda e: e["date"]),
    "sources": sources(u4.get("sources")),
}

# ---------------------------------------------------------------- states
states = []
for b in states_src:
    for s in b.get("states") or []:
        cms = []
        for c in s.get("cms") or []:
            o = office(c, ("unit", "note"))
            o["party"] = party(c.get("party"))
            cms.append(o)
        cms.sort(key=lambda c: c["from"] or "")
        govs = sorted([office(g, ("unit", "title")) for g in s.get("governors") or []], key=lambda g: g["from"] or "")
        states.append({"id": s["id"], "name": s["name"], "type": s.get("type") or "state", "formed": clean_d(s.get("formed")),
                       "formedText": s.get("formedText") or "", "act": s.get("act"), "predecessors": s.get("predecessors") or [],
                       "capital": s.get("capital") or "", "seats": s.get("seats") or {}, "cms": cms, "governors": govs,
                       "sources": sources(s.get("sources"))})
states.sort(key=lambda s: (s["type"] != "state", s["name"]))

# ---------------------------------------------------------------- corrections (fixes.json)
fixes = load("fixes.json")
stmap = {s["id"]: s for s in states}
for f in fixes.get("cms") or []:
    hit = [c for c in stmap[f["state"]]["cms"] if people[c["p"]]["n"] == f["name"] and c["from"] == f["from"]]
    if len(hit) != 1: print("FIX NOT APPLIED", f); continue
    hit[0].update(f["set"])
for f in fixes.get("pr") or []:
    hit = [r for r in union["presidentsRule"] if r.get("state") == f["state"] and r.get("from") == f["from"]]
    if len(hit) != 1: print("FIX NOT APPLIED", f); continue
    hit[0].update(f["set"])

# ---------------------------------------------------------------- parties out
parties, fi = {}, 0
for pid in sorted(used_parties):
    c = COLOUR.get(pid)
    if not c: c = FALLBACK[fi % len(FALLBACK)]; fi += 1
    parties[pid] = {"n": names.get(pid, pid), "s": SHORT.get(pid, pid.upper()[:6]), "c": c}

# ---------------------------------------------------------------- report
def report():
    issues = []
    def chk_seq(label, lst, allow_overlap_acting=True):
        lst = [r for r in lst if r.get("from")]
        for r in lst:
            if r.get("to") and r["to"] < r["from"]: issues.append(f"{label}: to<from {people.get(r.get('p'), {}).get('n')} {r['from']}..{r['to']}")
        for a, b2 in zip(lst, lst[1:]):
            if a.get("to") and a["to"] > b2["from"] and not (b2.get("acting") or a.get("acting")):
                issues.append(f"{label}: overlap {people.get(a.get('p'),{}).get('n')} to {a['to']} / {people.get(b2.get('p'),{}).get('n')} from {b2['from']}")
        open_ = [r for r in lst if not r.get("to")]
        if len(open_) > 1: issues.append(f"{label}: {len(open_)} open-ended holders")
    chk_seq("PM", ministries); chk_seq("President", union["presidents"]); chk_seq("VP", union["vicePresidents"])
    for a, b2 in zip(ministries, ministries[1:]):
        if a["to"] and b2["from"] and a["to"] < b2["from"]:
            from datetime import date
            gap = (date.fromisoformat(b2["from"][:10]) - date.fromisoformat(a["to"][:10])).days if len(a["to"]) == 10 and len(b2["from"]) == 10 else "?"
            if gap != 0 and gap != 1: issues.append(f"PM gap {a['id']} {a['to']} -> {b2['id']} {b2['from']} ({gap}d)")
    sids = {s["id"] for s in states}
    for s in states:
        for unit in sorted({c.get("unit") for c in s["cms"]}, key=str):
            chk_seq(f"CM {s['id']}/{unit}", [c for c in s["cms"] if c.get("unit") == unit])
        if not s["cms"] and s["type"] == "state": issues.append(f"{s['id']}: no CMs")
        if not s["governors"]: issues.append(f"{s['id']}: no governors")
    for r in union["presidentsRule"]:
        if r.get("state") not in sids: issues.append(f"PR unknown state {r.get('state')}")
    for pid in used_parties:
        if pid not in names: issues.append(f"party id without name: {pid}")
    for m in ministries:
        if not m["cabinet"]: issues.append(f"ministry {m['id']} has no cabinet")
    return issues

iss = report()
print(f"ministries {len(ministries)}, elections {len(elections)}, presidents {len(union['presidents'])}, VPs {len(union['vicePresidents'])}, "
      f"lok sabhas {len(union['lokSabhas'])}, PR {len(union['presidentsRule'])}, events {len(union['events'])}, states {len(states)}, "
      f"CMs {sum(len(s['cms']) for s in states)}, governors {sum(len(s['governors']) for s in states)}, people {len(people)}, parties {len(parties)}")
print(f"{len(iss)} issues"); [print("  -", x) for x in iss]
unv = [x for b in batches for x in (b.get("unverified") or [])]
print(f"{len(unv)} unverified notes from research")

data = {"checked": CHECKED, "union": union, "states": states, "parties": parties, "people": people}
with open(OUT, "w", encoding="utf-8") as f:
    f.write("/* Generated by tools/build_govt.py from tools/govt-src/. Do not edit by hand. */\n")
    f.write("window.COI_GOVT = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("wrote", OUT, os.path.getsize(OUT), "bytes")
