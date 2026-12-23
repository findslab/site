#!/usr/bin/env python3
"""학부연구생 Alumni·멤버 데이터 무결성 검사 (읽기 전용). 문제가 있으면 종료 코드 1.

python3 scripts/check_members.py

검사 항목
  - alumni.json 학부 동문: 과제(projects) 비어 있음, "[수료 시 표기]" 같은 자리표시 남음
  - avatar 지정 여부와 public/images/members/<avatar>.webp 존재
    (avatar 가 없으면 영문 이름 이니셜로 사진을 찾으므로 다른 사람 사진이 뜰 수 있다)
  - 영문 이름(nameEn)이 authors.json 의 영문 표기와 같은지
  - 멤버 파일(members/*.json)의 영문 이름(name.en)이 alumni.json 의 nameEn 과 같은지 (없으면 상세 페이지 제목이 한글로 나온다)
  - 멤버 파일(members/*.json)과 상태 일치: alumni.json 에 있는데 active/removed 이거나, 그 반대
  - 다시 참가한 사람은 alumni.json 에 지난 기수, 멤버 파일에 새 기수가 함께 있어야 active 로 둘 수 있음
  - 재학(active) 멤버 파일이 current.tsx 의 memberFiles 목록과 같은지
  - 같은 avatar 를 두 사람이 쓰는지
"""
import glob, json, os, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "public" / "data"
alumni = json.loads((D / "alumni.json").read_text(encoding="utf-8"))["undergradAlumni"]
authors = json.loads((D / "authors.json").read_text(encoding="utf-8"))
en = {}
for v in authors.values():
    en.setdefault(v["ko"], set()).add(v["en"])
members = {}
for f in glob.glob(str(D / "members" / "*.json")):
    m = json.loads(Path(f).read_text(encoding="utf-8"))
    members.setdefault(m["name"]["ko"], []).append(m)

errs = []
seen = {}
for a in alumni:
    n = a["name"]
    pr = a.get("projects") or []
    if not pr:
        errs.append(f"{n}: 과제 없음 (행이 펼쳐지지 않음)")
    if any("수료 시" in (p if isinstance(p, str) else p.get("en", "")) for p in pr):
        errs.append(f"{n}: 자리표시 과제가 남아 있음")
    if any(re.search(r"[가-힣]", p if isinstance(p, str) else p.get("en", "")) for p in pr):
        errs.append(f"{n}: 과제명은 영어로 (출판 논문이면 그 논문의 공식 영문 제목)")
    ck = [c.strip() for c in (a.get("cohort") or "").split(",") if c.strip()]
    pc = a.get("projectCohorts")
    if pc is not None and (len(pc) != len(pr) or any(c not in ck for c in pc)):
        errs.append(f"{n}: projectCohorts {pc} 가 과제 수·참여 기수({ck})와 맞지 않음")
    av = a.get("avatar")
    if not av:
        errs.append(f"{n}: avatar 없음")
    elif not (ROOT / "public" / "images" / "members" / f"{av}.webp").exists():
        errs.append(f"{n}: 사진 파일 없음 {av}.webp")
    elif av in seen:
        errs.append(f"{n}: {seen[av]}와 같은 사진 {av}")
    else:
        seen[av] = n
    if n in en and a.get("nameEn") not in en[n]:
        errs.append(f"{n}: 영문 이름 {a.get('nameEn')} ≠ authors.json {sorted(en[n])}")
    for m in members.get(n, []):
        if m["name"].get("en") != a.get("nameEn"):
            errs.append(f"{n}: 멤버 파일 {m.get('id')} 의 영문 이름 {m['name'].get('en')} ≠ alumni.json {a.get('nameEn')}")
    st = {m["status"] for m in members.get(n, [])}
    # 다시 참가한 사람: 지난 기수는 alumni.json 에 남고, 멤버 파일은 active 이면서 새 기수가 적혀 있다
    nums = {int(x) for m in members.get(n, []) for x in re.findall(r"(\d+)(?:st|nd|rd|th) Cohort", m.get("cohort") or "")}
    back = nums - {int(re.sub(r"\D", "", c)) for c in ck if re.search(r"\d", c)}
    if "removed" in st or ("active" in st and not back):
        errs.append(f"{n}: alumni.json 에 있는데 멤버 상태 {sorted(st)}")
names = {a["name"] for a in alumni}
for n, ms in members.items():
    if any(m["status"] == "alumni" for m in ms) and n not in names:
        errs.append(f"{n}: 멤버 상태 alumni 인데 alumni.json 에 없음")

for n, ms in members.items():
    for m in ms:
        av = Path(m.get("avatar") or "").stem
        if m["status"] != "active" or not av:
            continue  # 사진을 받지 못한 재학생은 비워 둔다
        if not (ROOT / "public" / "images" / "members" / f"{av}.webp").exists():
            errs.append(f"{n}: 사진 파일 없음 {av}.webp")
        elif seen.get(av, n) != n:
            errs.append(f"{n}: {seen[av]}와 같은 사진 {av}")
        seen[av] = n
active = {m["id"] + ".json" for ms in members.values() for m in ms if m["status"] == "active"}
src = (ROOT / "src/components/templates/members/current.tsx").read_text(encoding="utf-8")
listed = set(re.findall(r"'([a-z0-9]+-[a-z]+\.json)'", src))
for f in sorted(active - listed):
    errs.append(f"{f}: 재학 중인데 current.tsx 의 memberFiles 목록에 없음 (화면에 안 나옴)")
for f in sorted(listed - active):
    errs.append(f"{f}: memberFiles 목록에 있는데 재학 상태가 아님")

print("\n".join(errs) if errs else f"[check_members] 학부 동문 {len(alumni)}명 · 재학 {len(active)}명 이상 없음")
sys.exit(1 if errs else 0)
