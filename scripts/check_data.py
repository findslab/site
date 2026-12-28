#!/usr/bin/env python3
"""사이트 데이터 전체 무결성·표기 일관성 검사 (읽기 전용). 문제가 있으면 종료 코드 1.

python3 scripts/check_data.py

검사 항목
  [pubs]   필수 필드, year=published_date 연도, 저자 id·표시 개수, 수상 표시와 상세 정보,
           DOI 형식·중복, 같은 제목 중복, 제목 공백·구분 기호, 한국어 논문 국문 제목,
           같은 학술지·학회의 영문명/국문명/색인 통일, 같은 날짜 같은 학술지의 권·호 통일,
           같은 학회 발표 날짜 통일, 인용문 누락
  [authors] 이름 공백, 같은 국문 이름의 중복 id
  [activities] id 중복, 같은 학술지 중복, 날짜 형식, 색인 값, 발행처 표기 변형
  [honors] 날짜 형식·순서, 수상자 등급 값, 논문 수상 표시와 Honors 짝
  [news]   index.json 과 파일 일치, 머리말 필드, 파일명 날짜 = date
  [indexing] indexing.json 의 학술지가 실제 논문에 있는지, 대표 색인(indexing_group)이 그 논문의 색인 중 최고 등급인지
             (SCIE = SSCI > A&HCI > ESCI > Scopus > Other International), SCIE·SSCI 학술지가 Scopus 대조를 거쳤는지
  [readme] README 의 논문·학술 활동·디렉터 수상 숫자
"""
import glob, json, re, sys
from collections import defaultdict, Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public" / "data"
load = lambda p: json.loads((D / p).read_text(encoding="utf-8"))
pubs, authors = load("pubs.json"), load("authors.json")
acts = load("academicactivities.json")["activities"]
honors = load("honors.json")
errs, warns = [], []
E = lambda m: errs.append(m)
W = lambda m: warns.append(m)
short = lambda p: (p.get("title_ko") or p["title"])[:40]

# ---------------- pubs ----------------
REQ = ["type", "indexing_group", "published_date", "year", "title", "authors", "author_marks", "venue", "language", "awards"]
for p in pubs:
    for k in REQ:
        if k not in p:
            E(f"[pubs] {short(p)}: '{k}' 없음")
    # year = 인용 연도. 권이 배정된 학술지는 권의 연도라 온라인 공개 연도보다 늦을 수 있다(README "날짜와 연도")
    dy = int(p["published_date"][:4])
    if str(p.get("year")) != str(dy):
        late_volume = p["type"] == "journal" and (p.get("volume") or "").strip() and isinstance(p.get("year"), int) and dy < p["year"] <= dy + 3
        if not late_volume:
            E(f"[pubs] {short(p)}: year {p.get('year')} ≠ 날짜 {p['published_date']}")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", p["published_date"]):
        E(f"[pubs] {short(p)}: 날짜 형식 {p['published_date']}")
    if len(p["authors"]) != len(p["author_marks"]):
        E(f"[pubs] {short(p)}: 저자 {len(p['authors'])}명 ≠ 표시 {len(p['author_marks'])}개")
    for a in p["authors"]:
        if str(a) not in authors:
            E(f"[pubs] {short(p)}: 저자 id {a} 가 authors.json 에 없음")
    if p.get("awards") and not p.get("award_details"):
        E(f"[pubs] {short(p)}: 수상 표시만 있고 상세(award_details) 없음")
    if p.get("award_details") and not p.get("awards"):
        E(f"[pubs] {short(p)}: 상세는 있는데 수상 표시(awards) 0")
    ads = p.get("award_details") or []
    ads = ads if isinstance(ads, list) else [ads]
    if ads and p.get("awards") != len(ads):
        E(f"[pubs] {short(p)}: 수상 수(awards) {p.get('awards')} ≠ 상세(award_details) {len(ads)}건")
    for ad in ads:
        for k in ("prize", "prize_ko", "organization", "organization_ko"):
            if not ad.get(k):
                E(f"[pubs] {short(p)}: award_details.{k} 비어 있음")
    doi = p.get("doi", "")
    if doi and not re.match(r"^10\.\d{4,9}/\S+$", doi):
        E(f"[pubs] {short(p)}: DOI 형식 '{doi}'")
    for k in ("title", "title_ko"):
        t = p.get(k) or ""
        if t != t.strip() or "  " in t:
            E(f"[pubs] {short(p)}: {k} 앞뒤·연속 공백")
    if p.get("language") == "Korean" and p["type"] in ("journal", "conference") and not p.get("title_ko"):
        E(f"[pubs] {short(p)}: 한국어 논문인데 국문 제목 없음")
    if not p.get("citations"):
        E(f"[pubs] {short(p)}: 인용문(citations) 없음")

dois = Counter(p["doi"].lower() for p in pubs if p.get("doi"))
for d_, n in dois.items():
    if n > 1:
        E(f"[pubs] DOI 중복 {d_} ({n}건)")
seen = defaultdict(list)
for p in pubs:
    seen[(p["type"], (p.get("title_ko") or p["title"]).strip().lower())].append(p["published_date"])
for (t, ti), ds in seen.items():
    if len(ds) > 1:
        E(f"[pubs] 같은 제목 {t} {len(ds)}건: {ti[:40]} {ds}")

# 학술지·학회 이름/색인 통일
by_ko = defaultdict(list)
for p in pubs:
    if p.get("venue_ko"):
        by_ko[(p["type"], p["venue_ko"])].append(p)
for (t, vk), ps in by_ko.items():
    ens = Counter(p["venue"] for p in ps)
    if len(ens) > 1:
        E(f"[pubs] '{vk}' 영문명이 {len(ens)}가지: {dict(ens)}")
    if t == "journal":
        idx = Counter(p["indexing_group"] for p in ps)
        if len(idx) > 1:
            E(f"[pubs] 학술지 '{vk}' 색인이 섞임: {dict(idx)}")
    if t == "conference":
        ds = sorted({p["published_date"] for p in ps})
        if len(ds) > 1:
            span = (date.fromisoformat(ds[-1]) - date.fromisoformat(ds[0])).days
            if span > 3:
                E(f"[pubs] 학회 '{vk}' 발표 날짜가 {span}일 벌어짐: {ds}")
by_en = defaultdict(set)
for p in pubs:
    if p.get("venue_ko"):
        by_en[(p["type"], p["venue"])].add(p["venue_ko"])
for (t, ve), kos in by_en.items():
    if len(kos) > 1:
        E(f"[pubs] 영문 '{ve}' 의 국문명이 {len(kos)}가지: {sorted(kos)}")
# 같은 학술지·같은 날짜 → 같은 권·호
vi = defaultdict(set)
for p in pubs:
    if p["type"] == "journal" and p.get("volume"):
        vi[(p["venue"], p["published_date"])].add((p.get("volume"), p.get("issue")))
for (v, d_), s in vi.items():
    if len(s) > 1:
        E(f"[pubs] {v} {d_} 권·호가 섞임: {sorted(s)}")

# ---------------- authors ----------------
ko_ids = defaultdict(list)
for k, v in authors.items():
    for f in ("en", "ko"):
        if v.get(f, "") != v.get(f, "").strip() or "  " in v.get(f, ""):
            E(f"[authors] {k} {f} 공백 '{v.get(f)}'")
    ko_ids[v["ko"]].append(k)
used = Counter(a for p in pubs for a in p["authors"])
HOMONYMS = {"이도영", "이채민"}  # 확인된 동명이인 (각각 다른 사람)
for n, ids in ko_ids.items():
    if len(ids) > 1 and n not in HOMONYMS:
        W(f"[authors] 국문 이름 '{n}' id 여러 개 {ids} (동명이인이 아니면 합쳐야 함; 사용 {[used[int(i)] for i in ids]})")

# ---------------- activities ----------------
ids = Counter(a["id"] for a in acts)
for i, n in ids.items():
    if n > 1:
        E(f"[activities] id {i} 중복")
jn = Counter(a["name"].lower() for a in acts if a["category"] == "journal")
for n, c in jn.items():
    if c > 1:
        E(f"[activities] 학술지 중복: {n}")
INDEX = {"SCIE", "SSCI", "A&HCI", "ESCI", "Scopus", "KCI", "Other International", "Other Domestic"}
for a in acts:
    for k in ("since", "period"):
        v = a.get(k)
        if v and not re.fullmatch(r"\d{4}-\d{2}(-\d{2})?( – (Present|\d{4}-\d{2}(-\d{2})?))?", v):
            E(f"[activities] {a['name'][:40]}: {k} 형식 '{v}'")
    if a["category"] == "journal" and a.get("type") not in INDEX:
        E(f"[activities] {a['name']}: 색인 값 '{a.get('type')}'")
    if a.get("url") and not a["url"].startswith("https://"):
        W(f"[activities] {a['name']}: url '{a['url']}'")
pubn = Counter(a.get("publisher", "") for a in acts if a["category"] == "journal")
norm = lambda s: re.sub(r"[^a-z]", "", s.lower().replace("nature", "").replace("open", ""))
groups = defaultdict(set)
for n in pubn:
    if norm(n):  # 영문 발행처만 비교
        groups[norm(n)].add(n)
for g, ns in groups.items():
    if len(ns) > 1:
        W(f"[activities] 발행처 표기 변형: {sorted(ns)}")

# ---------------- honors ----------------
MON = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()  # Honors 날짜는 화면에서 다시 정렬하므로 순서는 보지 않는다
LEVEL = {"phd", "ms", "bs", "최인수", "doctoral", "master", "lab_intern", "mentee", "former_mentee", "others", "undergrad"}
for y, items in honors.items():
    prev = None
    for e in items:
        dt = e.get("date", "")
        m = re.fullmatch(r"([A-Z][a-z]{2}) (\d{1,2})", dt)
        if not (m and m.group(1) in MON) and not re.fullmatch(r"\d{4}-\d{2} – \d{4}-\d{2}", dt):
            E(f"[honors] {y} {e['title']}: 날짜 형식 '{dt}' (\"Nov 6\" 또는 장학금 기간 \"2021-03 – 2025-02\")")
        for w in e["winners"]:
            if w["level"] not in LEVEL:
                E(f"[honors] {y} {e['title']}: 등급 '{w['level']}'")
# 논문 수상 ↔ Honors
hk = defaultdict(list)
for y, items in honors.items():
    for e in items:
        hk[(y, e.get("organization", ""))].append(e)
for p in pubs:
    ads = p.get("award_details") or []
    for ad in (ads if isinstance(ads, list) else [ads]):
        y = p["published_date"][:4]
        orgs = [o for o in re.split(r"[·;]\s*", ad.get("organization_ko", ""))]
        if not any(hk.get((y, o)) or hk.get((y, ad.get("organization_ko", ""))) for o in orgs):
            W(f"[honors] {y} 논문 수상 '{ad.get('prize_ko')}' ({ad.get('organization_ko')}) 에 맞는 Honors 항목 없음: {short(p)}")

# ---------------- news ----------------
idx = load("news/index.json")["files"]
files = {Path(f).name for f in glob.glob(str(D / "news" / "*.md"))}
for f in set(idx) - files:
    E(f"[news] index.json 에 있는데 파일 없음: {f}")
for f in files - set(idx):
    E(f"[news] 파일은 있는데 index.json 에 없음: {f}")
for a_, b_ in zip(idx, idx[1:]):
    if a_[:10] < b_[:10] or (a_[:10] == b_[:10] and a_ < b_):
        W(f"[news] index.json 순서: {a_} 다음에 {b_} (최신 날짜가 위, 같은 날은 나중에 쓴 -2 가 -1 보다 위)")
for f in files:
    t = (D / "news" / f).read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---", t, re.S)
    if not m:
        E(f"[news] {f}: 머리말 없음")
        continue
    fm = dict(re.findall(r'^(\w+):\s*"?(.*?)"?\s*$', m.group(1), re.M))
    for k in ("title", "date", "author", "excerpt", "tag"):
        if not fm.get(k):
            E(f"[news] {f}: 머리말 '{k}' 없음")
    if fm.get("date") and fm["date"] != f[:10]:
        E(f"[news] {f}: date {fm['date']} ≠ 파일명")

# ---------------- 색인: 개수(대표 색인)와 필터(모든 색인) ----------------
ixd = load("indexing.json")
RANK = {"SCIE": 1, "SSCI": 1, "A&HCI": 2, "ESCI": 3, "Scopus": 4, "Other International": 5}
journal_venues = {p["venue"] for p in pubs if p["type"] == "journal"}
for sec in ("scopus", "kci"):
    for v in ixd.get(sec, {}):
        if v not in journal_venues:
            E(f"[indexing] indexing.json {sec}: '{v}' 학술지 논문이 없음")
for p in pubs:
    if p["type"] != "journal":
        continue
    g = p["indexing_group"]
    allix = [g] + p.get("indexing_extra", [])
    sc = ixd.get("scopus", {}).get(p["venue"])
    if sc and p["year"] >= sc.get("from", 0):
        allix.append("Scopus")
    ranked = [x for x in allix if x in RANK]
    if g in RANK and ranked and RANK[g] > min(RANK[x] for x in ranked):
        E(f"[indexing] {short(p)}: 대표 색인 {g} 보다 높은 색인 {sorted(ranked, key=RANK.get)[0]} 이 있음")
for v in sorted({p["venue"] for p in pubs if p["type"] == "journal" and p["indexing_group"] in ("SCIE", "SSCI")}):
    if v not in ixd.get("scopus", {}):
        W(f"[indexing] SCIE·SSCI 학술지 '{v}' 의 Scopus 등재 여부가 indexing.json 에 없음 (Scopus 목록으로 확인 후 추가)")

# ---------------- 학술지 지표 (journalmetrics.json) ----------------
jm = load("journalmetrics.json")
def _edition(rel, d):
    best = None
    for y, r in rel.items():
        if r <= d and (best is None or y > best):
            best = y
    return best
used = set()
for p in pubs:
    if p["type"] != "journal":
        continue
    g, v, d = p.get("indexing_group"), p.get("venue"), p.get("published_date", "")
    if g in ("SCIE", "SSCI", "A&HCI"):
        y = _edition(jm["jcr_releases"], d)
        if y and not jm["jcr"].get(v, {}).get(y):
            W(f"[metrics] JCR {y} 지표 없음: {v} ({d}) — 배지가 안 나옵니다")
        used.add(("jcr", v, y))
    elif g in ("ESCI", "Scopus", "Other International"):
        used.add(("citescore", v, _edition(jm["citescore_releases"], d)))
for kind in ("jcr", "citescore"):
    for v, years in jm[kind].items():
        for y, m_ in years.items():
            if (kind, v, y) not in used:
                W(f"[metrics] 쓰이지 않는 {kind} {y}: {v}")
            if kind == "jcr":
                for k in ("jif", "q", "pct", "rank", "category"):
                    if m_.get(k) in (None, ""):
                        E(f"[metrics] {v} {y}: '{k}' 없음")
                if m_.get("q") not in ("Q1", "Q2", "Q3", "Q4"):
                    E(f"[metrics] {v} {y}: Q 값 {m_.get('q')}")
                for c in m_.get("categories", []):
                    if c[3] > m_["pct"]:
                        E(f"[metrics] {v} {y}: 대표 분야보다 백분위 높은 분야 {c[0]}")

# ---------------- 부제 줄표(—) 표기 ----------------
# 과제명은 "제목\n— 부제"로 줄을 바꾸고, 논문 제목은 "제목 — 부제"로 한 줄에 쓴다
def dash(where, t, brk):
    bad = re.search(r"\s[-–]{1,3}\s", t or "") or (re.search(r"[^\n]—|—(?! )", t or "") if brk else re.search(r"\n|(?<! )—|—(?! )", t or ""))
    if bad:
        E(f"[dash] {where}: 부제 표기는 {'줄바꿈 뒤 — ' if brk else '한 줄에서 — '}로 — {t!r}")

for x in load("projects.json"):
    dash("projects", x["titleKo"], True); dash("projects", x["titleEn"], True)
    if ("\n" in x["titleKo"]) != ("\n" in x["titleEn"]):
        E(f"[dash] projects: 국문·영문 중 한쪽만 부제 줄바꿈 — {x['titleKo']!r}")
for f_ in sorted((D / "members").glob("*.json")):
    r_ = (json.loads(f_.read_text(encoding="utf-8")).get("research") or {})
    for q_ in [r_.get("project")] + (r_.get("projects") or []):
        for v_ in (q_ or {}).values():
            dash(f_.name, v_ if isinstance(v_, str) else "", True)
for p_ in pubs:
    dash("pubs", p_["title"], False); dash("pubs", p_.get("title_ko"), False)

# ---------------- README ----------------
rd = (ROOT / "README.md").read_text(encoding="utf-8")
tc = Counter(p["type"] for p in pubs)
m = re.search(r"논문 (\d+)편\(학술지 (\d+)·학회 (\d+)·저서 (\d+)·보고서 (\d+)\)", rd)
want = (len(pubs), tc["journal"], tc["conference"], tc["book"], tc["report"])
if not m or tuple(map(int, m.groups())) != want:
    E(f"[readme] 논문 수 표기 {m.groups() if m else None} ≠ 실제 {want}")
m = re.search(r"학술 활동 (\d+)건\(학술지 리뷰 (\d+)곳\)", rd)
want = (len(acts), sum(a["category"] == "journal" for a in acts))
if not m or tuple(map(int, m.groups())) != want:
    E(f"[readme] 학술 활동 표기 {m.groups() if m else None} ≠ 실제 {want}")
m = re.search(r"디렉터 수상 (\d+)건", rd)
want = sum(1 for v in honors.values() for e in v if any(w["name"] == "최인수" for w in e["winners"]))
if not m or int(m.group(1)) != want:
    E(f"[readme] 디렉터 수상 표기 {m.group(1) if m else None} ≠ 실제 {want}")

for m_ in errs:
    print("ERROR", m_)
for m_ in warns:
    print("WARN ", m_)
print(f"[check_data] 오류 {len(errs)}건, 확인 필요 {len(warns)}건")
sys.exit(1 if errs else 0)
