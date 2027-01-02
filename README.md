# FINDS Lab Website

Financial Data Intelligence & Solutions Laboratory 공식 웹사이트입니다.

## 설치 및 실행 방법

### 요구사항

- **Node.js** 20 이상
- **pnpm** 패키지 매니저

### 설치

1. Node.js 버전 확인 및 pnpm 설치

```bash
node -v  # v20 이상 확인
npm i -g pnpm
```

2. 의존성 설치

```bash
pnpm install
```

### 실행

개발 환경에서 실행:

```bash
pnpm run dev
```

브라우저에서 `http://localhost:5173` 접속

프로덕션 빌드:

```bash
pnpm run build
```

빌드 결과물 미리보기:

```bash
pnpm run preview
```

## 기술 스택

| 분류 | 기술 |
|------|------|
| 프레임워크 | React 19 + TypeScript |
| 빌드 도구 | Vite 7 |
| 스타일링 | Tailwind CSS v4 (`src/assets/css/theme.css`) |
| 라우팅 | React Router |
| 호스팅 | GitHub Pages |
| CI/CD | GitHub Actions |

## 폴더 구조

```
├── public/
│   ├── data/                    # 데이터 파일 (JSON, Markdown)
│   │   ├── pubs.json           # 논문 목록
│   │   ├── journalmetrics.json # 학술지 지표 (JCR·CiteScore)
│   │   ├── indexing.json       # 학술지 추가 색인 (필터용, 개수와 별개)
│   │   ├── projects.json       # 프로젝트 목록
│   │   ├── honors.json         # 수상 내역
│   │   ├── lectures.json       # 강의 목록
│   │   ├── alumni.json         # 졸업생/수료생 목록
│   │   ├── mentees.json        # 멘티 목록
│   │   ├── academicactivities.json  # 학술 활동
│   │   ├── authors.json        # 저자 정보
│   │   ├── members/            # 현재 멤버 개별 JSON
│   │   ├── news/               # 뉴스 (Markdown)
│   │   ├── notice/             # 공지사항 (Markdown)
│   │   ├── gallery/            # 갤러리
│   │   └── playlist/           # 플레이리스트
│   ├── top100/                  # Top 100 모드 (음악 창에서 14)
│   └── images/                  # 이미지 파일
├── src/
│   ├── components/             # React 컴포넌트
│   │   ├── templates/          # 페이지별 템플릿
│   │   ├── organisms/          # 레이아웃 컴포넌트
│   │   ├── atoms/              # 작은 공통 컴포넌트 (EmptyNote 등)
│   │   └── common/             # 공통 모달 등
│   ├── pages/                  # 페이지 라우팅 (라우트 정의: pages/app/index.tsx)
│   ├── data/                   # 코드 내 고정 데이터 (director-common.ts: 인용 지표 기본값 등)
│   ├── store/                  # 상태 관리 (Zustand)
│   ├── hooks/ · utils/
│   ├── types/                  # TypeScript 타입 정의
│   └── assets/                 # 정적 자산 (css/theme.css: 디자인 원칙 구현)
├── scripts/
│   ├── design_audit.mjs        # 디자인 원칙 자동 점검 (pnpm run audit:design)
│   └── *.py                    # 인용문·통계 생성 스크립트
├── .github/
│   └── workflows/
│       ├── deploy.yml          # 자동 배포
│       └── cleanup-runs.yml    # 워크플로우 기록 정리
└── package.json
```

## 데이터 관리

모든 콘텐츠는 `public/data/` 폴더의 JSON 또는 Markdown 파일로 관리됩니다.

화면에서는 `src/utils/loadData.ts`의 `loadData('파일이름.json')`으로 읽습니다(`fetch`를 직접 쓰지 않습니다).
- 한 번 받은 파일은 모든 페이지가 함께 씁니다. 페이지를 오갈 때 다시 받지 않고, 메뉴에 손을 대는 순간 그 페이지의 데이터를 미리 받습니다(`src/utils/preloadPage.ts`의 표에 페이지별 파일을 적습니다).
- 받은 값은 여러 화면이 같이 쓰므로 고치지 않습니다. 정렬하거나 덧붙일 때는 복사해서 씁니다(`[...data].sort()`, `{ ...item }`). `pnpm dev`에서는 값을 얼려 두어, 고치면 바로 오류가 납니다.
- 받지 못하면(오프라인, 서버 오류) 화면 위쪽에 "데이터를 불러오지 못했습니다." 알림과 [새로고침] 단추가 뜹니다(`src/components/common/DataLoadNotice.tsx`). 알림이 없으면 빈 목록이 "등록된 논문이 없습니다"로 보여 내용이 없는 것으로 오해합니다. 파일이 없다는 답(404)은 알리지 않고, 없어도 지장이 없는 파일은 `loadData(파일, { quiet: true })`로 읽습니다(재생목록).
- 글 목록(News·Notice·Gallery)은 `src/utils/loadList.ts`의 `loadList('news')`로 읽습니다. 빌드할 때 `index.json`에 글마다의 머리말(제목·날짜·분류)을 `items`로 넣어 두어(`vite.config.ts`의 `listItems`), 목록을 파일 하나로 그립니다(News는 요청 23번 → 1번). **고치는 방법은 그대로**입니다: 글 파일을 넣고 `index.json`의 `files`에 이름을 적습니다. `items`는 빌드가 만들며 `public/data`의 원본에는 적지 않습니다.
- 논문은 `loadPubs()`로 읽습니다. 빌드할 때 `pubs.json`에서 목록용 `pubs.lite.json`(인용문 제외, 약 40% 크기)과 인용문 `pubs.cite.<해시>.json`을 만들고(`vite.config.ts`), 인용문은 Cite를 누를 때만 받습니다. **고치는 파일은 지금처럼 `pubs.json` 하나**이고, 두 파일은 빌드가 알아서 만듭니다.

### 주요 데이터 파일

#### `pubs.json` - 논문 목록

```json
{
  "type": "conference",            // journal, conference, book, report
  "indexing_group": "Domestic Conference", // SCIE, SSCI, A&HCI, ESCI, Scopus, KCI, International Conference ...
  "indexing_extra": ["A&HCI"],            // (선택) 복수 등재 학술지의 추가 색인. 배지·필터에는 함께 나오고, 편수는 indexing_group 으로 한 번만 센다.
  "presentation_type": "oral",     // 학회 발표만: oral, poster
  "published_date": "2026-11-21",
  "year": 2026,
  "title": "Title in Title Case",
  "title_ko": "국문 제목",
  "authors": [1, 2],               // authors.json의 ID
  "author_marks": ["1", "*"],     // 1·2·3 = 제1~3저자, * = 교신, "1,*" 가능, P·L·R·A = 프로젝트 역할
  "venue": "English venue",
  "venue_ko": "국문 학회·학술지명",
  "language": "Korean",            // 저서는 번호 아래 언어 배지로 표시
  "doi": "10.xxxx/xxxxx",
  "proceedings": "2024 IEEE International Conference on ...", // (학회 발표, 선택) 프로시딩에 실렸으면 공식 프로시딩 제목. 있으면 인용문이 "In 프로시딩 (pp. 쪽). 출판사. DOI" 형식이 된다
  "publisher": "IEEE", "editors": ["Pui Mun Lee"],              // (선택) 프로시딩 출판사·편집자 (Crossref 값 그대로)
  "series": "CEUR Workshop Proceedings", "series_volume": "3827", // (선택) 프로시딩이 속한 총서와 권
  "url": "https://ceur-ws.org/Vol-3827/paper3.pdf",             // (선택) 프로시딩 원문 주소. 있으면 인용문 링크로 DOI 보다 우선 (DOI 가 arXiv 사전 공개본일 때)
  // 프로시딩에도 실린 학회 발표: 기본은 발표(날짜 = 발표일, 학회명, 기본 인용문 citations = 발표형).
  // conf_citations.py 가 프로시딩 인용문을 citations_proceedings 에 따로 만들고, Cite 창에서 Presentation(기본)/Proceedings 로 고른다.
  // 카드에는 DOI 아래 "PROC." 줄(총서·권, 없으면 프로시딩 제목)이 나오고, 검색은 학회명·프로시딩 제목·총서·출판사 어느 것으로도 된다.
  "awards": 1, "award_details": { "prize_ko": "우수논문상", "...": "..." },  // 상이 둘 이상이면 award_details 를 배열로(수상 순서대로), awards = 배열 길이
  "citations": { }                 // 비워 두면 scripts/*_citations.py --write 가 생성
}
```

**날짜와 연도** — 두 값을 구분합니다.

| 필드 | 뜻 | 쓰이는 곳 |
|------|------|------|
| `published_date` | 처음 공식 공개된 날 | 목록 정렬, J/C 번호, 그 시점의 JCR·CiteScore 판 |
| `year` | 인용 연도 = 논문이 실린 권·호의 연도 | 인용문, 연도별 묶음·통계 |

- 해외 학술지(권·호 배정): 공개일 = 온라인 게재일, 연도 = 권의 연도. 예) IJME 25권(2027년 3월호)은 2026-10-21 공개라도 `year: 2027`.
- 권·호 없는 온라인 선공개: 공개일 = 온라인 게재일, 연도 = 그 해. 권·호가 배정되면 위 규칙으로 갱신합니다.
- 게재 확정·미공개: 공개일 = 게재 확정일(정렬용), 연도 = 게재 예정 호의 연도. 권·호를 아직 모르면 비워 두고 연도도 게재 확정일에 맞춘다(2026-12-30 현재: Financial Innovation, Humanities and Social Sciences Communications, Mathematics 「What Does the Coprime Frequency of Security Prices Measure?」).
- 국내 학술지: 공개일 = 해당 호 발행일, 연도 = 해당 호의 연도.
- 학회 발표: 공개일 = 발표일, 연도 = 발표 연도. 저서: 공개일 = 초판 발행일.
- `check_data.py`는 `year`가 공개 연도와 다르면 오류로 보되, 권이 배정된 학술지에서 1–3년 늦은 경우(권의 연도)만 허용합니다.

학회 인용문은 `python3 scripts/conf_citations.py --write`, 학술지 인용문은 `python3 scripts/journal_citations.py --write`로 만듭니다. `--check`로 바뀔 항목만 미리 볼 수 있습니다.

#### `indexing.json` - 학술지 추가 색인 (필터용)

**개수와 필터를 나눕니다.**
- **학회 발표 + Scopus 프로시딩**: Scopus 등재 프로시딩에 실린 국제학회 발표(`type: conference`, `indexing_group: Scopus`)는 Publications 페이지에서 Scopus 필터와 International Conference 필터 양쪽에 나옵니다. 연구 실적 칸(Director 페이지 Research Overview·포트폴리오 Publications)에서는 **국제학회(Int'l Conf) 칸에 한 번만** 세고, Scopus 칸은 학술지만 셉니다. 칸은 `src/data/director-common.ts`의 `pubOverview`가 세고 `src/components/common/PubOverviewGrid.tsx`가 그립니다(Project Overview와 같은 모양: `JOURNALS` 7칸, `CONFERENCES, BOOKS & REPORTS` 4칸). 각 논문을 한 번만 세므로 **모든 칸의 합 = Total**. `scholar.json`(`sync_pubstats.py`)의 `scopus`는 학술지 + 프로시딩이고 `scopusJournals`·`scopusProceedings`를 따로 기록합니다.
- **개수**는 `pubs.json`의 `indexing_group` 하나, 곧 그 논문의 **가장 높은 등급**으로만 셉니다. 순서는 `SCIE = SSCI > A&HCI > ESCI > Scopus > Other International`(국내는 KCI)입니다. 예: SSCI·A&HCI인 HSSC는 SSCI로, SCIE이면서 Scopus에도 있는 학술지는 SCIE로 셉니다.
- **필터**(논문 목록의 Indexing)는 그 논문이 실린 **모든 색인**으로 고릅니다. `indexing_group` + `indexing_extra` + 이 파일의 `scopus`·`kci` 목록입니다. 그래서 Scopus 필터에는 Scopus 대표 학술지뿐 아니라 Scopus에도 있는 SCIE·SSCI·ESCI 학술지와 Scopus 등재 학회 발표(INMIC, BigComp 등)가 함께 나옵니다.
- 카드에는 대표 색인과 `indexing_extra`만 배지로 보이고, Scopus·KCI 추가 색인은 필터에만 씁니다(최고 등급 정보는 JIF·CiteScore 배지로 이미 보임).

```json
{
  "scopus": { "Finance Research Letters": { "from": 2004, "scopus_title": "...", "coverage": "2004-2024" } },
  "kci":    { "Korean Management Review": { "status": "KCI 우수등재" } }
}
```
- `from`: 그 색인에 들어간 해. 이 해 이후 권호의 논문만 해당합니다(없으면 전부).
- Scopus 여부는 Elsevier 공개 Scopus Source Title List(현재 2024-11판)와 **ISSN**으로 대조합니다. Crossref의 학술지 정보가 틀린 경우가 있어(예: 경영정보학연구에 APJIS의 ISSN이 붙어 있음) 이름이 아니라 ISSN으로 확인합니다.
- 새 SCIE·SSCI 학술지가 생기면 `check_data.py`가 "Scopus 등재 여부가 없음"으로 알려 줍니다. 대표 색인보다 높은 색인이 있으면 오류로 알립니다.

#### `journalmetrics.json` - 학술지 지표

논문 목록의 학술지 배지(Q · JIF · 상위 %)가 이 파일을 읽습니다. 논문마다 **공개일(published_date) 당시 이미 발표된 가장 최근 판**을 고릅니다. 예를 들어 2025-06-18 JCR 발표 전에 공개된 논문은 JIF 2023, 그 뒤면 JIF 2024를 씁니다.

```json
"jcr_releases": { "2025": "2026-06-17" },
"jcr": {
  "International Review of Financial Analysis": {
    "2025": { "jif": "10.2", "q": "Q1", "pct": 98.6, "rank": "4/243", "category": "Business, Finance" }
  }
}
```

- 학술지 이름은 `pubs.json`의 `venue`와 글자까지 같아야 합니다.
- SCIE·SSCI(·A&HCI)는 `jcr`, ESCI·Scopus는 `citescore`에 씁니다.
- 여러 분야에 속하면 백분위가 가장 높은 분야를 `category`에 넣습니다. 전체 분야는 `categories`에 `[분야, 순위, Q, 백분위]`로 높은 순서대로 적습니다(화면에는 대표 분야 하나만 보입니다).
- `jif`는 JCR 표기 그대로 문자열입니다(2021년판까지 소수 셋째 자리, 2022년판부터 첫째 자리).
- 매년 6월 새 판이 나오면 `jcr_releases`에 발표일을 더하고, 그 뒤 공개된 논문의 학술지 값을 넣습니다. 값이 빠진 논문은 `check_data.py`가 '확인 필요'로 알려 줍니다.

#### `projects.json` - 프로젝트 목록

```json
{
  "titleKo": "국문 과제명",
  "titleEn": "English Title",
  "period": "2026-09-01 – 2029-08-31",
  "type": "government",            // government, industry, institution, academic (아래 분류 기준)
  "fundingAgency": "National Research Foundation of Korea",
  "fundingAgencyKo": "한국연구재단",
  "programName": "사업명", "programNameEn": "Program Name",
  "roles": {
    "principalInvestigator": "최인수",
    "leadResearcher": [{"name": "최인수", "lab": true}],
    "visitingResearcher": "",
    "researchers": [{"name": "이름", "lab": true}]
  },
  "language": "ko"
}
```

- **부제 표기**: 과제명에 부제가 있으면 국문·영문 모두 `"제목\n— 부제"`로 적어 — 앞에서 줄을 바꿉니다(멤버 파일의 `research.project`도 같음). 논문 제목은 `"제목 — 부제"`로 한 줄에 쓰고 줄표는 —만 씁니다(`–`, `-` 쓰지 않음). `check_data.py`가 검사합니다.
- **`type` 분류 기준 (재원)**: 통계청 「연구개발활동조사」의 재원 구분을 따릅니다. `government` = 정부재원(중앙부처·지자체, 국공립대·국공립연구기관, 정부·지자체 출연기관 — 한국연구재단, 정부출연연구기관, KAIST 등), `industry` = 민간재원(기업체), `institution` = 공공재원(기타 비영리법인·공익법인, 사립대학 — 교내과제 포함), `academic` = 연구비를 받지 않고 참여한 공동연구(Research). 한국은행처럼 목록에 딱 맞지 않는 공적 기관은 `government`로 둡니다. `status`·금액 필드는 쓰지 않습니다(진행 여부는 `period`로 계산).

#### 숫자 칸 모션

- 통계 숫자(Total·색인별 칸·Citations·Project/Service/Teaching Overview·Projects·Publications·Alumni·Honors 등)는 `src/components/common/CountUp.tsx`로 그립니다. 칸이 화면에 들어오면 0.9초 동안 지금 값에서 목표 값까지 올라가고(ease-out), 데이터가 늦게 도착해 값이 바뀌어도 그 값까지 이어서 올라갑니다. 소수(1.71)는 자릿수를 유지하고, 숫자가 아닌 값은 그대로 보입니다. 새 숫자 칸을 만들 때도 `<CountUp value={...}/>`를 쓰세요.
- 접힌 칸(Overview 묶음, 프로젝트 연도, 학부연구생 기수)을 펼치면 내용이 살짝 떠오르며 나타납니다(`.soft-in`, `theme.css`).
- 기기에서 "동작 줄이기"를 켠 방문자에게는 둘 다 꺼지고 최종 값이 바로 보입니다.

#### `academicactivities.json` - 학술 활동 (심사·좌장·위원 등)

- 심사 학술지의 `type`은 **현재** 등재 상태를 적습니다(논문의 `indexing_group`은 게재 당시 기준이라 다를 수 있음). 등급이 여럿이면 SCIE = SSCI > A&HCI > ESCI > Scopus > Other International 중 가장 높은 것 하나.
- 확인 출처: Web of Science 등재는 Clarivate Master Journal List(mjl.clarivate.com), Scopus·그 밖의 색인은 각 학술지 홈페이지의 "Abstracted and indexed in"/"Indexing" 항목. 마지막 확인 2026-12-18.
- `url`은 학술지 홈페이지. Springer `Discover` 계열은 번호가 비슷해 잘못 연결되기 쉬우니 페이지 제목을 확인하세요.

#### `honors.json` - 수상 내역 (연도별 그룹)

```json
{
  "2026": [
    {
      "type": "award",              // award, honor
      "icon": "🏆",
      "title": "우수논문상",
      "title_en": "Best Paper Award",
      "event": "2026 학회명 학술대회",
      "organization": "학회명",
      "date": "Jul 10",
      "winners": [{"name": "최인수", "level": "phd"}]
    }
  ]
}
```

**수상자 `level`과 이름 배지 색** — 수상 **당시**의 관계로 정합니다 (지금 관계가 아님).

| level | 대상 | 배지 색 |
|---|---|---|
| (이름이 최인수) | 최인수 교수 | Gold |
| `doctoral` / `master` | 수상 당시 연구실 박사·석사과정 | Honey / Amber |
| `lab_intern` | 수상 당시 연구실 학부연구생(랩인턴) | Rose (분홍) |
| `mentee` | 수상 **연도에** 멘토링에 참여 중인 멘티 (`mentees.json`의 `participationYears`에 그 해가 있음) | Ruby 글씨 · Blush 배경 (분홍 계열, 교수님 Gold와 구분) |
| `former_mentee` | 예전에 멘티였지만 수상 연도에는 멘티가 아닌 경우 (참여 연도가 모두 수상 연도보다 앞섬) | 연한 분홍 (`mentee`보다 한 단계 약하게) |
| `phd` · `ms` · `bs` · `undergrad` 등 그 밖 | 지도·멘토링 관계가 없는 공동 수상자 | 회색 배경 · 검은 글씨 |

여러 팀이 함께 받은 상(예: 2026-12-21 공학교육혁신인상)은 학생을 가나다순으로 적고 최인수 교수를 맨 뒤에 둡니다.

예: 2026-05-15 한국데이터정보과학회 장려상 — 임소영·이태경 `lab_intern`(분홍), 안형민(2025 멘티)·김가연(2021–2022 멘티) `former_mentee`(연한 분홍), 임성훈 `undergrad`(검은 글씨).

#### `members/*.json` - 멤버 (재학·수료)

각 멤버별 개별 JSON 파일로 관리됩니다.

```json
{
  "id": "kbo1-undergrad",
  "name": {"ko": "강병오"},
  "degree": "undergrad",
  "status": "active",
  "period": {"start": "2025-12-22", "end": "2026-03-01"},
  "research": {
    "interests": ["Financial Data Science", "..."],
    "project": {"ko": "프로젝트명", "en": "Project Name"}
  },
  "education": [...]
}
```

- **학생 사진은 재학생(Current Members)만 보이고, 수료생(Alumni)은 파일만 두고 화면에서 숨깁니다. 이메일은 모두 숨깁니다.** `src/data/member-display.ts`의 `SHOW_CURRENT_PHOTOS`(기본 `true`)·`SHOW_ALUMNI_PHOTOS`·`SHOW_STUDENT_EMAIL`(기본 `false`) 한 곳에서 정합니다. 수료 처리로 `status`를 `alumni`로 바꾸면 사진도 자동으로 숨겨집니다. 사진이 없거나 숨긴 자리에는 사람 아이콘이 나옵니다. 단, `public/` 아래 JSON·이미지 파일은 주소를 알면 누구나 직접 열어 볼 수 있습니다.
- **학부연구생 수료 후 소속**(`alumni.json`의 `currentPosition`·`currentPositionEn`)도 데이터에만 두고, 화면에는 인턴 당시 소속(`education`)만 보입니다. 표시 여부는 같은 파일의 `SHOW_ALUMNI_POST_POSITION`(기본 `false`).
- **Former Undergraduate Researchers**는 기수별로 접힌 묶음(최근 기수 먼저)이고, 머리에 시기와 인원이 나옵니다. 두 기수에 참여한 사람은 각 기수 명단에 모두 들어가고 이름 옆에 참여한 기수 배지가 모두 붙습니다(지금 보는 기수는 채운 배지, 다른 기수는 테두리 배지). 펼친 과제 목록에서는 과제마다 앞에 기수 배지가 붙습니다. 한 기수만 참여했으면 그 기수, 여러 기수면 `alumni.json`의 `projectCohorts`(과제와 같은 순서, 예: `["3기", "1기"]`)로 정하고, 없으면 점(•)으로 표시합니다. `check_members.py`가 `projectCohorts`의 개수·기수를 검사합니다. 그래서 기수별 인원의 합은 전체 인원(고유 인원)보다 클 수 있습니다.
- 상세 페이지(`/members/detail/{id}`)는 다른 페이지와 같은 배너·경로 표시를 씁니다. 수료생(`status: "alumni"`)은 Alumni로, 재학생은 Current Members로 돌아갑니다. 보여 줄 연락처·링크가 없으면 그 칸은 나오지 않습니다.

### 인용 지표 (Google Scholar) 갱신

자동 갱신은 없습니다. 필요할 때 손으로 갱신하고, 사이트의 Research Overview 아래에 **"Google Scholar · as of YYYY-MM-DD"**으로 그 날짜가 표시됩니다.

1. Google Scholar 프로필에서 **Show more**로 논문을 모두 펼친 뒤 페이지 전체를 복사해 텍스트 파일로 저장합니다 (채팅에 붙여넣어 요청해도 됩니다).
2. 아래 명령을 실행합니다. `--date`는 기준일이며, 생략하면 오늘 날짜입니다.
```bash
python3 scripts/update_scholar.py 붙여넣은파일.txt --date 2026-10-22
```
3. 연도·인용수 줄이 없는 갓 등록된 논문(제목·저자·학술지 3줄만 있음)은 인용 0으로 셉니다. Citations·h-index·i10-index는 요약표 값을 그대로 쓰고, i5·g·e-index와 m-quotient는 논문별 인용수로 계산합니다. `scholar.json`과 `director-common.ts`(기본값, 기준일)가 함께 바뀝니다.

### 학부연구생 수료 처리와 무결성 검사

수료한 기수는 멤버 파일의 `status` 를 `alumni` 로 바꾸고, `alumni.json` 의 `undergradAlumni` 에 같은 사람을 넣는다.
- `avatar`: 멤버 파일 사진 이름(예: `KDW-2`)을 그대로 쓴다. 비워 두면 영문 이니셜로 사진을 찾아서 이니셜이 같은 다른 사람 사진이 뜬다.
- `nameEn`: `authors.json` 의 영문 표기와 같게 쓴다.
- `projects`: 비어 있으면 행이 펼쳐지지 않는다.
- 과제명은 모두 영어로 쓴다. 과제가 학술지 논문으로 출판(게재 확정 포함)되면 그 논문의 공식 영문 제목으로 바꾼다(KCI 논문도 `pubs.json`의 영문 `title`). 멤버 파일의 `research.project`도 같이 맞춘다.
- 멤버 파일(`members/<id>.json`)의 `name.en`은 `alumni.json`의 `nameEn`과 같게 둔다(없으면 상세 페이지 제목이 한글로 나온다. `check_members.py`가 검사). 과제 순서도 기수 순으로 맞춘다.
- 여러 기수에 참여했으면 `projectCohorts`에 과제별 기수를 과제와 같은 순서로 적는다(예: `["1기", "2기"]`).

새 기수를 받을 때(예: 2026-12-24 4기 17명):
- 멤버 파일을 `status: "active"`, `cohort: "4th Cohort (2026 Winter)"`, `period`(활동 기간)로 만들고, `src/components/templates/members/current.tsx`의 `memberFiles` 목록에 넣는다. 수료하면 목록에서 뺀다.
- 지난 기수에 참여했던 사람은 새 파일을 만들지 않는다. 기존 멤버 파일을 `active`로 되돌리고 `cohort` 뒤에 새 기수를 붙인다(예: `"3rd Cohort (2026 Summer), 4th Cohort (2026 Winter)"`). `period`는 이번 기수의 기간으로 쓴다. `alumni.json`의 지난 기수 기록(기간·과제)은 그대로 두므로 Alumni의 그 기수 명단에도 계속 나온다. 수료하면 `alumni.json`의 `cohort`·`cohortName`·`periods`·`projects`·`projectCohorts`에 새 기수를 더한다.
- 역할 표기(`role`)는 `Undergraduate Researcher`가 기본이다. 다른 학교 석사과정에 **입학한 뒤** 참여하는 사람만 `Researcher`로 적는다(입학 예정이면 학부생으로 둔다). 우리 연구실의 정식 석사과정생이 아니므로 `degree`는 `undergrad` 그대로 두고 M.S. Students 묶음에 넣지 않는다.
- 활동 중인 기수의 과제명은 `[수료 시 표기]`로 둔다(신규는 `research.project`, 다시 참가한 사람은 `research.projects`에 지난 과제 다음 줄). 수료할 때 영문 과제명으로 바꾼다.
- 사진은 이력서 사진을 `public/images/members/<이니셜>-<번호>.webp`로 저장하고 `avatar`에 적는다(번호는 멤버 id와 같게. 재학 중에는 Current Members에 보인다). 지원서의 나머지 개인정보(생년월일·연락처·주소·학번·성적)는 데이터에 넣지 않는다.

수정한 뒤에는 `python3 scripts/check_members.py` 를 돌린다.

### 데이터 전체 점검

데이터를 고친 뒤에는 `python3 scripts/check_data.py` 를 돌린다. 논문(필수 필드, 연도, 저자 id·표시, 수상 상세, DOI 중복, 같은 학술지·학회 이름과 색인 통일, 같은 호의 권·호, 같은 학회 발표 날짜), 저자, 학술 활동(중복, 날짜 형식, 색인 값), Honors(날짜 형식, 수상자 등급, 논문 수상과의 짝), 뉴스(index.json 과 파일, 머리말, 순서), 학술지 지표(논문마다 적용 판 값이 있는지, 필수 칸, Q 값), README 숫자를 한 번에 확인한다. 오류가 있으면 종료 코드 1, '확인 필요'는 사람이 판단할 항목이다. 위 항목과 멤버 상태 불일치를 모두 잡는다.

### News / Notice 작성

`public/data/news/` 또는 `public/data/notice/` 폴더에 Markdown 파일 추가:

1. 파일명 형식: `YYYY-MM-DD-N.md` (예: `2025-09-01-1.md`)

2. 파일 내용:
```markdown
---
title: "제목"
date: 2025-09-01
author: "FINDS Lab"
excerpt: "목록에 보이는 한두 문장 요약"
tag: "Awards"        # 뉴스: Honors · Awards · Events · General / 공지: Announcements · Recruitment · General
attachments:          # 공지 첨부파일 (선택, 파일은 같은 폴더에)
  - name: "이력서 양식"
    file: "이력서양식.docx"
---

본문 내용 (Markdown 문법 지원: 굵게, 목록·중첩 목록, 인용, `코드`, 링크)
```

   수상 뉴스 제목은 "연도 + 행사명 + 상 이름 + 수상" 형식으로 쓰고 앞에 "최인수 교수,"를 붙이지 않습니다(예: `2026 한국경영학회 융합학술대회 최우수논문상 수상`). 수상자는 요약(excerpt)과 본문 첫 문장에 적습니다. 날짜는 `honors.json`의 수상일과 같게 합니다.

3. `index.json`에 파일명 추가:
```json
{
  "files": [
    "2025-09-01-1.md",
    "2025-06-14-1.md"
  ]
}
```

   공지를 지우지 않고 숨기려면 `notice/index.json`에서 파일명을 `files`에서 `hidden`으로 옮깁니다(홈과 Notice 페이지 모두에서 사라집니다). 4기 모집 공지(`2026-10-14-1.md`)와 지원 양식 2개를 이렇게 보관하고 있습니다. 다음 기수를 모집할 때는 이 파일을 새 날짜 이름으로 복사해 기수·날짜를 고친 뒤 `files`에 넣습니다. 숨긴 파일도 `public/` 아래에 있으므로 주소를 정확히 알면 열립니다.

## 배포

### 자동 배포 (권장)

`main` 브랜치에 push하면 GitHub Actions가 자동으로 빌드 및 배포합니다.

```bash
git add .
git commit -m "Update content"
git push origin main
```

배포 상태는 GitHub repository → **Actions** 탭에서 확인할 수 있습니다.

### 수동 배포

1. 빌드
```bash
pnpm run build
```

2. `dist/` 폴더의 내용을 웹서버에 업로드

## 주요 페이지

| 경로 | 설명 |
|------|------|
| `/` | 홈 |
| `/about/introduction` | 연구실 소개 |
| `/about/research` | 연구 분야 |
| `/about/honors` | 수상 내역 (연구실 출범 2025-06-14 이후) |
| `/about/location` | 오시는 길 |
| `/members/director` | 지도교수 (Profile) |
| `/members/director/academic` | 지도교수 (Academics: 논문·프로젝트·학술활동·강의) |
| `/members/director/activities` | 지도교수 (Activities: 수상·대외활동) |
| `/members/director/portfolio/*` | 지도교수 포트폴리오 (profile · academic · activities) |
| `/members/current` | 현재 구성원 |
| `/members/alumni` | 졸업생·수료생 |
| `/members/detail/:id` | 구성원 상세 (`public/data/members/<id>.json`) |
| `/publications` | 논문 목록 |
| `/projects` | 프로젝트 (연구실 출범 이후) |
| `/archives/news` | 뉴스 |
| `/archives/notice` | 공지사항 |
| `/archives/gallery` | 갤러리 |
| `/archives/playlist` | 플레이리스트 (PC 전용) |

등록되지 않은 주소는 홈으로 이동합니다. 강의 정보는 지도교수 페이지의 Teaching에서 보여 줍니다.

## 디자인 원칙

사이트 전체 스타일 규칙은 `src/assets/css/theme.css` 한 곳에 모여 있습니다. 새 페이지나 컴포넌트를 만들 때 아래 원칙을 따르면 자동으로 같은 톤이 적용됩니다.

### 1. 색상: 공식 팔레트 14색만 사용

갤러리의 "FINDS Lab Color Palette"가 기준입니다. 이 14색과 무채색(흰색·회색·검정) 외의 색은 쓰지 않습니다.

| 계열 | 색 (밝은 → 진한) |
|------|------|
| 금색 | Sunlight `#FFEB99` · Vanilla `#FFF3CC` · Buttercream `#FFF9E6` · Cream `#E8D688` · Honey `#D6C360` · **FINDS Gold `#D6B14D`** · Amber `#B8962D` · Oak `#9A7D1F` |
| 빨강 | Blush `#FFE4E9` · Blossom `#FFBAC4` · Rose `#E8889C` · Ruby `#C41E3A` · **FINDS Red `#AC0E0E`** |
| 단독 | Coral `#D6A076` |

- **그라데이션은 같은 계열 안에서만.** 금색 면은 Gold→Amber, Conference 면은 Ruby→Red처럼 이어지고, 금색과 빨강은 절대 섞지 않습니다. Coral은 그라데이션 없이 단색으로만 씁니다.
- **흰 배경 위 글자색:** 금색 계열(Gold·Honey·Cream·Amber·Coral)은 **Oak**, 분홍 계열(Rose·Blossom)은 **Ruby**, 빨강은 **FINDS Red**로 표시됩니다. 연한 색을 글자색으로 지정해도 CSS가 자동으로 바꿔 줍니다.
- **색 면 위 글자색:** 밝은 면(Gold·Honey·Cream·Coral·Rose·Blossom)에는 진회색 `#1F2937`, 어두운 면(Red·Ruby·Oak)에는 흰색을 씁니다.
- **예외:** 로고 워드마크와 사진·어두운 배경 위 글자는 `ink-keep` 클래스로 원래 색을 유지합니다.
- **한계:** 팔레트에서 가장 진한 금색인 Oak의 흰 배경 대비는 3.9:1입니다. 큰 글씨 기준(3:1)은 넘지만 작은 글씨 권장치(4.5:1)에는 조금 못 미칩니다.

### 2. 글자 크기: 정해진 단계만 사용

임의 크기(`text-[14px]`, `text-[22px]` 등)는 쓰지 않습니다. 아래 단계 중 하나를 고릅니다.

| 단계 | 크기 | Tailwind | 역할 |
|------|------|------|------|
| caption | 10px | `text-[10px]` | **모바일 전용** 배지·칩 (기수, Cite, Domestic 등) |
| xs | 11px | `text-xs`, `text-[11px]` | 메타 정보 (날짜, DOI, 라벨), 태블릿·PC 배지 |
| sm | 13px | `text-sm` | 보조 본문 (영문 제목, 저자, 학회명, 설명) |
| base | 15px | `text-base` | 본문 기본값, 모바일 주 제목 |
| md | 17px | `text-md` | PC 주 제목 (논문·프로젝트 국문 제목) |
| lg / xl | 19 / 21px | `text-lg`, `text-xl` | 소제목, 섹션 제목 |
| 2xl–4xl | 25 / 29 / 33px | `text-2xl` ~ `text-4xl` | 통계 숫자, 큰 섹션 제목 |
| display | 40 / 48 / 60px | `text-[40px]`, `text-5xl`, `text-6xl` | 배너·히어로 제목 |

**최소 크기**
- 모바일에서는 10px 미만, 태블릿·PC에서는 11px 미만을 쓰지 않습니다.
- 유일한 예외는 지름 10px 원 안에 들어가는 이니셜 아이콘("IC")입니다.

**읽는 글과 메타 정보의 구분**
- 사용자가 실제로 읽는 글(제목, 영문 제목, 저자, 설명)은 모바일에서도 13px 이상, 제목은 15px 이상으로 씁니다.
- 11px은 날짜·DOI·라벨 같은 메타 정보에, 10px은 배지에만 씁니다.

**반응형 조합**
- 기본 패턴은 `text-base md:text-md`(제목), `text-sm`(보조 본문), `text-[10px] md:text-[11px]`(배지)입니다.
- 모바일 크기를 PC보다 두 단계 이상 작게 두지 않습니다.

**본문 기본값과 한국어 줄바꿈**
- `body`의 기본 크기는 15px입니다. 크기를 지정하지 않은 글자도 단계 안에 들어갑니다.
- 한국어는 어절 단위로 줄을 바꿉니다(`word-break: keep-all`). 단어 중간에서 끊기지 않습니다.

**줄 간격 (단계별 기본값, `theme.css`의 `--text-*--line-height`)**
- 11px 1.5배, 13px 1.6배, 15px 1.65배, 17px 1.6배, 19px 1.5배, 21px 1.45배, 25px 이상 1.35배에서 1.25배까지 줄어듭니다.
- 받침이 있는 한국어 본문은 1.6배 안팎에서 가장 편하게 읽힙니다. 13px 이하 여러 줄 글에 `leading-tight`·`leading-snug`를 쓰지 않습니다.

**한 줄 길이**
- 영문은 한 줄 90자, 국문은 45자 안팎을 넘기지 않습니다. 넓은 PC 화면에서도 다음 줄 첫머리를 쉽게 찾게 하기 위해서입니다.
- 논문·프로젝트 목록의 영문 제목과 설명에는 `max-w-[80ch]`를, 국문 제목에는 `max-w-[72ch]`를 겁니다.

**기사(뉴스·공지·갤러리) 본문**
- 본문과 목록은 15px, 소제목(h3)은 17px, 제목(h2)은 19px, 인용·코드는 13px입니다.

### 3. 반응형 기준 폭과 레이아웃 규칙

| 구간 | 폭 | 점검 폭 |
|------|------|------|
| 모바일 | < 768px | 360 · 390 · 430 |
| 태블릿 | 768–1023px | 768 · 820 |
| PC | ≥ 1024px | 1024 · 1280 · 1440 |

- **연도 바:** 배지는 어느 폭에서도 한 줄입니다. 모바일에서는 연도·화살표가 첫 줄, 배지가 둘째 줄로 내려갑니다.
- **통계 카드:** 카드가 많은 행(9개)은 1280px 이상에서만 한 줄로 놓고, 그보다 좁으면 5열·3열로 나눕니다.
- **넓은 표:** 졸업생 표처럼 최소 폭이 있는 표는 1024px 이상에서만 표로 보여 주고, 그보다 좁으면 카드 목록으로 바꿉니다.
- **배지와 짧은 라벨:** `whitespace-nowrap`을 걸어 두 줄로 꺾이지 않게 합니다.
- **상단 메뉴:** 메뉴 7개와 Contact Us 버튼이 한 줄에 들어가는 1024px 이상에서만 펼치고, 그보다 좁으면(태블릿 포함) 햄버거 메뉴를 씁니다.
- **나란한 칸(flex):** 글이 길어질 수 있는 칸에는 `min-w-0`을 넣어 옆 칸을 밀어내거나 화면 밖으로 나가지 않게 합니다. 비율로 나눈 두 칸(60%/40%)에 간격을 더하면 100%를 넘기 때문에, 한쪽은 `flex-1`로 남은 폭을 쓰게 합니다.
- **누르는 영역:** 모바일·태블릿에서 버튼과 아이콘 링크는 최소 28×28px입니다. 작은 아이콘(홈, 복사, 슬라이드 점)은 겉모양은 그대로 두고 여백으로 누르는 영역만 넓힙니다.
- **점검 폭:** 위 표의 폭에 320 · 600 · 1100 · 1920px까지 더해, 화면 밖으로 나가는 요소·겹치는 글자·잘린 글자·찌그러진 이미지·작은 누름 영역을 확인합니다.

### 4. 회색 글자 단계

| 용도 | 클래스 | 흰 배경 대비 |
|------|------|------|
| 제목·강조 | `text-gray-900` / `text-gray-800` | 17:1 / 15:1 |
| 본문 | `text-gray-700` / `text-gray-600` | 10:1 / 7.6:1 |
| 메타 정보(날짜·라벨·보조 설명) | `text-gray-500` | 4.8:1 (최소) |
| 장식(구분점 `·`, 구분선 `—`)·어두운 배경 위 글자 | `text-gray-300` / `text-gray-400` | 글자 정보에는 사용 금지 |

### 5. 공통 컴포넌트 규칙

새 화면을 만들 때 아래 컴포넌트와 클래스를 재사용합니다. 직접 비슷한 것을 새로 만들지 않습니다.

| 요소 | 사용법 | 규칙 |
|------|------|------|
| 연도·섹션 접이식 바 | 버튼에 `fbar fbar-current`(올해) / `fbar fbar-past`(지난 연도) / `fbar fbar-section`(카드 제목) | 개수 배지는 `bg-white shadow-sm` 알약 하나에 넣고, 색 점이 구분자 역할을 합니다. |
| 통계 카드 | `group relative bg-white border rounded-2xl` 안에 큰 숫자(`text-2xl` 이상) | 숫자 색과 같은 계열의 빛이 자동으로 깔립니다. Total 카드는 `bg-[#FFF9E6]`입니다. |
| 빈 상태 | `src/components/atoms/empty-note` 의 `<EmptyNote ko en tone action />` | 사과문 대신 다음 상태를 알려 주는 문장을 씁니다(예: "첫 졸업생을 준비하고 있습니다"). 비어 있는 그룹이 여러 개면 카드 하나로 묶습니다. |
| 날짜 배지 | 날짜·기간은 모두 `date-badge` 클래스 하나로 표시합니다 (PC는 `hidden md:inline-flex date-badge`, 모바일은 `md:hidden inline-flex self-start date-badge`). | 높이·글자·테두리가 사이트 전체에서 같습니다. 월 단위 날짜는 모두 같은 폭(최소 76px)이고, 기간만 내용만큼 넓어집니다. 개별 `min-w-[…]`를 주지 않습니다. |
| 배지·칩 | `rounded-full` + `whitespace-nowrap` | 두 줄로 꺾이지 않게 합니다. 모바일은 짧은 표기(Conf., Gov.)를 씁니다. |
| 사진·어두운 배경 위 글자 | 감싸는 요소에 `ink-keep` | 팔레트 원색(밝은 금색 등)을 그대로 유지합니다. |
| 줄바꿈되는 제목·배지 | 카드 제목 `leading-snug`, 작은 배지 글자(`text-[10px]`·`text-[11px]`) `inline-block align-middle leading-tight` | 작은 글자는 부모 줄 높이를 물려받아 두 줄이 되면 간격이 크게 벌어집니다. 한 줄일 때 높이는 그대로이고, 두 줄일 때만 촘촘해집니다. 본문 문단은 테마 줄 간격(1.6–1.65), 긴 소개 글은 `leading-[1.85]`를 씁니다. |
| 목록 필터 | `src/components/common/FilterPopover` 의 `<FilterPopover applied onApply countFor>` (공용 함수는 `filterUtils.ts`) | 팝업에서 고른 값은 **Apply**를 눌러야 목록에 반영됩니다. 버튼에 적용 시 결과 수가 미리 나오고, 0건이면 누를 수 없습니다. X·Esc·Cancel·바깥 클릭은 고른 값을 버립니다. 필터 버튼에는 적용 중인 개수가 숫자로 붙습니다. 검색창 옆 지우기 버튼은 `<SearchClear>`입니다. |
| 일러스트 입체 효과 | `src/components/common/HoloImage` 의 `<HoloImage src avifSrc depthSrc alt className eager?>` (깊이 지도는 `python3 scripts/make_depth.py 그림.webp`로 만든 `*_depth.webp`, 첫 화면 그림은 `eager`) | 홈 첫 화면 슬라이드 세 그림(`hero/1~3`)과 Research Areas·Introduction의 세 일러스트에 씁니다. 마우스·손가락을 따라 최대 14° 기울고, 깊이 지도에 따라 앞부분이 더 움직이며, 기본색 `rgb(214,177,77)`·`rgb(172,14,14)`를 섞은 홀로 광택이 흐릅니다(어두운 부분은 덜 밝혀 윤곽을 살립니다). 처음 화면에 들어올 때 WebGL을 켜고(모바일에서 숨긴 홈 슬라이드는 켜지 않음), 원본을 캔버스 크기로 미리 줄여 올려 선명도를 유지합니다. 화면에 보일 때만 그리고, 움직임 줄이기 설정에서는 자동 흔들림이 꺼집니다. WebGL이 안 되면 원래 이미지가 그대로 보입니다. 그림을 바꾸면 같은 스크립트로 깊이 지도도 다시 만듭니다. |
| 학술지 지표 배지 | `src/components/templates/publications/JournalMetricBadge` (데이터는 `journalmetrics.json`) | 학술지 이름 아래 배지 하나만 둡니다(옆에 글씨 없음). SCIE·SSCI는 `Q칸 · JIF · Top %`, ESCI·Scopus는 `CiteScore`. 라벨(JIF·Top)은 회색 보통 굵기, 값은 Oak 굵게, 상위 %는 항상 소수 첫째 자리(42.0%)까지. JIF도 소수 첫째 자리로 보입니다: JCR 2022판(2023년 발표)부터 Clarivate가 첫째 자리로 표기하므로, 그 전 판의 셋째 자리 값(예: 2.494)은 화면에서만 반올림(2.5)하고 `journalmetrics.json`에는 원래 값을 둡니다. Q칸은 팔레트 금색 단계: Q1 FINDS Gold `#D6B14D` · Q2 Cream `#E8D688`(둘 다 진회색 글씨) · Q3 Vanilla `#FFF3CC` · Q4 Buttercream `#FFF9E6`(둘 다 Oak 글씨). 마우스를 올리거나(데스크톱) 탭하면(모바일·태블릿) 위쪽 말풍선에 `JCR 연도`·`JIF 값`, 대표 분야 하나와 `순위 / 전체`·Q칸·Top %가 나옵니다. 바깥을 누르거나 Esc로 닫힙니다(카드가 overflow-hidden이라 위로 띄움). |
| 목록 제목 폭 | 논문·프로젝트 제목과 영문 부제에 `title-measure` | 국문 제목과 영문 부제를 같은 폭에서 줄바꿈해 오른쪽 끝을 맞춥니다. 780px, 화면 1600px 이상 960px, 2200px 이상 1120px(그 이상은 가독성 때문에 넓히지 않음). |
| 목록 카드의 배지 줄 | Publications·Projects·Director(Academics)의 카드 | PC는 왼쪽에 세로 배지(종류 색 칸 + 번호/아이콘, 그 아래 색인·상태 칩), 모바일은 같은 배지를 가로로 눕혀 제목 위 한 줄에 둡니다(`inline-flex items-stretch rounded-lg overflow-hidden shadow-sm border border-gray-100`). 카드 폭을 가득 채우는 색 띠는 쓰지 않습니다(목록이 무겁고, 좁은 화면에서 글자가 Cite 단추와 겹쳤음). 모바일 Cite 단추는 날짜 배지와 같은 줄 오른쪽에 둡니다. 논문 카드의 색은 `TYPE_BADGE`, 칩은 `pubChips()` 한 곳에서 정해 PC와 모바일이 함께 씁니다. PC 배지 폭은 Publications·Projects 모두 84px(`w-84`)로, 세 자리·네 자리 번호(J100, C1000)에도 양옆이 남습니다. 모바일 번호 칸은 글자 수에 맞춰 늘어나고 양옆 10px입니다. |
| 글 목록 카드 (News·Notice) | `archives/news.tsx`, `archives/notice.tsx` | 카드 높이는 내용(날짜 줄 + 제목)에 맡기고 `min-height`를 주지 않습니다(제목이 한 줄이면 아래만 비어 보였음). 로딩 뼈대도 같은 높이로 그려, 내용이 뜰 때 아래가 밀리지 않습니다. |
| 검색칸 | 테두리는 `<label>`, 입력칸에 `{...searchInputProps}` (`FilterPopover.tsx`) | 여백이나 돋보기를 눌러도 입력이 시작됩니다. 휴대폰에서는 자판의 검색 키를 누르면 자판이 내려갑니다. |
| 작은 단추의 누르는 자리 | `relative after:absolute after:-inset-8 after:content-['']` (세로만 넓힐 때 `after:-inset-y-6 after:inset-x-0`) | 보이는 크기는 그대로 두고 손가락이 닿는 자리만 넓힙니다(Cite, 학술지 지표 배지, DOI). |
| 프로젝트 역할 배지 | Projects·Director(Academics, 포트폴리오) 공통 | 흰 글씨 + 회색 단계: Principal Investigator `gray-900` · Lead Researcher `gray-700` · Visiting Researcher `gray-600` · Researcher `gray-500`. 가장 옅은 단계도 흰 글씨 대비 4.8:1 이상을 지킵니다. |
| KOR/ENG 전환 카드 | Introduction의 목표 카드 | 두 언어 문단을 같은 칸에 겹쳐 두고(`grid` + `[grid-area:1/1]`), 안 보이는 쪽은 `invisible`·`aria-hidden`. 카드 높이가 늘 긴 쪽에 맞아 전환해도 흔들리지 않고, 고정 높이처럼 어떤 폭에서 글이 잘리지도 않습니다. |

**마우스 오버 원칙: 자기 색에서 한 단계만 진하게**
- 마우스를 올리면 그 요소의 평소 색 계열 안에서 한 단계만 진해집니다. 다른 색 계열로 바뀌지 않습니다.
  - 흰 바탕은 `gray-50`, `gray-50` 바탕은 `gray-100`이 됩니다. 회색 테두리는 `gray-300`, 회색 글자는 `gray-800`이나 `gray-900`이 됩니다.
  - 금색 면은 Gold→Amber, 빨강 면은 Ruby→Red처럼 같은 계열의 더 진한 색이 됩니다.
- 회색·흰 요소가 마우스를 올렸을 때 금색이나 빨강으로 물드는 일은 없게 합니다. 예를 들어 지난 연도 바는 회색 그대로 한 단계 진해지고, 금색 세로선은 올해 바에만 있습니다.
- **예외:** 통계 카드는 평소에도 숫자 색의 빛을 띠고 있어서, 마우스를 올리면 그 빛과 테두리가 같은 색으로 진해집니다. 필터 버튼도 선택 시 쓰는 자기 색이 테두리에 살짝 비칩니다.
- **화면 확인 시 주의:** 모니터의 야간 모드나 블루라이트 필터가 켜져 있으면 흰색과 연회색이 노랗게 보입니다. 색을 확인할 때는 필터를 끄고 봅니다.

### 6. 아이콘 (파비콘)

로고(`public/images/brand/logo-finds.png`)로 만든 정사각형 아이콘 세트를 `public/`에 두고, `index.html`과 `public/site.webmanifest`로 연결합니다.

| 파일 | 크기 | 쓰이는 곳 |
|------|------|------|
| `favicon.ico` | 16 · 32 · 48 | 브라우저 탭 |
| `favicon-32x32.png`, `favicon-48x48.png` | 32, 48 | 브라우저 탭(고해상도) |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | 192, 512 | 안드로이드 크롬 최근 탭·홈 화면 |
| `apple-touch-icon.png` | 180 | 아이폰 홈 화면 |

- 모든 아이콘은 흰 바탕 정사각형 위에 로고를 놓아, 밝은 탭과 다크 모드 탭 양쪽에서 보이게 합니다.
- 16·32px은 선을 살짝 굵게 해 형태가 남게 합니다. 로고를 바꾸면 이 세트도 함께 다시 만들어야 합니다.

### 7. 자동 점검

위 원칙은 `scripts/design_audit.mjs`로 자동 검사합니다. 디자인을 고친 뒤에는 반드시 이 검사를 돌립니다.

```bash
pnpm run build
npx vite preview --port 8899          # http://localhost:8899/site/ 로 확인
npm i -D playwright                   # 처음 한 번
pnpm run audit:design                 # 또는 node scripts/design_audit.mjs <주소>
```

19개 페이지와 구성원 상세 페이지 2개를 360 · 390 · 768 · 1024 · 1440px에서 렌더링하고 15개 항목을 확인합니다. 모두 통과하면 `ALL CHECKS PASSED`가 나오고 종료 코드 0을 돌려줍니다.

| 항목 | 확인 내용 |
|------|------|
| `static-colour` | 소스 코드의 팔레트 밖 색 코드, Tailwind 기본 색(red-500 등) |
| `static-type` | 소스 코드의 단계 밖 글자 크기(`text-[14px]` 등) |
| `static-hover` | 회색·흰 요소에 금색·빨강 마우스 오버를 지정했는지 (통계 카드 제외) |
| `colour-off-palette` | 화면에 실제로 그려진 글자·배경·테두리 색이 팔레트 또는 무채색인지 |
| `gradient-mixed-family` | 그라데이션 하나에 금색 계열과 빨강 계열이 섞였는지 |
| `type-off-scale` | 렌더링된 글자 크기가 단계 밖인지 |
| `type-below-min` | 모바일 10px, 태블릿·PC 11px 미만 글자 |
| `contrast-light-text` | 연한 팔레트 색을 흰 배경 위 글자색으로 그대로 썼는지 |
| `contrast-below-3` | 배경 대비 3:1 미만 글자(장식 기호 제외) |
| `layout-spill` | 글자가 카드 밖으로 넘치는지 |
| `layout-row-uneven` | 오른쪽 끝에 배지가 붙은 짧은 목록(Journal Reviewer 등)에서 줄마다 높이가 다른지 |
| `layout-rail-intrusion` | 넓은 카드 오른쪽에 붙은 날짜 배지·버튼(오른쪽 열) 아래로 본문 줄이 파고드는지 (태블릿·PC) |
| `layout-word-break` | 짧은 단어·라벨이 중간에서 끊기는지 |
| `layout-h-overflow` | 페이지 가로 스크롤이 생기는지 |
| `icons` | 파비콘·매니페스트 파일이 연결되고 실제로 열리는지 |

논문 연도와 날짜 (학술 표준):
- `year`는 권·호 연도입니다. 출판사가 "Cite this article"에 쓰는 연도이며, 인용문(APA 등)과 Publications의 연도 구분·연도별 그래프가 이 값을 씁니다.
- `published_date`는 최종본(version of record)이 처음 공개된 날짜입니다. 온라인 선공개 날짜가 권·호 연도보다 앞서면(예: Finance Research Letters 2026-12-12 온라인, Vol. 115 (2027)) 날짜 배지에는 다른 논문처럼 날짜만 나오고, 마우스를 올리면 인용 연도와 권이 보입니다.
- 논문 번호(J1, C1 …)는 데이터에 저장하지 않고 화면에서 자동으로 매깁니다. 유형별로 연도 묶음(`year`)을 먼저 보고 그 안에서 `published_date` 순으로 오래된 것부터 1번입니다. 온라인 선공개가 전년도인 논문도 권·호 연도 묶음 안에서 번호를 받으므로, 위에서 아래로 번호가 끊김 없이 내려갑니다. 논문을 추가하거나 날짜·연도를 고치면 번호는 알아서 다시 매겨집니다.
- 같은 날짜의 학회 발표 번호: 구두(Oral)가 앞 번호, 포스터(Poster)가 뒷번호입니다. 같은 날 학회가 여럿이면 학회별로 붙여 두고(학회명 가나다순), 그 안에서 한국어 발표는 국문 제목 가나다순, 영어 발표는 영문 제목 알파벳순입니다(숫자·영문으로 시작하는 국문 제목은 한글 제목보다 앞). `pubs.json` 안의 순서와는 무관하므로 파일 어디에 추가해도 번호가 같습니다. 학술지는 같은 날짜에서 파일 순서를 따릅니다.
- 발간 전이라 권·호가 확정되지 않은 논문은 예정 권·호를 임시로 적어 둡니다(2026-12-31 현재: 응용통계연구 40권 1호 「시간의존 내재상관에서 관측치 수 기반 t 검정의 과대기각과 원/달러 환율·주가 연계의 재평가」, 한국정보기술학회논문지 25권 1호 「전일 공개 정보와 당일 갱신을 활용한 제주 실시간 전력시장의 비양(非陽) 가격 발생 예측」, 한국컴퓨터정보학회논문지 32권 2호 「뉴스 기반 테마주 식별과 주가 반응」, 산업융합연구 25권 4호 「상장폐지 종목을 포함한 개별 종목 자동 적립 투자와 거치식 투자의 성과 비교」). 발간되면 실제 권·호·쪽수·DOI로 고치고 `python3 scripts/journal_citations.py --write`로 인용문을 갱신합니다.

연구자 식별번호 (포트폴리오 Academics > Research Identifications):
- ORCID · Scopus · Web of Science · 국가연구자번호(National Researcher Number, 12405369) 네 칸입니다. 국가연구자번호는 범부처통합연구지원시스템(IRIS) 안의 국가연구자정보시스템(NRI)에서 발급하므로 IRIS 로고를 쓰고 iris.go.kr로 연결합니다(공개 프로필 페이지가 없음).
- `public/images/iris.webp`는 iris.go.kr의 공식 BI 파일(`/resources/imgs/main_new/BI.svg`)에서 왼쪽 iris 글자 부분만 잘라 정사각형 투명 배경에 놓은 것입니다.

숨김 모드 (포트폴리오 링크·플레이어):
- PC는 J와 L을 함께 누르고, 모바일은 아무 검색창(Publications, Projects 등)에 `jl14`를 입력합니다. 대소문자는 구분하지 않고, 한글 자판 상태로 쳐도(ㅓㅣ14) 누른 자판으로 바꿔 읽어서 됩니다. 모바일 브라우저는 입력칸 없이 키보드를 띄울 수 없어서 검색창이 필요합니다. 입력한 코드는 검색창에서 지워지고 키보드가 닫히며, 한 번 더 하면 꺼집니다.
- 사이트 전체에 걸린 한 가지 상태(`devMode`)라서 어느 페이지에서 켜도 디렉터 페이지의 View Full Portfolio 링크가 보입니다. 새로고침하면 꺼집니다. 코드는 `src/hooks/useSecretCombo.ts`에 있습니다.
- PC에서는 한글 자판이 켜져 있어도 J+L이 듣습니다(글자가 아니라 자판 위치로 읽음).

그림 (2026-12-27 새 아트워크):

- 배너는 `<BannerImage name="news" />` 하나로 그립니다(`src/components/common/BannerImage.tsx`). PC에서 위아래가 잘리는 위치(`PC_Y`)도 이 파일 한 곳에 있습니다.
- 배너·홈·연구 분야 그림(.webp)을 바꾸면 같은 이름으로 덮어쓴 뒤 `python3 scripts/make_images.py`를 한 번 실행합니다. 화면 폭별 AVIF와, 그림이 뜨기 전에 깔아 두는 흐린 그림(`bannerBlur.json`)을 다시 만듭니다. AVIF를 못 읽는 브라우저는 .webp를 그대로 씁니다.
- 홈·연구 분야 그림은 `_depth.webp`(입체 효과용)와 짝입니다. 그림만 바꾸면 외곽이 어긋나므로 `python3 scripts/make_depth.py 그림.webp`로 함께 만듭니다.
- 픽토그램 36종은 `src/components/common/Pictograms.tsx`에서 불러옵니다(128×128 WebP, 합계 약 190KB). 크기: 전체 통계 36/42px, 세부 통계 28/34px, 수상 목록 26/32px(모바일/PC). 검색·정렬·닫기 같은 조작 버튼은 선 아이콘(lucide)을 씁니다.
- 페이지 코드와 배너는 링크에 마우스를 올리거나 손을 댄 순간 미리 받습니다(`src/utils/preloadPage.ts`). 새 페이지를 만들면 `src/pages/app/loaders.ts`와 이 파일의 `PAGES`에 추가합니다.
- 구성원 사진은 가로 480px이면 충분합니다(화면 최대 폭 154px의 3배).

페이지 이동:

- **페이지별 HTML:** 빌드하면 `vite.config.ts`의 `pageHtml`이 공개 페이지마다 HTML을 하나씩 만듭니다(`dist/publications.html` 등). 주소를 바로 열어도 404.html을 거치지 않아 빠르고, 카카오톡 미리보기와 검색에 페이지 이름이 나옵니다. 제목은 `src/data/pageTitles.ts`에서 가져옵니다. 재생목록과 포트폴리오는 공개 메뉴에 없으므로 만들지 않습니다. 새 공개 페이지는 `public/sitemap.xml`에도 추가합니다. 멤버 페이지(`/members/detail/<id>`)도 멤버 파일마다 하나씩 만듭니다(내린 멤버 `status: removed` 제외). 제목은 홈과 같고, 이름은 화면이 뜬 뒤 탭에 들어갑니다.
- **뒤로 가기로 닫기:** 창(Cite·뉴스·Contact 등), 모바일 메뉴, 필터는 휴대폰의 뒤로 가기로 닫힙니다(`src/hooks/useBackToClose.ts`). 새 창을 만들 때는 `showModal`을 쓰면 저절로 적용되고, 따로 만든 창에는 `useBackToClose(열림, 닫기)`를 넣습니다. 창은 Esc로도 닫히고 Tab은 창 안에서만 돕니다.
- **해가 바뀔 때:** 연도 강조·펼침은 `new Date().getFullYear()`나 데이터의 최신 연도로 정합니다. 코드에 연도 숫자(`'2026'`)를 적지 않습니다. Honors와 Projects는 새해 첫 항목이 들어오기 전까지 올해 칸을 빈 상태로 보여 줍니다.
- `?id=`처럼 창을 여는 주소는 `setSearchParams({}, { replace: true })`로 지웁니다. `replace` 없이 지우면 뒤로 갈 때마다 창이 다시 열려 빠져나가지 못합니다.
- 페이지를 옮기면 맨 위에서 시작하고, 뒤로·앞으로 가면 보던 자리로 돌아갑니다. 탭 이름은 "페이지 이름 | FINDS Lab"입니다. 새 페이지를 만들면 `src/data/pageTitles.ts`에 이름을 추가합니다.
- 상단 메뉴는 1024px부터 PC 메뉴, 그보다 좁으면 모바일 메뉴입니다. PC 메뉴의 하위 메뉴는 마우스를 올리거나 Tab으로 이동하면 열리고, 태블릿에서는 한 번 누르면 열리고 한 번 더 누르면 이동합니다. 하위 메뉴 글씨는 두 메뉴 모두 15px, 굵기 500(지금 페이지 600)입니다.

Top 100 모드:
- J+L(모바일은 `jl14`)이 먼저 켜져 있어야만 열립니다. 꺼진 상태에서는 14를 눌러도 아무 일이 없습니다.
- PC: 포트폴리오 페이지에서 J+L로 음악 창을 띄운 상태에서 숫자 1, 4를 차례로(1.5초 안에) 누르면 음악 창 자리가 Top 100 작은 창으로 바뀝니다. 숫자 키패드도 됩니다. 검색창에 친 14는 그냥 검색어입니다. 14를 다시 누르거나 X를 누르면 음악 창으로 돌아오고, J+L을 누르면 모두 꺼집니다.
- 모바일(터치 기기): 검색창에 `jl14`를 입력해 켠 뒤, Members > Director 페이지에서 View Full Portfolio를 누르면 화면 아래에 작은 창이 뜹니다. 검색창에 14를 치는 방법은 없앴습니다(14는 그냥 검색어). 처음에는 소리 없이 재생되므로 한 번 눌러야 소리가 납니다(휴대폰 브라우저의 제한). 닫은 뒤 다시 열려면 디렉터 페이지에서 한 번 더 누릅니다.
- 처음에는 작은 창으로 열립니다. ↔ 버튼(또는 F 키, PC에서는 제목 줄 두 번 누르기)으로 전체 화면과 오가며, 커질 때 연구실 로고가 잠깐 나옵니다. 전체 화면에서 Esc나 뒤로 가기를 누르면 작은 창으로 돌아옵니다.
- 작은 창의 − 버튼을 누르면 한 줄짜리 막대로 접히고, 막대의 ∧ 버튼으로 다시 폅니다. 어느 크기든 음악은 끊기지 않습니다. 작은 창은 제목 줄을, 막대는 곡 이름을 끌어서 옮길 수 있습니다.
- 다른 페이지로 옮겨도 이어지고, 재생목록 페이지에서만 닫힙니다. 듣던 곡과 재생 방식(Highlights·Full songs)은 그 브라우저에 기억되어 다음에 열 때 그 곡부터 나옵니다.
- 단축키(PC): 스페이스 재생·정지, ←→ 이전·다음 곡, ↑↓ 볼륨, M 음소거, F 전체 화면.
- 화면은 `public/top100/index.html` 한 파일이고 곡 목록은 같은 폴더의 `playlist.json`입니다(맨 위가 1위). 곡을 바꿀 때는 `playlist.json`만 고치면 됩니다. 주소 뒤에 `?edit`를 붙여 `/top100/?edit`로 열면 구간을 고칠 수 있습니다.
- 목록에서 1~3위는 줄이 크고, 셋 사이에도 차이를 살짝 둡니다: 1위가 기준이고 2위 93%, 3위 86%(`li.b1`·`li.b2`·`li.b3`의 `--k`). 1위를 더 키우면 휴대폰에서 제목이 잘리므로 작은 쪽으로 차이를 둡니다.
- 시간 표시: Highlights에서는 곡마다 시작 지점이 달라 큰 숫자를 0:00부터 세고, 곡 안에서의 실제 시간(예: 1:13)은 바로 아래에 작게 적습니다. Full songs에서는 실제 시간만 나옵니다.
- 1위까지 끝나면 100위로 바로 넘어가지 않고 영상 칸에 Replay가 나옵니다. 누르면(재생 버튼·스페이스도 같음) 100위부터 다시 시작합니다. 다음 곡 버튼을 직접 누르면 전처럼 100위로 넘어갑니다.
- 곡이 넘어가는 동안 영상 칸에는 순위 숫자만 나오고 제목은 적지 않습니다.
- 곡이 바뀌면 제목과 가수 이름이 타자 치듯 적힙니다. 한글은 자음, 모음, 받침 순서로 쳐지고, 길이와 상관없이 1초 안팎에 끝납니다.
- 순위 숫자는 자리마다 숫자 바퀴가 돌며 바뀝니다. 순위가 올라가면 새 숫자가 아래에서, 내려가면 위에서 들어옵니다. 눈금자를 끄는 동안과 "동작 줄이기"를 켠 기기에서는 바로 바뀝니다.
- 순위(2026-12-28): 1–25위는 최인수 교수가 직접 매겼고(IRIS OUT을 뺀 순서), 26–100위는 월별 1위 기록(2006.6–2026.5)·연간 Top 3·가수별 비중으로 계산한 임시 순위입니다.
- 하이라이트(`start`·`end`, 초 단위, 소수 가능): 가사 시간표에서 반복되는 후렴을 찾아 후렴 첫 가사 0.6초 전에 시작해 마지막 구절이 끝나면 넘어가게 정했습니다. 영상 길이가 음원과 달라 확인하지 못한 곡은 10위 僕のこと, 19위 어른, 35위 Love wins all, 59위 僕が死のうと思ったのは, 69위 With, 70위 Born This Way, 87위 바람의 노래, 90위 미친 게 아니라구요 (Feat. MC 스나이퍼)입니다. 영상을 바꾸면 구간도 다시 맞춰야 합니다.
- 영상 고르는 순서: 뮤직비디오, 없으면 음원 영상. 라이브는 최인수 교수가 지정한 곡에만 쓰고, 제목에 (Live)를 붙이지 않습니다.
- 유튜브가 재생을 거절하면 한 번 다시 시도하고, 그래도 안 되면 그 곡의 예비 영상을 틉니다. 예비 영상도 없거나 막혀 있으면 안내한 뒤 다음 곡으로 넘어갑니다. 예비 영상은 `playlist.json`의 그 곡에 `"alt": [{"url", "start", "end"}]`로 적습니다.
- 재생 점검: `/top100/check.html`을 열어 "점검 시작"을 누르면 모든 영상을 소리 없이 열어 보고 막힌 곡만 보여줍니다. 저작권 차단은 나라와 사이트마다 달라서, 곡을 바꾼 뒤에는 배포한 주소에서 한 번 돌려야 합니다.
- Share 버튼이 복사하는 주소는 `/top100/?n=순위`이며, 음악 창 없이 바로 열립니다. 검색엔진에는 잡히지 않게 `noindex`를 넣었습니다.
- 띄우고 접는 코드는 `src/components/common/Top100Overlay.tsx`, YouTube 플레이어를 불러오는 코드는 `src/utils/youtube.ts`에 있습니다.

줄바꿈·글자 규칙 (2026-12-22 전체 점검에서 정리):
- 본문·제목(`h1`–`h4`, `p`, `li`)은 `text-wrap: pretty`로 마지막 줄에 한 단어만 남지 않게 합니다. 이 규칙은 `theme.css`의 base 레이어에 있어서 `.text-balance` 같은 유틸리티 클래스가 덮어쓸 수 있습니다.
- 가운데 정렬한 소개 문단(Introduction·Research Areas)은 `text-balance`로 줄 길이를 고르게 나누고, `phrase-keep`으로 굵게 강조한 구("경영 환경" 등)가 줄 사이에서 쪼개지지 않게 합니다.
- 목록 제목(Publications·Projects의 `title-measure`)은 줄을 끝까지 채워 쓰고, `src/utils/typography.ts`의 `tieLastWord`가 끝부분이 짧으면(한글 줄 8자, 영문 줄 12자 미만) 앞 단어와 묶어 둡니다(데이터는 그대로, 화면에 그릴 때만). 영문 관사 "A"는 줄 끝에 혼자 남지 않게 뒤 낱말과 붙입니다. 예: "…이질성에 관한 연구"는 "관한 연구"만 따로 떨어지지 않습니다.
- 가운뎃점(·) 규칙(`keepDotGroup`): 띄어쓰기 없는 한 덩어리가 12자 이하인 짧은 묶음("금융·빅데이터학부", "한·미")은 "·" 앞뒤 어디서도 줄이 바뀌지 않고, 긴 나열("김나균·김동우·김정진…")은 "·" 뒤에서만 바뀝니다. 목록 제목(`tieLastWord`에 포함), News·Notice·Gallery 제목과 본문(`keepMiddleDot`), 수상 카드, 소개 문단의 학부명, 경력 카드의 국문 소속, 동문 소속에 적용합니다. 모바일에서는 상세 창 안쪽 여백을 줄여 글줄을 넓혔습니다.
- 학술 활동 목록(Editorial·Memberships·Committee·Session Chair·Discussant·Conference Reviewer)의 날짜는 두 페이지 모두 `src/utils/formatDate.ts`의 `toYearMonth`로 YYYY-MM만 보여 줍니다(데이터에는 전체 날짜 유지). 모바일에서도 날짜 배지 모양을 씁니다.
- Publications 연도 줄: 모바일에서는 건수 배지를 항상 연도 아래 줄에 둡니다(숫자가 긴 해만 줄이 바뀌는 일이 없도록). 섹션 제목 "Authorship Remarks"는 다른 섹션 제목과 같은 크기입니다.
- 디렉터 페이지 왼쪽 프로필 카드: 세 탭이 같은 높이에 고정되고, 페이지 끝에서는 오른쪽 내용 칸의 아래 끝에 맞춰 멈춥니다(`src/utils/stickyCard.ts`). Research Interests 세 카드는 제목 칸 높이를 함께 맞춰 구분선과 항목 첫 줄이 나란히 놓입니다.
- 수상 카드: 행사명이 상 이름과 같으면(장학금 등) 행사명 줄을 한 번만 보여 줍니다.
- 멤버 상세: 동문은 "Current Project" 대신 "Project"로 표시하고, 기간은 다른 곳처럼 en dash(–)를 씁니다. 표기는 "E-mail"로 통일했습니다.
- 바닥글 연도는 현재 연도로 자동 표시됩니다.
- 온점: 화면에 나오는 완결된 문장("~습니다")은 안내 문구까지 모두 온점으로 끝냅니다. 제목·라벨·명사형 구절에는 붙이지 않습니다.
- 숫자 간격: 큰 숫자(`CountUp`)는 글자 고유 폭으로 그립니다. 모든 숫자를 같은 폭으로 만드는 `tabular-nums`를 쓰면 "212"의 1 양옆이 벌어져 보입니다. 날짜 배지(`.date-badge`)만 목록에서 폭이 같도록 `tabular-nums`에 자간 -0.02em을 씁니다. `design_audit.mjs`의 `digit-spacing` 항목이 검사합니다.

속도 규칙:
- **긴 검색 결과:** Publications의 검색어는 `useDeferredValue`로 목록에 한 박자 늦게 전하고, 검색·필터 중에는 화면 밖 카드에 `content-visibility: auto`를 씁니다(느린 휴대폰에서 글자 하나에 0.85초 → 0.13초). 평소 목록에는 쓰지 않습니다(카드 높이를 어림하게 되어 뒤로 가기의 스크롤 복원이 어긋날 수 있음). 목록의 `key`는 순번(`idx`)이 아니라 항목마다 고정된 값을 씁니다.
- **처음 들어온 페이지:** 데이터는 페이지 코드가 도착한 뒤에 받고, 첫 화면이 그려진 뒤에 넘깁니다(`loadData.ts`). 코드·배너와 동시에 받으면 느린 회선에서 첫 화면이 0.8초 늦어졌습니다(실측). 글 목록 `index.json`과 멤버 파일처럼 1~2KB인 것만 코드와 함께 받습니다(`preloadPage.ts`).
- **홈:** 첫 그림(PC `hero/1`, 휴대폰 `hero/4`)은 페이지 코드와 함께 받기 시작하고, 최신 글 목록도 미리 받아 둡니다(`components/common/heroImage.ts`, `preloadPage.ts`). 나침반 화면(`templates/home/WelcomeScreen.tsx`)은 **홈을 처음 열 때 한 번만** 보입니다: 움직임 0.7초(`INTRO_MS`) 뒤 0.28초(`EXIT_MS`) 동안 사라지며 그 아래의 홈이 드러납니다. 다른 메뉴에 갔다가 돌아오면 건너뜁니다. 목록이 늦으면 올 때까지 나침반이 기다립니다. 나침반의 색은 로고와 같은 두 색(북쪽 바늘·N은 FINDS Red, 나머지는 FINDS Gold)이고, 움직임 길이를 바꾸려면 `WelcomeScreen.tsx`의 시간과 `INTRO_MS`를 함께 바꿉니다.
- **코드가 오기 전:** `index.html`의 `#root` 안에 도는 고리를 넣어 두었습니다. 코드가 실행되면 React가 같은 자리에 같은 모양을 이어 그립니다(`pages/app`의 Suspense fallback과 모양을 맞춥니다).
- **그림:** 옅게 깔리는 장식 그림과 어두운 막 아래 그림은 작은 파일을 씁니다(`scripts/make_images.py`). 홈 모바일 배너 85 → 32KB, Location 카드 배경 97 → 21KB.

CSS 속도 규칙 (`theme.css`):
- `body:has(…) … *`처럼 끝이 `*`인 규칙이나, 색 규칙의 자식 쪽에 `[class*="…"]`를 쓰지 않습니다. 화면에서 작은 것 하나만 움직여도 페이지의 모든 요소를 다시 계산하게 되어, Publications에서 창을 열 때 계산이 약 9배 걸렸습니다(2026-12-31 수정). 투명도가 있는 흰 글자(`text-white/60`, `/90`)를 새로 쓰면 이름을 그대로 목록에 추가합니다.

카드 배치 규칙:
- 통계 칸: 모든 페이지에서 안쪽 여백 16px(PC 20px), 칸 사이 8px(PC 12px), 묶음 사이 16px(PC 24px), 머리말과 칸 사이 8px(PC 12px)로 같습니다. Total 라벨은 13px 회색(gray-600)입니다.
- 섹션 왼쪽 선: 섹션 제목과 내용은 같은 여백(모바일 20px, PC 24px)에서 시작합니다. Introduction·Academic Service·Mentoring & Tutoring Program도 같습니다.
- 오른쪽 열: 날짜 배지와 Cite 같은 버튼은 PC에서 본문과 따로 된 오른쪽 열에 세로로 둡니다. 제목만 피하고 부제·저자가 그 아래로 넓게 퍼지는 배치는 쓰지 않습니다(Publications 목록).
- 배지 목록(Journal Reviewer): 줄 높이를 모두 같게 둡니다(모바일 60px, PC 56px, 이름은 최대 2줄). 색인 배지는 폭을 고정해 한 열로 맞추고, 모바일에서는 "Other International"이 두 줄로 꺾입니다. Conference Reviewer도 같은 글자 크기·날짜 형식(YYYY-MM)으로 두 페이지가 같습니다.
- 프로젝트 기간 배지: Projects 페이지는 1024px 이상에서만 제목 오른쪽에 두고, 그보다 좁으면 발주처 아래에 둡니다(768px에서 제목 칸이 330px로 줄어 제목이 3줄로 꺾이던 문제). 디렉터 Academics처럼 프로필 카드가 옆에 있는 페이지는 1280px 이상에서만 오른쪽에 둡니다. 같은 이유로 그 페이지의 연도 줄 건수 배지는 1024–1279px에서 줄임 표기(Gov. · Ind. · Inst. · Res.)를 쓰고, Collaboration Network 도구 줄은 1280px 미만에서 두 줄로 쌓습니다.
- 기수 머리줄(Alumni): 시기·인원 칩은 PC에서 기수 이름 옆, 모바일에서 이름 아래에 둡니다. 기수 설명 칩은 항상 그 아랫줄입니다. 기수 설명은 `alumni.json`의 `cohortNotes`에 적습니다(예: 2기 = 경희대학교 공학교육혁신센터 1인 1멘토 평생 멘토링 프로그램 병행. `en`은 프로그램명, `org`는 괄호 안의 주관 기관, `ko`는 마우스를 올렸을 때 보입니다). 영문은 "One-on-One Lifelong Mentoring Program (Kyung Hee University Innovation Center for Engineering Education)"로 통일합니다. 센터명은 센터 홈페이지의 공식 표기이고, 프로그램명은 공식 영문이 확인되지 않아 뜻대로 옮긴 것입니다.
- 빈 결과 문구는 영문으로 통일합니다: "No publications found." · "No projects found." · "No items found matching your filters."
- 멤버 상세: 등록된 Research Interests가 없으면 제목만 남지 않게 섹션을 숨깁니다.
- 프로젝트 유형 칸(PC): 폭 84px. "Government"·"Institutional"이 양옆 여백 없이 꽉 차지 않게 합니다.
- 프로젝트 유형 배지: Projects 페이지와 디렉터 페이지 모두 유형명만 씁니다(Government · Industry · Institutional · Research). 논문 배지가 Journal · Conference만 쓰는 것과 같은 방식이며, "Project"는 붙이지 않습니다.
- 경력·학력 카드 글자 위계: 직위·학위는 진한 회색 굵게, 기관명은 Oak(#9A7D1F) 굵게, 학과·소속 부서는 보통 굵기 회색입니다.

### 8. 최종 점검 결과 (2026-10-16)

19개 페이지와 구성원 상세 페이지를 위 점검 폭에서 실제로 렌더링해 측정했습니다. `scripts/design_audit.mjs`로 세 차례 점검했습니다.

| 차수 | 내용 | 결과 |
|------|------|------|
| 1차 | 렌더링 검사 10개 항목 | 실제 문제 2건 수정 후 전 항목 통과 |
| 2차 | 소스 코드 정적 검사 추가(12개 항목), 일부러 넣은 위반 3건을 잡아내는지 검증, 화면 육안 확인 | 전 항목 통과 |
| 3차 | 처음부터 다시 빌드, 타입 검사, 12개 항목 재검사, 전체 페이지 오류 검사(PC 82개·모바일 19개 경로) | 전 항목 통과 |

이후 추가 점검(마우스 오버·가독성)에서 고친 것:
- 회색·흰 요소가 마우스를 올리면 금색·빨강으로 바뀌던 247곳을 같은 계열 한 단계 진하게로 바꿨습니다. 메뉴 금빛 번짐, 푸터 링크, 카드 금빛 그림자도 포함합니다. `static-hover` 검사를 추가해 13개 항목이 모두 통과합니다.
- 13px 읽는 글의 줄 간격을 1.43배에서 1.6배로 올리고 단계별 줄 간격을 정했습니다. PC 목록의 영문 제목·설명은 한 줄 110~155자에서 90자 안팎으로 줄였습니다.

1차에서 고친 문제 2건은 다음과 같습니다.
- 모바일 논문 띠의 번호·색인(`J66 | KCI`)이 금색 면 위 흰 글씨(대비 2.6:1)였습니다. 지금은 진회색입니다.
- 메타 정보에 쓰던 `text-gray-400`(대비 2.5:1)을 `text-gray-500`(4.8:1)으로 올렸습니다. 24개 파일입니다.

| 항목 | 결과 |
|------|------|
| 단계 밖 글자 크기 | 0건 |
| 최소 크기 미만 글자 | 0건 (예외: 10px 원 안의 이니셜 아이콘) |
| 가로 스크롤 발생 페이지 | 0건 |
| 카드 밖으로 넘치는 글자 | 0건 |
| 두 줄로 꺾인 배지 | 0건 |
| 단어 중간 끊김 | 0건 ("인공지능(XAI)"처럼 괄호 앞 줄바꿈은 한국어 조판상 허용) |
| 연도 바 배지 한 줄 유지 | 360–1440px 전 구간 통과 |

**화면 폭별 글자 크기 분포 (글자 수 기준)**

```
mobile (390px)
   10px ███                    8.6%
   11px ████████              20.3%
   13px ████████████████████  48.8%
   15px ████████              19.9%
   19px █                      1.7%
   21px ▏                      0.3%
   25px ▏                      0.1%
   29px ▏                      0.3%

tablet (768px)
   11px ███████████           27.8%
   13px █████████████████     43.6%
   15px ██                     4.1%
   17px ███████               18.1%
   19px █                      3.5%
   21px █                      2.0%
   25px ▏                      0.3%
   29px ▏                      0.1%
   48px ▏                      0.2%

desktop (1440px)
   11px ██████████            25.3%
   13px ███████████████████   47.4%
   15px ██                     4.1%
   17px ███████               17.4%
   19px █                      3.3%
   21px █                      1.7%
   25px ▏                      0.2%
   29px ▏                      0.3%
   60px ▏                      0.3%
```

- 모바일에서 13–15px(읽는 글) 비율은 정리 전 24.5%에서 정리 후 68.7%로 올랐습니다. 11px 비율은 61.0%에서 20.3%로 내려갔습니다.
- 태블릿·PC는 13px(보조 본문)과 17px(주 제목)이 중심이고, 11px은 메타 정보와 배지입니다.

### 9. 내용 점검

데이터나 글을 고친 뒤에는 아래를 확인합니다.

| 확인 | 방법 |
|------|------|
| 인용문이 데이터와 맞는지 | `python3 scripts/conf_citations.py --check`, `python3 scripts/journal_citations.py --check` → 둘 다 `changed: 0` |
| 논문 통계 | `python3 scripts/sync_pubstats.py` → "이미 최신입니다" |
| 화면 숫자 일관성 | Publications 카드 합계 = 연도 바 합계 = 디렉터 Research Overview 합계, 프로젝트·수상·구성원도 같은 방식 |
| 같은 내용 여러 곳 | 디렉터 프로필 카드(이름·연구실·전화·이메일)는 `src/data/director-common.ts`의 `directorInfo` 한 곳에서만 고치면 6개 디렉터 페이지에 함께 반영됩니다(`director-card.tsx`). Resume 창의 논문 수·리뷰 학술지 수는 데이터에서 자동 계산합니다. Activities 페이지의 단체 카드는 `director-activities.tsx`의 `onCampusActivities`(교내, 예: DAM)와 `activities`(교외)에 있고, `director-portfolio-activities.tsx`에도 같이 고칩니다. 경력(employment)은 `director.tsx`와 `director-portfolio-profile.tsx` 두 곳에 있으니 함께 고칩니다 |
| 뉴스·공지 | `index.json` 목록과 파일 일치, `tag`가 허용 값인지, 첨부파일이 같은 폴더에 있는지, 날짜 옆 요일 표기가 맞는지 |

2026-10-16 기준 세 차례 점검 결과 (숫자는 2026-10-19 갱신):
- **데이터:** 인용문 변경 0건, 오탈자 검사와 인용 검사는 알려진 오탐(국문 제목만 있는 저서·보고서)만 남았습니다.
- **화면 숫자:** 논문 368편(학술지 98·학회 264·저서 4·보고서 2), 프로젝트 22건(연구실 출범 후 8건), 디렉터 수상 92건(연구실 출범 후 18건), 학술 활동 130건(학술지 리뷰 89곳), 강의 강사 12학기·조교 12학기, 인용 지표 390/h 12(2026-12-28 기준)이 모든 페이지와 데이터에서 일치합니다.
- **중복 내용 (2026-10-21):** 디렉터 카드 6곳 통일(이름·국문 표기·사무실 국문 주소·전화번호·버튼 이름), Resume 창의 "20+ journal articles"를 실제 수(67편)로, 데이터에 없는 리뷰 학술지 2곳을 실제 리뷰 기록으로 교체, 포트폴리오 경력에 빠진 KAIST 전문연구요원 추가, `directorInfo` 이메일 오기 수정.
- **글:** 영문 철자 오류 0건, 학회명 표기 흔들림 0건, 깨진 링크·이미지 0건, 요일 표기 10곳 모두 정확합니다.

## 문의

웹사이트 관련 문의: [ischoi@gachon.ac.kr](mailto:ischoi@gachon.ac.kr)
