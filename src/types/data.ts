// Honors data types
export type HonorItem = {
  type: 'award' | 'honor'
  icon: string
  title: string
  event: string
  organization: string
  date: string
  winners: { name: string; level: string }[]
}

export type HonorsData = {
  [year: string]: HonorItem[]
}

// 학술지 지표 (public/data/journalmetrics.json). 논문 공개일 당시 최신 판을 적용한다.
export type JcrMetric = {
  jif: string
  q: string
  pct: number
  rank: string
  category: string
  // 여러 분야에 속한 학술지: [분야, 순위, Q, 백분위] (백분위 높은 순)
  categories?: [string, string, string, number][]
}

export type JournalMetricsData = {
  updated: string
  jcr_releases: Record<string, string>
  citescore_releases: Record<string, string>
  jcr: Record<string, Record<string, JcrMetric>>
  citescore: Record<string, Record<string, { citescore: string }>>
}

// 학술지별 추가 색인 (public/data/indexing.json). 필터에만 쓰고 개수는 indexing_group 으로 센다.
export type IndexingData = {
  checked: Record<string, string>
  scopus: Record<string, { from: number; scopus_title: string; coverage: string }>
  kci: Record<string, { status: string; from?: number }>
}

// Publications data types
export type AwardDetail = {
  prize?: string
  prize_ko?: string
  category?: string
  category_ko?: string
  organization?: string
  organization_ko?: string
}

export type Publication = {
  year: number
  code_label: string
  indexing_group: string
  // 복수 등재 학술지의 추가 색인 (예: SSCI 학술지가 A&HCI 에도 등재). 편수는 indexing_group 으로 한 번만 센다.
  indexing_extra?: string[]
  type: string
  language: string
  title: string
  title_ko: string
  authors: number[]
  author_marks: string[]
  venue: string
  venue_ko: string
  published_date: string
  awards: number
  // 상이 하나면 객체, 둘 이상이면 배열(수상 순서대로). 개수는 awards 와 같아야 한다.
  award_details?: AwardDetail | AwardDetail[]
  // 인용문. 배포본의 목록 파일(pubs.lite.json)에는 없고, 대신 인용문 파일에서의 순번(cite)이 있다(utils/loadData.ts).
  cite?: number
  citations: {
    apa: string
    mla: string
    chicago: string
    harvard: string
    vancouver: string
    korean: string
  }
  volume?: string | null
  issue?: string | null
  pages?: string | null
  doi?: string
  url?: string
  presentation_type?: 'oral' | 'poster'
  edition?: number
  edition_year?: number
  original_year?: number
  // 프로시딩에도 실린 학회 발표: 기본 표시·인용은 발표, 프로시딩 인용문은 citations_proceedings (scripts/conf_citations.py)
  citations_proceedings?: Publication['citations']
  proceedings?: string
  publisher?: string
  editors?: string[]
  proceedings_year?: number
  series?: string // 예: CEUR Workshop Proceedings
  series_volume?: string
}

export type AuthorsData = {
  [id: string]: {
    en: string
    ko: string
  }
}

// Members data types
export type MemberData = {
  id: string
  name: {
    ko: string
    en: string
  }
  degree: 'phd' | 'combined' | 'ms' | 'undergrad'
  candidacy?: boolean // For Ph.D.: true = candidate (passed quals), false/undefined = student
  role: {
    ko: string
    en: string
  }
  status: 'active' | 'alumni'
  cohort?: string
  cohortName?: string
  period: {
    start: string
    expected_graduation?: string
    end?: string
  }
  contact?: {
    email?: string // 학생은 비움 (개인정보 공개 금지, check_data 가 검사)
  }
  research: {
    interests: string[]
    project?: {
      ko: string
      en: string
    }
    projects?: Array<{
      ko?: string
      en: string
    }>
  }
  education: {
    degree: string
    field: string
    field_en?: string
    school: string
    school_en?: string
    start: string
    end?: string
    expected?: string
    doubleMajor?: string
    minor?: string
  }[]
  social?: {
    github?: string
    linkedin?: string
    google_scholar?: string
    orcid?: string
    personal_website?: string
  }
  avatar: string
}

// Alumni data types
export type AlumniMember = {
  name: string
  nameEn?: string
  nameKo?: string
  degrees: string[]
  periods: {
    [degree: string]: string
  }
  education: {
    degree: string
    degreeEn?: string
    school: string
    schoolEn?: string
    dept?: string
    deptEn?: string
    doubleMajor?: string
    doubleMajorEn?: string
    year: string
  }[]
  thesis?: {
    [degree: string]: {
      title: string
      url: string
    }
  }
  company?: string
  cohort?: string
  cohortName?: string
  currentPosition?: string
  currentPositionEn?: string
  projects?: string[]
  project?: {
    title: string
  }
}

export type AlumniData = {
  graduateAlumni: AlumniMember[]
  undergradAlumni: AlumniMember[]
  sinceDate: string
}

// Lectures data types
export type Lecture = {
  role: string
  periods: string[]
  school: string
  courses: {
    en: string
    ko: string
  }[]
}

// Projects data types
export type Project = {
  titleEn: string
  titleKo: string
  period: string
  fundingAgency: string
  fundingAgencyKo: string
  amount: string
  type: string
  roles: {
    principalInvestigator?: string
    leadResearcher?: string
    researchers: string[]
  }
}

// Reviewer data types (legacy - kept for compatibility)
export type ReviewerJournal = {
  id: number
  name: string
  publisher: string
  type: string
  since: string
  url: string
}

export type ReviewerConference = {
  id: number
  name: string
  publisher: string
  type: string
  period: string
  url: string
}

export type ReviewerData = {
  journals: ReviewerJournal[]
  conferences: ReviewerConference[]
}

// Academic Activities data types (new unified format)
export type AcademicActivity = {
  id: number
  category: 'journal' | 'conference' | 'chair' | 'committee' | 'editorial' | 'membership' | 'discussant'
  name: string
  name_ko?: string
  publisher?: string
  type: string
  since?: string
  period?: string
  url?: string
  role?: string
  specialIssue?: string
}

export type AcademicActivitiesData = {
  activities: AcademicActivity[]
}

// Mentees data types
export type ParticipationYear = {
  year: string
  program: string
}

export type SchoolHistoryEntry = {
  yearRange: [string, string]  // [startYear, endYear], endYear can be "9999" for current
  university: string
  department: string
}

export type Mentee = {
  name: string
  university: string
  department: string
  entryYear: string
  participationYears: ParticipationYear[]
  schoolHistory?: SchoolHistoryEntry[]  // Optional for mentees who changed schools
}

export type MenteesData = {
  [id: string]: Mentee
}






