// Common Director Data - Single source of truth
// Update here and all director pages will reflect the changes

// Citation Statistics (Google Scholar) - Fallback values
// 실제 값은 /data/scholar.json 에서 읽음. 자동 갱신 없음 — scripts/update_scholar.py 로 수동 갱신
// citationAsOf: 사이트에 "YYYY-MM-DD 기준"으로 표시되는 날짜 (갱신을 요청한 날)
export const citationAsOf = '2026-12-12'
export const citationStats = [
  { label: 'Citations', count: 373, key: 'totalCitations' },
  { label: 'h-index', count: 12, key: 'hIndex' },
  { label: 'i10-index', count: 15, key: 'i10Index' },
  { label: 'i5-index', count: 19, key: 'i5Index' },
  { label: 'g-index', count: 18, key: 'gIndex' },
  { label: 'e-index', count: 11.0, key: 'eIndex' },
  { label: 'm-quotient', count: 1.71, key: 'mQuotient' },
]

// Google Scholar configuration
export const scholarConfig = {
  id: 'p9JwRLwAAAAJ',
  url: 'https://scholar.google.com/citations?user=p9JwRLwAAAAJ&hl=en',
  dataPath: '/data/scholar.json'
}

// Professional Affiliations
export const affiliations = [
  { organization: 'Korean Institute of Industrial Engineers (KIIE)', krOrg: '대한산업공학회 (KIIE)', role: 'Lifetime Member', period: '2025-06 – Present' },
  { organization: 'Korean Securities Association (KSA)', krOrg: '한국증권학회 (KSA)', role: 'Lifetime Member', period: '2023-09 – Present' },
  { organization: 'Korean Academic Society of Business Administration (KASBA)', krOrg: '한국경영학회 (KASBA)', role: 'Lifetime Member', period: '2023-06 – Present' },
  { organization: 'Korea Intelligent Information Systems Society (KIISS)', krOrg: '한국지능정보시스템학회 (KIISS)', role: 'Lifetime Member', period: '2022-06 – Present' },
]

// Research Interests - Must match focusAreas in introduction.tsx and researchAreas in research.tsx
export const researchInterests = [
  {
    category: 'Financial Data Science',
    categoryKo: '금융 데이터 사이언스',
    items: [
      'Data-driven advanced asset allocation strategies',
      'Financial market analysis via time-series modeling',
      'Personalized finance and behavioral decision models'
    ],
    itemsKo: [
      '데이터 과학 기반의 고도화된 자산 배분 전략 수립',
      '금융 시계열 모형을 활용한 시장 추정 및 분석 연구',
      '개인 맞춤형 자산 관리와 투자자 행동 기반 의사결정'
    ]
  },
  {
    category: 'Business Analytics',
    categoryKo: '비즈니스 애널리틱스',
    items: [
      'Data-driven value through industrial convergence',
      'Structured knowledge systems for data clarity',
      'Actionable management insights via data science'
    ],
    itemsKo: [
      '산업 간 융합을 촉진하는 데이터 기반 가치 창출',
      '지식화 및 가독성 제고를 위한 정보 전달 체계화',
      '데이터 과학 기법을 활용한 실효적 경영 통찰 도출'
    ]
  },
  {
    category: 'Data-Informed Decision Making',
    categoryKo: '데이터 기반 의사결정',
    items: [
      'Trustworthy intelligent decision system design',
      'Risk-aware decision tools for business and industry',
      'Interdisciplinary approaches to strategic decisions'
    ],
    itemsKo: [
      '신뢰할 수 있는 지능형 의사결정 시스템 설계 및 최적화',
      '경영 환경과 산업 현장의 위험을 고려한 정책 지원 도구',
      '다각적 통찰을 활용한 전략적 의사결정 방안 모색'
    ]
  },
]

// Director Info
export const directorInfo = {
  name: 'Insu Choi',
  nameKo: '최인수',
  title: 'Assistant Professor',
  titleKo: '조교수',
  email: 'ischoi@gachon.ac.kr',
  phone: '031-750-5405',
  office: 'Room 304, Gachon Hall',
  officeKo: '가천대학교 글로벌캠퍼스 가천관 304호',
  position: 'Director',
  lab: 'FINDS (Financial Data Intelligence & Solutions) Lab',
  organization: 'Gachon University',
  organizationKo: '가천대학교',
  department: 'Big Data Business Management Major, Department of Finance and Big Data, College of Business',
  departmentKo: '빅데이터경영전공',
}

// Helper function to sort lecture periods (most recent first, but -1 before -2 within same semester)
export const sortLecturePeriods = (periods: string[]): string[] => {
  return [...periods].sort((a, b) => {
    const [yearA, semA] = a.split(' ')
    const [yearB, semB] = b.split(' ')
    if (yearA !== yearB) return parseInt(yearB) - parseInt(yearA)
    // Extract base semester (Fall, Spring) and number suffix (-1, -2)
    const baseA = semA.replace(/-\d+$/, '')
    const baseB = semB.replace(/-\d+$/, '')
    if (baseA !== baseB) return baseB.localeCompare(baseA) // Fall > Spring in same year
    // Same base semester, sort by number suffix ascending (1 before 2)
    const numA = parseInt(semA.match(/-(\d+)$/)?.[1] || '0')
    const numB = parseInt(semB.match(/-(\d+)$/)?.[1] || '0')
    return numA - numB
  })
}

// Director name constant (single source of truth for matching)
export const DIRECTOR_NAME_KO = '최인수'

// Check whether the director appears in a project's researchers list.
// Handles both legacy string entries and {name, lab} object entries.
export const isDirectorInResearchers = (
  researchers: Array<string | { name?: string }> | undefined
): boolean => {
  if (!researchers) return false
  return researchers.some((r) =>
    typeof r === 'string' ? r === DIRECTOR_NAME_KO : r?.name === DIRECTOR_NAME_KO
  )
}

// ── 연구 실적 집계 (Research Overview 칸) ─────────────────────────────
// 유형별 묶음(학술지·학회 발표·저서/보고서)으로 나누어, 묶음 안 칸의 합 = 묶음 수, 묶음 수의 합 = Total 이 되게 한다.
// 학술지는 대표 색인(indexing_group, 가장 높은 등급) 하나로만 센다.
// Scopus 등재 프로시딩에 실린 국제학회 발표는 국제학회(Int'l Conf) 칸에 세고, Scopus 칸에는 "+N Proc." 로 함께 표시한다.
//   (발표와 프로시딩 게재는 별개의 실적이므로 양쪽에 드러내되, 합계는 한 번만 센다)
export type PubStat = { label: string; count: number; color: string; note?: string }
export type PubGroup = { label: string; count: number; items: PubStat[] }
export const pubOverview = (pubs: { type?: string; indexing_group?: string }[]): PubGroup[] => {
  const c = { scie: 0, ssci: 0, ahci: 0, esci: 0, scopus: 0, otherIntl: 0, kci: 0, intlConf: 0, scopusProc: 0, domConf: 0, book: 0, report: 0 }
  for (const pub of pubs) {
    const ix = pub.indexing_group || ''
    if (pub.type === 'journal') {
      if (ix === 'SCIE') c.scie++
      else if (ix === 'SSCI') c.ssci++
      else if (ix === 'A&HCI') c.ahci++
      else if (ix === 'ESCI') c.esci++
      else if (ix === 'Scopus') c.scopus++
      else if (ix === 'Other International') c.otherIntl++
      else if (ix.includes('KCI')) c.kci++
    } else if (pub.type === 'conference') {
      if (ix === 'Scopus') { c.intlConf++; c.scopusProc++ }
      else if (ix === 'International Conference') c.intlConf++
      else if (ix === 'Domestic Conference') c.domConf++
    } else if (pub.type === 'book') c.book++
    else if (pub.type === 'report') c.report++
  }
  const proc = c.scopusProc ? `+${c.scopusProc} Proc.` : undefined
  const journals: PubStat[] = [
    { label: 'SCIE', count: c.scie, color: '#D6B14D' },
    { label: 'SSCI', count: c.ssci, color: '#D6B14D' },
    { label: 'A&HCI', count: c.ahci, color: '#D6B14D' },
    { label: 'ESCI', count: c.esci, color: '#D6C360' },
    { label: 'Scopus', count: c.scopus, color: '#D6C360', note: proc },
    { label: "Other Int'l", count: c.otherIntl, color: '#9A7D1F' },
    { label: 'KCI', count: c.kci, color: '#475569' },
  ]
  const conferences: PubStat[] = [
    { label: "Int'l Conf", count: c.intlConf, color: '#AC0E0E', note: c.scopusProc ? `${c.scopusProc} Scopus Proc.` : undefined },
    { label: 'Dom. Conf', count: c.domConf, color: '#E8889C' },
  ]
  const others: PubStat[] = [
    { label: c.book === 1 ? 'Book' : 'Books', count: c.book, color: '#B8962D' },
    { label: c.report === 1 ? 'Report' : 'Reports', count: c.report, color: '#D6A076' },
  ]
  const sum = (xs: PubStat[]) => xs.reduce((n, x) => n + x.count, 0)
  return [
    { label: 'Journals', count: sum(journals), items: journals },
    { label: 'Conferences', count: sum(conferences), items: conferences },
    { label: 'Books & Reports', count: sum(others), items: others },
  ]
}
// 칸 목록만 필요할 때 (묶음을 펼친 순서)
export const pubIndexStats = (pubs: { type?: string; indexing_group?: string }[]): PubStat[] =>
  pubOverview(pubs).flatMap((g) => g.items)
