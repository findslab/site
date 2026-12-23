import { memo, useState, useEffect, useMemo, useCallback } from 'react'
import CountUp from '@/components/common/CountUp'
import { FilterPopover, SearchClear } from '@/components/common/FilterPopover'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronDown,
  ChevronUp,
  Search,
  Home,
  FileText,
  MessageSquare,
  BookMarked,
  FileCheck,
  BarChart3,
  Copy,
  Check,
  Calendar,
} from 'lucide-react'
import { useStoreModal } from '@/store/modal'
import type { Publication, AuthorsData, JournalMetricsData, IndexingData, AwardDetail } from '@/types/data'
import JournalMetricBadge from './JournalMetricBadge'

// Image Imports
import bannerPublications from '@/assets/images/banner/publications.webp'
import bannerPublicationsM from '@/assets/images/banner/publications-m.webp'
import { tieLastWord } from '@/utils/typography'

// 차트 세로축: 최댓값에 맞는 보기 좋은 눈금 간격과 상한
// 학술지 색인 표기: 주 색인 + 추가 색인 (예: "SSCI · A&HCI")
const indexingLabel = (pub: Publication) =>
  [pub.indexing_group, ...(pub.indexing_extra ?? [])].filter(Boolean).join(' · ')

// 필터용 색인 목록: 대표 색인(개수 기준) + 추가 색인 + 학술지별 Scopus 등재(indexing.json).
// 개수는 대표 색인(indexing_group) 하나로만 세고, 필터는 이 목록 중 하나라도 맞으면 보여 준다.
// 예) SCIE 학술지가 Scopus 에도 있으면 SCIE·Scopus 필터 모두에서 보인다. Scopus 등재 학회 발표는 Scopus 필터에서도 보인다.
// Year headings and citations use the volume/issue year (the year publishers print in "cite this article").
// published_date is when the version of record first appeared. When an article came out online in an earlier
// year than its volume (e.g. online 2026-12, Vol. 115 (2027)), the badge says "Online" so the date and the year group agree.
const isOnlineEarly = (pub: Publication) => !!pub.published_date && pub.published_date.slice(0, 4) !== String(pub.year)
const pubDateTitle = (pub: Publication) =>
  isOnlineEarly(pub) ? `First published online ${pub.published_date} · cited as ${pub.year}${pub.volume ? ` (Vol. ${pub.volume})` : ''}` : undefined
const PubDate = ({ pub }: { pub: Publication }) => (
  <>
    {isOnlineEarly(pub) && <span className="mr-4 font-medium text-gray-500">Online</span>}
    {pub.published_date}
  </>
)

const EXTRA_INDEX_LABEL = { scopus: 'Scopus', kci: 'KCI' } as const
const filterIndexes = (pub: Publication, ix: IndexingData | null): string[] => {
  const list = [pub.indexing_group, ...(pub.indexing_extra ?? [])].filter(Boolean)
  if (pub.type !== 'journal' || !ix) return list
  for (const [key, label] of Object.entries(EXTRA_INDEX_LABEL) as [keyof typeof EXTRA_INDEX_LABEL, string][]) {
    const e = ix[key]?.[pub.venue]
    if (e && pub.year >= (e.from ?? 0) && !list.includes(label)) list.push(label)
  }
  return list
}

const niceAxis = (raw: number) => {
  const target = Math.max(raw, 10)
  const step = [5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => Math.ceil(target / s) <= 6) ?? 1000
  return { step, max: Math.ceil(target / step) * step }
}

// Color map for filter options - matches actual badge/rendering colors
const pubFilterColors: Record<string, { bg: string; border: string; text: string }> = {
  'Journal': { bg: '#D6B14D', border: '#D6B14D', text: '#FFFFFF' },
  'Conference': { bg: '#AC0E0E', border: '#AC0E0E', text: '#FFFFFF' },
  'Book': { bg: '#E8D688', border: '#E8D688', text: '#9A7D1F' },
  'Report': { bg: '#FFBAC4', border: '#FFBAC4', text: '#9A7D1F' },
  'SCIE': { bg: '#D6B14D', border: '#D6B14D', text: '#FFFFFF' },
  'SSCI': { bg: '#D6B14D', border: '#D6B14D', text: '#FFFFFF' },
  'A&HCI': { bg: '#D6B14D', border: '#D6B14D', text: '#FFFFFF' },
  'ESCI': { bg: '#D6C360', border: '#D6C360', text: '#FFFFFF' },
  'Scopus': { bg: '#D6C360', border: '#D6C360', text: '#FFFFFF' },
  'Other International': { bg: '#E8D688', border: '#E8D688', text: '#9A7D1F' },
  'KCI': { bg: '#475569', border: '#475569', text: '#FFFFFF' },
  'Other Domestic': { bg: '#64748b', border: '#64748b', text: '#FFFFFF' },
  'Preprint': { bg: '#6B6B6B', border: '#6B6B6B', text: '#FFFFFF' },
  'International Conference': { bg: '#AC0E0E', border: '#AC0E0E', text: '#FFFFFF' },
  'Domestic Conference': { bg: '#E8889C', border: '#E8889C', text: '#FFFFFF' },
  'Oral': { bg: '#D6B14D', border: '#D6B14D', text: '#FFFFFF' },
  'Poster': { bg: '#D6C360', border: '#D6C360', text: '#FFFFFF' },
}

// 필터 모달 컴포넌트
const FilterModal = ({
  filters,
  onChange,
}: {
  filters: {
    type: string[];
    indexing: string[];
    conference: string[];
    presentation: string[];
  };
  onChange: (key: keyof typeof filters, value: string) => void;
}) => {
  // Color map for filter options - matches actual badge/rendering colors (module-level reference)
  const colors = pubFilterColors

  const sections = [
    {
      key: 'type' as const,
      label: 'Publication Type',
      options: ['Journal', 'Conference', 'Book', 'Report']
    },
    {
      key: 'indexing' as const,
      label: 'Indexing',
      options: ['SCIE', 'SSCI', 'A&HCI', 'ESCI', 'Scopus', 'Other International', 'KCI', 'Other Domestic', 'Preprint']
    },
    {
      key: 'conference' as const,
      label: 'Conference',
      options: ['International Conference', 'Domestic Conference']
    },
    {
      key: 'presentation' as const,
      label: 'Presentation Type',
      options: ['Oral', 'Poster']
    }
  ]

  return (
    <>
      {sections.map((section) => (
        <div key={section.key} className="flex flex-col gap-16">
          <h4 className="text-sm font-bold text-gray-500">{section.label}</h4>
          <div className="flex flex-wrap gap-8">
            {section.options.map((option) => {
              const isActive = filters[section.key].includes(option)
              const color = colors[option]
              return (
                <button
                  key={option}
                  onClick={() => onChange(section.key, option)}
                  className={`px-12 md:px-16 py-6 md:py-8 rounded-lg text-sm font-medium transition-all border`}
                  style={isActive && color ? {
                    backgroundColor: color.bg,
                    borderColor: color.border,
                    color: color.text,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                  } : {
                    backgroundColor: 'white',
                    borderColor: '#f0f0f0',
                    color: '#7f8894'
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive && color) {
                      e.currentTarget.style.borderColor = `${color.border}50`
                      e.currentTarget.style.backgroundColor = '#fafafa'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.borderColor = '#f0f0f0'
                      e.currentTarget.style.backgroundColor = 'white'
                    }
                  }}
                >
                  {option}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </>
  )
}

// 인용 모달 컴포넌트
// 프로시딩에도 실린 학회 발표는 인용 형식을 발표(기본)·프로시딩 중에서 고른다
const CitationModal = ({ citation: presentation, proceedings }: { citation: Publication['citations']; proceedings?: Publication['citations'] }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [mode, setMode] = useState<'presentation' | 'proceedings'>('presentation')
  const citation = mode === 'proceedings' && proceedings ? proceedings : presentation

  const handleCopy = async (text: string, key: string) => {
    // For BibTeX, just copy plain text
    if (key === 'bibtex') {
      await navigator.clipboard.writeText(text)
    } else {
      // For other formats, copy as rich text (HTML) to preserve italics
      try {
        // Create plain text version (strip HTML tags)
        const plainText = text.replace(/<[^>]*>/g, '')
        
        // Create ClipboardItem with both HTML and plain text
        const clipboardItem = new ClipboardItem({
          'text/html': new Blob([text], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' })
        })
        await navigator.clipboard.write([clipboardItem])
      } catch {
        // Fallback to plain text if rich text copy fails
        const plainText = text.replace(/<[^>]*>/g, '')
        await navigator.clipboard.writeText(plainText)
      }
    }
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const formats = [
    { key: 'apa', label: 'APA' },
    { key: 'mla', label: 'MLA' },
    { key: 'chicago', label: 'Chicago' },
    { key: 'harvard', label: 'Harvard' },
    { key: 'vancouver', label: 'Vancouver' },
    { key: 'korean', label: 'Korean' },
    { key: 'bibtex', label: 'BibTeX' },
  ]

  return (
    <div className="flex flex-col gap-24 p-24">
      {proceedings && (
        <div className="flex items-center gap-4 px-6 py-4 rounded-full bg-gray-100 w-fit" role="tablist" aria-label="Citation source">
          {([['presentation', 'Presentation'], ['proceedings', 'Proceedings']] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              onClick={() => { setMode(key); setCopiedKey(null) }}
              className={`px-12 py-6 rounded-full text-xs font-bold transition-all ${mode === key ? 'bg-[#D6B14D] text-white' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {formats.map((format) => {
        const text = citation[format.key as keyof typeof citation]
        if (!text) return null

        return (
          <div key={format.key} className="flex flex-col gap-8">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold uppercase tracking-wider text-gray-900">{format.label}</span>
              <button
                onClick={() => handleCopy(text, format.key)}
                className="flex items-center gap-4 text-xs font-medium text-primary hover:underline"
              >
                {copiedKey === format.key ? (
                  <>
                    <Check size={14} />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    Copy
                  </>
                )}
              </button>
            </div>
            <div className={`p-16 rounded-xl border text-sm leading-relaxed break-words ${
              format.key === 'bibtex' 
                ? 'bg-gray-900 font-mono text-xs border-gray-700 whitespace-pre-wrap'
                : 'bg-gray-50 text-gray-600 border-gray-100'
            }`}
              style={format.key === 'bibtex' ? {color: '#D6B14D'} : undefined}
              dangerouslySetInnerHTML={format.key !== 'bibtex' ? {__html: text} : undefined}
            >
              {format.key === 'bibtex' ? text : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// 저자 역할 데이터
const authorshipRemarks = [
  { symbol: 'P', label: '연구 책임자', subLabel: 'Principal Investigator' },
  { symbol: 'L', label: '총괄 연구원', subLabel: 'Lead Researcher' },
  { symbol: 'R', label: '참여 연구원', subLabel: 'Researcher' },
  { symbol: 'A', label: '지도교수', subLabel: 'Advisor' },
  { symbol: '1', label: '제1저자', subLabel: 'First Author' },
  { symbol: '2', label: '제2저자', subLabel: 'Second Author' },
  { symbol: '3', label: '제3저자', subLabel: 'Third Author' },
  { symbol: '*', label: '교신저자', subLabel: 'Corresponding Author' },
]

export const PublicationsTemplate = () => {
  const [searchParams] = useSearchParams()
  const [publications, setPublications] = useState<Publication[]>([])
  const [authors, setAuthors] = useState<AuthorsData>({})
  const [journalMetrics, setJournalMetrics] = useState<JournalMetricsData | null>(null)
  const [indexingData, setIndexingData] = useState<IndexingData | null>(null)
  const [expandedYears, setExpandedYears] = useState<Set<number>>(new Set())
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('author') || '')
  const [statsExpanded, setStatsExpanded] = useState(true)
  const [filters, setFilters] = useState<{
    type: string[];
    indexing: string[];
    conference: string[];
    presentation: string[];
  }>({
    type: [],
    indexing: [],
    conference: [],
    presentation: [],
  })
  const [loading, setLoading] = useState(true)
  const { showModal } = useStoreModal()

  const toggleYear = (year: number) => {
    const isMobile = window.innerWidth < 768
    if (isMobile) {
      // 모바일: 하나만 펼침
      setExpandedYears(prev => prev.has(year) ? new Set() : new Set([year]))
    } else {
      // PC: 다중 펼침
      setExpandedYears(prev => {
        const next = new Set(prev)
        if (next.has(year)) next.delete(year)
        else next.add(year)
        return next
      })
    }
  }

  const handleFilterChange = useCallback((key: keyof typeof filters, value: string) => {
    setFilters((prev) => {
      const current = prev[key]
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
      return { ...prev, [key]: next }
    })
  }, [])

  const handleFilterReset = useCallback(() => {
    setFilters({ type: [], indexing: [], conference: [], presentation: [] })
  }, [])

  useEffect(() => {
    // 배포 직후 등 캐시가 어긋나 JSON이 아닌 응답을 받으면 캐시를 우회해 최대 2번 더 받는다
    const safeJsonFetch = async (url: string) => {
      let lastErr: unknown
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(attempt === 0 ? url : `${url}?v=${Date.now()}`, attempt === 0 ? undefined : {cache: 'no-store'})
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const text = await response.text()
          // Trailing commas 제거 (사람이 작성한 JSON 대응)
          const cleaned = text.replace(/,(\s*[\}\]])/g, '$1')
          return JSON.parse(cleaned)
        } catch (e) {
          lastErr = e
          await new Promise(r => setTimeout(r, 400 * (attempt + 1)))
        }
      }
      throw lastErr
    }

    const baseUrl = import.meta.env.BASE_URL || '/'
    // 학술지 지표는 목록 표시를 막지 않도록 따로 받는다 (실패하면 배지만 빠진다)
    safeJsonFetch(`${baseUrl}data/journalmetrics.json`)
      .then((d) => setJournalMetrics(d))
      .catch((err) => console.error('Failed to load journal metrics:', err))
    safeJsonFetch(`${baseUrl}data/indexing.json`)
      .then((d) => setIndexingData(d))
      .catch((err) => console.error('Failed to load indexing data:', err))
    Promise.all([
      safeJsonFetch(`${baseUrl}data/pubs.json`),
      safeJsonFetch(`${baseUrl}data/authors.json`),
    ])
      .then(([pubsData, authorsData]) => {
        setPublications(pubsData)
        setAuthors(authorsData)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load publications data:', err)
        setLoading(false)
      })
  }, [])

  // 타입별 순번 계산 (오래된 것부터 1번, 최신일수록 높은 번호).
  // 연도 묶음(year = 권·호 연도)을 먼저 보고, 그 안에서 출판일 순으로 매긴다.
  // 온라인 선공개가 전년도인 논문(예: 2026-12-12 공개, 2027년 권)도 2027년 묶음 안에서 번호를 받아
  // 화면에서 위에서 아래로 번호가 끊김 없이 내려간다. 번호는 데이터에 저장하지 않고 매번 계산한다.
  const publicationNumbers = useMemo(() => {
    const numberMap: Record<string, string> = {}
    const typeCounters: Record<string, number> = {
      journal: 0,
      conference: 0,
      book: 0,
      report: 0,
    }
    const typePrefix: Record<string, string> = {
      journal: 'J',
      conference: 'C',
      book: 'B',
      report: 'R',
    }

    // 연도 묶음 → 날짜순 정렬 (오래된 것부터).
    // 같은 날짜의 학회 발표는 파일 순서와 무관하게 아래 순서로 번호를 매긴다.
    //   1) 구두(Oral)가 앞 번호, 포스터(Poster)가 뒷번호
    //   2) 같은 날 학회가 여럿이면 학회별로 붙여 둔다(학회명 가나다순)
    //   3) 한국어 발표는 국문 제목 가나다순, 영어 발표는 영문 제목 알파벳순 (둘이 섞이면 한국어 발표가 먼저.
    //      숫자·영문으로 시작하는 국문 제목은 한글 제목보다 앞)
    // 학술지·저서·보고서는 같은 날짜에서 같은 학술지끼리 붙어 있도록, 그 학술지가 데이터 파일에
    // 처음 나오는 위치를 기준으로 묶고, 묶음 안에서는 파일 순서를 따른다.
    const fileIndex = new Map<Publication, number>()
    const venueFirst = new Map<string, number>()
    publications.forEach((pub, i) => {
      fileIndex.set(pub, i)
      const vk = `${pub.published_date}|${pub.venue}`
      if (!venueFirst.has(vk)) venueFirst.set(vk, i)
    })
    // 글자 코드 순 비교(대소문자 무시): 숫자 → 영문 → 한글 가나다 순. 브라우저마다 결과가 달라지지 않도록 Intl.Collator 를 쓰지 않는다.
    const byText = (x: string, y: string) => {
      const p = x.toLowerCase()
      const q = y.toLowerCase()
      return p < q ? -1 : p > q ? 1 : 0
    }
    const typeRank = (p: Publication) => (p.presentation_type === 'poster' ? 1 : 0)
    const isKorean = (p: Publication) => p.language === 'Korean'
    const sorted = [...publications].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year
      const dateA = new Date(a.published_date).getTime()
      const dateB = new Date(b.published_date).getTime()
      if (dateA !== dateB) return dateA - dateB
      if (a.type === 'conference' && b.type === 'conference') {
        if (typeRank(a) !== typeRank(b)) return typeRank(a) - typeRank(b)
        const venue = byText(a.venue_ko || a.venue, b.venue_ko || b.venue)
        if (venue !== 0) return venue
        if (isKorean(a) !== isKorean(b)) return isKorean(a) ? -1 : 1
        const title = isKorean(a) ? byText(a.title_ko || a.title, b.title_ko || b.title) : byText(a.title, b.title)
        if (title !== 0) return title
      } else {
        const va = venueFirst.get(`${a.published_date}|${a.venue}`) ?? 0
        const vb = venueFirst.get(`${b.published_date}|${b.venue}`) ?? 0
        if (va !== vb) return va - vb
      }
      return (fileIndex.get(a) ?? 0) - (fileIndex.get(b) ?? 0)
    })

    // 타입별 번호 매기기
    sorted.forEach((pub) => {
      typeCounters[pub.type] = (typeCounters[pub.type] || 0) + 1
      const prefix = typePrefix[pub.type] || pub.type.charAt(0).toUpperCase()
      const key = `${pub.year}-${pub.title}-${pub.published_date}`
      numberMap[key] = `${prefix}${typeCounters[pub.type]}`
    })

    return numberMap
  }, [publications])

  const getPublicationNumber = useCallback((pub: Publication) => {
    const key = `${pub.year}-${pub.title}-${pub.published_date}`
    return publicationNumbers[key] || pub.code_label || ''
  }, [publicationNumbers])

  const statistics = useMemo(() => {
    let journals = 0
    let conferences = 0
    let books = 0
    let reports = 0

    publications.forEach((pub) => {
      if (pub.type === 'journal') journals++
      else if (pub.type === 'conference') conferences++
      else if (pub.type === 'book') books++
      else if (pub.type === 'report') reports++
    })

    return {
      total: { label: 'Total', count: publications.length, icon: BarChart3, color: '#9A7D1F' },
      items: [
        { label: journals === 1 ? 'Journal Paper' : 'Journal Papers', count: journals, icon: FileText, color: '#D6B14D' },
        { label: conferences === 1 ? 'Conference Proceeding' : 'Conference Proceedings', count: conferences, icon: MessageSquare, color: '#AC0E0E' },
        { label: books === 1 ? 'Book' : 'Books', count: books, icon: BookMarked, color: '#E8D688' },
        { label: reports === 1 ? 'Report' : 'Reports', count: reports, icon: FileCheck, color: '#FFBAC4' },
      ]
    }
  }, [publications])

  const getAuthorNames = useCallback(
    (authorIds: number[], authorMarks: string[], language?: string) => {
      const useEnglish = language?.toLowerCase() === 'english'
      return authorIds.map((id, idx) => {
        const author = authors[String(id)]
        const mark = authorMarks[idx] || ''
        if (author) {
          return { name: useEnglish ? author.en : author.ko, mark }
        }
        return { name: `Unknown (${id})`, mark }
      })
    },
    [authors]
  )

  // 검색어·필터를 적용한 목록. 필터 팝업의 결과 수 미리보기에도 쓴다.
  const filterPublications = useCallback((f: typeof filters) => {
    let result = publications

    // 검색어 필터링
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      result = result.filter((pub) => {
        const titleMatch = pub.title?.toLowerCase().includes(term) || pub.title_ko?.toLowerCase().includes(term)
        // 발표 학회명뿐 아니라 프로시딩 제목·총서·출판사로도 찾는다 (예: CEUR, IEEE, Springer)
        const venueMatch = [pub.venue, pub.venue_ko, pub.proceedings, pub.series, pub.publisher].some((v) => v?.toLowerCase().includes(term))
        const authorMatch = pub.authors?.some((id) => {
          const author = authors[String(id)]
          return author && (author.en.toLowerCase().includes(term) || author.ko.toLowerCase().includes(term))
        })
        return titleMatch || venueMatch || authorMatch
      })
    }

    const filters = f
    // 타입 필터링
    if (filters.type.length > 0) {
      result = result.filter((pub) => filters.type.some(t => t.toLowerCase() === pub.type.toLowerCase()))
    }

    // 색인(Indexing) · 학회(Conference) 필터링 — 개수와 별개
    // - 개수는 대표 색인(indexing_group, 가장 높은 등급) 하나로만 센다. 필터는 그 논문이 실린 모든 색인으로 고른다(filterIndexes).
    //   예) SCIE·Scopus 학술지는 SCIE 와 Scopus 필터 모두에서, Scopus 등재 학회 발표(INMIC 등)는 Scopus 필터에서도 보인다.
    // - Conference 필터는 학회 발표에만 적용한다. 둘 다 고르면 합집합.
    // - 학회 발표에 해당하지 않는 색인(SCIE 등)만 골랐을 때는, 학회 발표는 Publication Type 에서 직접 고른 경우에만 남는다.
    if (filters.indexing.length > 0 || filters.conference.length > 0) {
      const confGroup = (g: string) => (g === 'Scopus' ? 'International Conference' : g)
      const CONF_INDEXES = ['Scopus']
      result = result.filter((pub) => {
        const g = pub.indexing_group || ''
        // 세부 조건이 없는 유형은 Publication Type 에서 직접 고른 경우에만 통과
        const typePicked = (t: string) => filters.type.some(x => x.toLowerCase() === t)
        const byIndex = filters.indexing.length > 0 && filterIndexes(pub, indexingData).some(x => filters.indexing.includes(x))
        if (pub.type === 'journal') return filters.indexing.length > 0 ? byIndex : typePicked('journal')
        if (pub.type === 'conference') {
          const byConf = filters.conference.length > 0 && filters.conference.includes(confGroup(g))
          const indexAppliesToConf = filters.indexing.some(x => CONF_INDEXES.includes(x))
          return byConf || byIndex || (filters.conference.length === 0 && !indexAppliesToConf && typePicked('conference'))
        }
        return typePicked(pub.type)
      })
    }

    // Presentation 타입 필터링
    if (filters.presentation.length > 0) {
      result = result.filter((pub) => {
        if (!pub.presentation_type) return false
        return filters.presentation.some(p => p.toLowerCase() === pub.presentation_type)
      })
    }

    return result
  }, [publications, searchTerm, authors, indexingData])

  const filteredPublications = useMemo(() => filterPublications(filters), [filterPublications, filters])

  const publicationsByYear = useMemo(() => {
    const grouped: { [year: number]: Publication[] } = {}
    filteredPublications.forEach((pub) => {
      if (!grouped[pub.year]) grouped[pub.year] = []
      grouped[pub.year].push(pub)
    })
    
    // Sort each year's publications by date (newest first), then by number descending for same date
    Object.keys(grouped).forEach((year) => {
      grouped[Number(year)].sort((a, b) => {
        const dateA = new Date(a.published_date).getTime()
        const dateB = new Date(b.published_date).getTime()
        if (dateB !== dateA) return dateB - dateA // Newest first
        // For same date, sort by publication number descending (higher number first)
        const keyA = `${a.year}-${a.title}-${a.published_date}`
        const keyB = `${b.year}-${b.title}-${b.published_date}`
        const numA = publicationNumbers[keyA] || ''
        const numB = publicationNumbers[keyB] || ''
        const extractNum = (s: string) => parseInt(s.replace(/[^\d]/g, '')) || 0
        return extractNum(numB) - extractNum(numA) // Higher number first
      })
    })
    
    return grouped
  }, [filteredPublications, publicationNumbers])

  const sortedYears = useMemo(() => {
    const years = Object.keys(publicationsByYear).map(Number)
    // 필터 없을 때만 현재 연도 포함
    const hasActiveFilters = searchTerm.trim() !== '' || filters.type.length > 0 || filters.indexing.length > 0 || filters.conference.length > 0 || filters.presentation.length > 0
    const currentYear = new Date().getFullYear()
    if (!hasActiveFilters && !years.includes(currentYear)) {
      years.push(currentYear)
    }
    return years.sort((a, b) => b - a)
  }, [publicationsByYear, searchTerm, filters])

  // Timeline 차트용 데이터 (전체 publications 기준, 필터 무관, 2017년부터)
  const yearlyChartData = useMemo(() => {
    const yearMap: { [year: number]: { journal: number; conference: number; book: number; report: number } } = {}
    
    publications.forEach((pub) => {
      if (pub.year < 2017) return // 2017년 이전 데이터 제외
      if (!yearMap[pub.year]) {
        yearMap[pub.year] = { journal: 0, conference: 0, book: 0, report: 0 }
      }
      if (pub.type === 'journal') yearMap[pub.year].journal++
      else if (pub.type === 'conference') yearMap[pub.year].conference++
      else if (pub.type === 'book') yearMap[pub.year].book++
      else if (pub.type === 'report') yearMap[pub.year].report++
    })
    
    const years = Object.keys(yearMap).map(Number).sort((a, b) => a - b)
    
    // 2017년부터 현재 연도까지 모든 연도 포함 (빈 연도도 0으로 표시)
    const currentYear = new Date().getFullYear()
    const startYear = 2017
    const allYears: number[] = []
    for (let y = startYear; y <= Math.max(currentYear, ...years); y++) {
      allYears.push(y)
    }
    
    return allYears.map(year => ({
      year,
      journal: yearMap[year]?.journal || 0,
      conference: yearMap[year]?.conference || 0,
      book: yearMap[year]?.book || 0,
      report: yearMap[year]?.report || 0,
      total: (yearMap[year]?.journal || 0) + (yearMap[year]?.conference || 0) + (yearMap[year]?.book || 0) + (yearMap[year]?.report || 0)
    }))
  }, [publications])

  // 올해와 그 이후(예정) 연도를 기본으로 펼침 — 새 연도가 생기면 자동으로 열림
  useEffect(() => {
    if (sortedYears.length > 0) {
      const currentYear = new Date().getFullYear()
      const upcoming = sortedYears.filter((y) => y >= currentYear)
      setExpandedYears(new Set(upcoming.length > 0 ? upcoming : [sortedYears[0]]))
    }
  }, [sortedYears])

  // 검색어가 있을 때 검색 결과가 있는 모든 연도 펼침
  useEffect(() => {
    if (searchTerm.trim()) {
      const yearsWithResults = Object.keys(publicationsByYear).map(Number)
      setExpandedYears(new Set(yearsWithResults))
    }
  }, [searchTerm, publicationsByYear])

  const getYearStats = useCallback(
    (year: number) => {
      const pubs = publicationsByYear[year] || []
      let journals = 0
      let conferences = 0
      let reports = 0
      let books = 0

      pubs.forEach((pub) => {
        if (pub.type === 'journal') journals++
        else if (pub.type === 'conference') conferences++
        else if (pub.type === 'report') reports++
        else if (pub.type === 'book') books++
      })

      return { journals, conferences, reports, books }
    },
    [publicationsByYear]
  )

  return (
    <div className="flex flex-col bg-white">
      {/* Banner - About FINDS 스타일 */}
      <div className="relative w-full h-[clamp(190px,26vw,440px)] overflow-hidden">
        {/* Background Image with Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center md:hidden"
          style={{ backgroundImage: `url(${bannerPublicationsM})`, backgroundPosition: '50% 30%' }}
        />
        <div
          data-pan className="absolute inset-0 hidden md:block bg-cover bg-center md:scale-105 transition-transform duration-[2000ms]"
          style={{ backgroundImage: `url(${bannerPublications})`, backgroundPosition: '50% 10%' }}
        />
        
        {/* Luxurious Gold Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/42 via-black/22 to-black/10" />
        <div className="absolute inset-0" style={{background: 'radial-gradient(ellipse 55% 70% at 50% 50%, rgba(0,0,0,0.34) 0%, transparent 70%)'}} />
        <div className="absolute inset-0" style={{backgroundColor: 'rgba(214, 177, 77, 0.08)'}} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
        
        {/* Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#D6B14D]/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        
        {/* Floating Accent */}
        <div className="absolute top-1/4 right-[15%] w-32 h-32 rounded-full bg-[#D6B14D]/10 blur-3xl animate-pulse" />
        <div className="absolute bottom-1/3 left-[10%] w-24 h-24 rounded-full bg-primary/10 blur-2xl animate-pulse delay-1000" />

        {/* Content */}
        <div className="relative h-full flex flex-col items-center justify-center px-20">
          <div className="flex items-center gap-8 mb-16 md:mb-20">
            <div className="w-8 md:w-12 h-px bg-gradient-to-r from-transparent to-[#D6B14D]/80" />
            <span className="text-[#FFEB99] text-[10px] md:text-xs font-semibold tracking-[0.3em] uppercase [text-shadow:0_1px_10px_rgba(0,0,0,0.6)]">
              Research
            </span>
            <div className="w-8 md:w-12 h-px bg-gradient-to-l from-transparent to-[#D6B14D]/80" />
          </div>
          
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white text-center tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] mb-16 md:mb-20">
            Publications
          </h1>
          
          {/* Divider - < . > style */}
          <div className="flex items-center justify-center gap-8 md:gap-12">
            <div className="w-16 md:w-24 h-px bg-gradient-to-r from-transparent via-[#D6C360]/50 to-[#D6C360]" />
            <div className="w-2 h-2 rounded-full bg-primary shadow-sm shadow-primary/50" />
            <div className="w-16 md:w-24 h-px bg-gradient-to-l from-transparent via-[#D6C360]/50 to-[#D6C360]" />
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="max-w-1480 mx-auto w-full px-16 md:px-20">
        <div className="py-20 md:py-32 border-b border-gray-100">
          <div className="flex items-center gap-8 md:gap-12 flex-wrap">
            <Link to="/" className="p-6 -m-6 text-gray-500 hover:text-gray-800 transition-all duration-300 hover:scale-110">
              <Home size={16} />
            </Link>
            <span className="text-gray-200">—</span>
            <span className="text-sm text-gray-500 font-medium">Research</span>
            <span className="text-gray-200">—</span>
            <span className="text-sm text-primary font-semibold">Publications</span>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <section 
        
        className="py-40 md:py-60 pb-60 md:pb-80 px-16 md:px-20"
      >
        <div className="max-w-1480 mx-auto flex flex-col gap-24 md:gap-40">
          {/* Overview Section */}
          <section className={`bg-white border border-gray-100 rounded-2xl overflow-hidden transition-opacity duration-500 ${loading ? 'opacity-60' : 'opacity-100'}`}>
            <button onClick={() => setStatsExpanded(!statsExpanded)} className="w-full flex items-center justify-between p-20 md:p-24 fbar fbar-section">
              <h3 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-12">
                <span className="w-8 h-8 rounded-full bg-primary" />
                Overview
              </h3>
              <ChevronDown size={20} className={`text-gray-500 transition-transform duration-300 ${statsExpanded ? 'rotate-180' : ''}`} />
            </button>
            {statsExpanded && (
            <div className="flex flex-col gap-16 md:gap-24 p-20 md:p-24 border-t border-gray-100">
            {/* Total - Full Width */}
            <div className="group relative bg-[#FFF9E6] border border-[#D6B14D]/20 rounded-2xl p-16 md:p-20 hover:border-[#D6B14D]/40 hover:shadow-lg hover:shadow-[#D6B14D]/10 transition-all duration-300">
              <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-[#D6B14D]/60 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex flex-col items-center justify-center">
                <statistics.total.icon className="size-20 md:size-24 mb-6" style={{color: statistics.total.color, opacity: 0.7}} />
                <span className="text-3xl md:text-4xl font-bold mb-4 transition-all duration-300" style={{color: statistics.total.color}}><CountUp value={statistics.total.count}/></span>
                <span className="text-sm font-medium text-gray-600">{statistics.total.label}</span>
              </div>
            </div>

            {/* Other Stats - 2x2 Grid */}
            <div className="grid grid-cols-2 gap-8 md:gap-12">
              {statistics.items.map((stat, index) => (
                <div
                  key={index}
                  className="group relative bg-white border rounded-2xl p-16 md:p-20 transition-all duration-300 hover:shadow-lg"
                  style={{ borderColor: '#f3f4f6' }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = stat.color + '50'; e.currentTarget.style.boxShadow = `0 10px 15px -3px ${stat.color}15` }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
                >
                  <div className="absolute top-0 left-16 right-16 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{background: `linear-gradient(to right, ${stat.color}99, transparent)`}} />
                  <div className="flex flex-col items-center text-center pt-8">
                    <stat.icon className="size-16 md:size-20 mb-6" style={{color: stat.color, opacity: 0.7}} />
                    <span className="text-2xl md:text-3xl font-bold mb-4 transition-all duration-300" style={{color: stat.color}}><CountUp value={stat.count}/></span>
                    <span className="text-sm font-medium text-gray-600">{stat.label}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Publications Timeline - PC Only */}
            {yearlyChartData.length > 0 && (
              <div className="hidden lg:block mt-8">
                <div className="bg-white border border-gray-100 rounded-2xl p-24 hover:border-gray-300 transition-all duration-300">
                  <div className="flex items-center justify-between mb-20">
                    <h4 className="text-sm font-bold text-gray-700 flex items-center gap-8">
                      <Calendar className="size-16 text-primary" />
                      Publication Timeline
                    </h4>
                    <div className="flex items-center gap-16">
                      <div className="flex items-center gap-6">
                        <span className="w-10 h-10 rounded-sm" style={{ backgroundColor: '#D6B14D' }} />
                        <span className="text-[10px] md:text-[11px] text-gray-500">Journal Papers</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="w-10 h-10 rounded-sm" style={{ backgroundColor: '#AC0E0E' }} />
                        <span className="text-[10px] md:text-[11px] text-gray-500">Conference Proceedings</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="w-10 h-10 rounded-sm" style={{ backgroundColor: '#E8D688' }} />
                        <span className="text-[10px] md:text-[11px] text-gray-500">Books</span>
                      </div>
                      <div className="flex items-center gap-6">
                        <span className="w-10 h-10 rounded-sm" style={{ backgroundColor: '#FFBAC4' }} />
                        <span className="text-[10px] md:text-[11px] text-gray-500">Reports</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Chart Area */}
                  <div className="relative h-[200px] mb-24">
                    {(() => {
                      // 눈금은 5~6개 정도로만: 보기 좋은 간격(5·10·20·25·50·100…)을 골라 위치를 정확히 맞춘다
                      const { max: chartMax, step } = niceAxis(Math.max(...yearlyChartData.map(d => d.total), 0))
                      const ticks = Array.from({ length: chartMax / step + 1 }, (_, i) => i * step)
                      return (
                        <>
                          <div className="absolute left-0 top-0 bottom-0 w-32 text-[10px] md:text-[11px] text-gray-500 tabular-nums">
                            {ticks.map((t) => (
                              <span key={t} className="absolute right-6 leading-none translate-y-1/2" style={{ bottom: `${(t / chartMax) * 100}%` }}>{t}</span>
                            ))}
                          </div>
                          <div className="absolute left-40 right-0 top-0 bottom-0 pointer-events-none">
                            {ticks.slice(1).map((t) => (
                              <div key={t} className="absolute left-0 right-0 border-t border-dashed border-gray-100" style={{ bottom: `${(t / chartMax) * 100}%` }} />
                            ))}
                          </div>
                        </>
                      )
                    })()}
                    
                    {/* Chart */}
                    <div className="ml-40 h-full flex items-end gap-2 border-l border-b border-gray-100">
                      {yearlyChartData.map((data, index) => {
                        const maxTotal = niceAxis(Math.max(...yearlyChartData.map(d => d.total), 0)).max
                        const heightScale = 200 / maxTotal
                        
                        return (
                          <div key={data.year} className="flex-1 flex flex-col items-center group relative">
                            {/* Stacked Bar */}
                            <div className="w-full max-w-[40px] flex flex-col-reverse">
                              {data.report > 0 && (
                                <div 
                                  className="w-full transition-all duration-300 group-hover:opacity-80"
                                  style={{ 
                                    height: data.report * heightScale,
                                    backgroundColor: '#FFBAC4',
                                    borderRadius: data.journal + data.conference + data.book === 0 ? '4px 4px 0 0' : '0'
                                  }} 
                                />
                              )}
                              {data.book > 0 && (
                                <div 
                                  className="w-full transition-all duration-300 group-hover:opacity-80"
                                  style={{ 
                                    height: data.book * heightScale,
                                    backgroundColor: '#E8D688',
                                    borderRadius: data.journal + data.conference === 0 ? '4px 4px 0 0' : '0'
                                  }} 
                                />
                              )}
                              {data.conference > 0 && (
                                <div 
                                  className="w-full transition-all duration-300 group-hover:opacity-80"
                                  style={{ 
                                    height: data.conference * heightScale,
                                    backgroundColor: '#AC0E0E',
                                    borderRadius: data.journal === 0 ? '4px 4px 0 0' : '0'
                                  }} 
                                />
                              )}
                              {data.journal > 0 && (
                                <div 
                                  className="w-full rounded-t-[4px] transition-all duration-300 group-hover:opacity-80"
                                  style={{ 
                                    height: data.journal * heightScale,
                                    backgroundColor: '#D6B14D'
                                  }} 
                                />
                              )}
                            </div>
                            
                            {/* Year Label */}
                            <span className="absolute top-full text-[10px] md:text-[11px] text-gray-500 mt-6 group-hover:text-gray-800 transition-colors font-medium">
                              {data.year}
                            </span>
                            
                            {/* Enhanced Tooltip */}
                            <div className="absolute bottom-full mb-12 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-10 scale-95 group-hover:scale-100">
                              <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white px-16 py-14 rounded-xl shadow-2xl border border-gray-700/50 min-w-[220px]">
                                {/* Year header */}
                                <div className="flex items-center justify-between mb-10 pb-8 border-b border-gray-700/50">
                                  <span className="text-lg font-bold text-primary">{data.year}</span>
                                  <span className="text-xs bg-primary/20 text-primary px-6 py-2 rounded-full font-semibold">{data.total}</span>
                                </div>
                                {/* Stats */}
                                <div className="space-y-6">
                                  {data.journal > 0 && (
                                    <div className="flex items-center justify-between gap-16">
                                      <div className="flex items-center gap-6">
                                        <span className="w-8 h-8 rounded-sm shrink-0" style={{backgroundColor: '#D6B14D'}} />
                                        <span className="text-xs text-gray-300 whitespace-nowrap">Journal Paper</span>
                                      </div>
                                      <span className="text-xs font-bold text-white">{data.journal}</span>
                                    </div>
                                  )}
                                  {data.conference > 0 && (
                                    <div className="flex items-center justify-between gap-16">
                                      <div className="flex items-center gap-6">
                                        <span className="w-8 h-8 rounded-sm shrink-0" style={{backgroundColor: '#AC0E0E'}} />
                                        <span className="text-xs text-gray-300 whitespace-nowrap">Conference Proceeding</span>
                                      </div>
                                      <span className="text-xs font-bold text-white">{data.conference}</span>
                                    </div>
                                  )}
                                  {data.book > 0 && (
                                    <div className="flex items-center justify-between gap-16">
                                      <div className="flex items-center gap-6">
                                        <span className="w-8 h-8 rounded-sm shrink-0" style={{backgroundColor: '#E8D688'}} />
                                        <span className="text-xs text-gray-300 whitespace-nowrap">Book</span>
                                      </div>
                                      <span className="text-xs font-bold text-white">{data.book}</span>
                                    </div>
                                  )}
                                  {data.report > 0 && (
                                    <div className="flex items-center justify-between gap-16">
                                      <div className="flex items-center gap-6">
                                        <span className="w-8 h-8 rounded-sm shrink-0" style={{backgroundColor: '#FFBAC4'}} />
                                        <span className="text-xs text-gray-300 whitespace-nowrap">Report</span>
                                      </div>
                                      <span className="text-xs font-bold text-white">{data.report}</span>
                                    </div>
                                  )}
                                  {data.total === 0 && (
                                    <div className="text-xs text-gray-500 text-center py-4">No publications</div>
                                  )}
                                </div>
                                {/* Arrow */}
                                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-0 h-0 border-l-6 border-r-6 border-t-6 border-l-transparent border-r-transparent border-t-gray-900" />
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
            </div>
            )}
          </section>

          {/* Authorship Remarks Section */}
          <div className="flex flex-col gap-12 md:gap-20">
            <div className="flex items-center gap-8">
              <h2 className="text-lg md:text-[21px] font-bold text-gray-900">Authorship Remarks</h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-12 md:gap-20">
              {authorshipRemarks.map((item, index) => {
                // FINDS Lab color palette for icons - 모두 gold 계열로 통일
                const color = '#D6B14D'
                const bgColor = 'rgba(214,177,77,0.15)'
                return (
                  <div
                    key={index}
                    className="flex items-center gap-8 md:gap-16 px-12 md:px-20 py-12 md:py-20 bg-white border border-gray-100 rounded-xl md:rounded-2xl shadow-sm hover:border-gray-300 hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-default"
                  >
                    <div 
                      className="size-32 md:size-46 flex-shrink-0 rounded-lg flex items-center justify-center"
                      style={{backgroundColor: bgColor}}
                    >
                      <span 
                        className="text-lg md:text-2xl font-bold"
                        style={{color: color}}
                      >
                        {item.symbol}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs md:text-base font-bold text-gray-900">{item.label}</span>
                      <span className="text-[10px] md:text-xs text-gray-500 hidden sm:block">{item.subLabel}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Filter & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-12 md:gap-20 relative z-30">
            <FilterPopover
              applied={filters}
              onApply={setFilters}
              countFor={(f) => filterPublications(f).length}
              widthClass="sm:w-[600px] lg:w-[1000px]"
            >
              {(draft, toggle) => <FilterModal filters={draft} onChange={toggle} />}
            </FilterPopover>

            <div className="flex-1 flex items-center px-12 md:px-16 py-12 md:py-16 bg-white border border-gray-100 rounded-xl focus-within:border-primary transition-colors">
              <input
                type="text"
                placeholder="Search by title, author, venue..."
                className="flex-1 text-sm md:text-base text-gray-700 outline-none min-w-0"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                  }
                }}
              />
              <SearchClear value={searchTerm} onClear={() => setSearchTerm('')} />
              <Search className="size-16 md:size-20 text-gray-500 shrink-0 ml-8" />
            </div>
            <div className="px-12 md:px-16 py-12 md:py-16 bg-gray-50 border border-gray-100 rounded-xl text-sm md:text-base font-medium text-gray-500 text-center shrink-0">
              {filteredPublications.length} of {publications.length}
            </div>
          </div>

          {/* Active Filters Display */}
          {(filters.type.length > 0 || filters.indexing.length > 0 || filters.conference.length > 0 || filters.presentation.length > 0) && (
            <div className="flex flex-wrap items-center gap-8 mt-12">
              {[...filters.type, ...filters.indexing, ...filters.conference, ...filters.presentation].map((item) => {
                const color = pubFilterColors[item]
                return (
                  <button key={item} onClick={() => {
                    const section = filters.type.includes(item) ? 'type' : filters.indexing.includes(item) ? 'indexing' : filters.conference.includes(item) ? 'conference' : 'presentation'
                    handleFilterChange(section as keyof typeof filters, item)
                  }} className="flex items-center gap-4 px-10 py-4 rounded-full text-xs font-medium border transition-all hover:opacity-70" style={color ? { backgroundColor: `${color.bg}15`, borderColor: `${color.bg}30`, color: color.bg } : {}}>
                    {item} <span className="text-[10px] md:text-[11px]">✕</span>
                  </button>
                )
              })}
              <button onClick={handleFilterReset} className="text-xs text-gray-500 hover:text-gray-800 transition-colors ml-4">Clear all</button>
            </div>
          )}

          {/* Year List */}
          {loading ? (
            <div className="flex flex-col gap-16">
              {/* Centered Spinner */}
              <div className="flex items-center justify-center py-32">
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-3 border-gray-200" />
                  <div className="absolute top-0 left-0 w-12 h-12 rounded-full border-3 border-transparent border-t-[#D6B14D] animate-spin" />
                </div>
              </div>
              {/* Skeleton Loading - 3 year cards */}
              {[1, 2, 3].map((i) => (
                <div key={i} className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm animate-pulse">
                  <div className="bg-gray-50 px-20 md:px-24 py-16 md:py-20">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-12 md:gap-16">
                        <div className="h-7 md:h-8 w-16 md:w-20 bg-gray-200 rounded" />
                        <div className="flex gap-6">
                          <div className="h-5 w-12 bg-gray-200 rounded-full" />
                          <div className="h-5 w-12 bg-gray-200 rounded-full" />
                        </div>
                      </div>
                      <div className="h-5 w-5 bg-gray-200 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : sortedYears.length > 0 ? (
            <div className="flex flex-col gap-16">
              {sortedYears.map((year) => {
                const stats = getYearStats(year)
                const pubs = publicationsByYear[year] || []
                const currentYear = new Date().getFullYear()
                const isCurrentYear = year === currentYear
                const hasFiltersActive = searchTerm.trim() !== '' || filters.type.length > 0 || filters.indexing.length > 0 || filters.conference.length > 0 || filters.presentation.length > 0

                // 필터 있을 때 빈 연도 숨김
                if (pubs.length === 0 && hasFiltersActive) return null

                return (
                  <div key={year} className={`border rounded-2xl overflow-hidden shadow-sm ${isCurrentYear ? 'border-[#D6C360]' : 'border-gray-100'}`}>
                    <button
                      onClick={() => toggleYear(year)}
                      className={`w-full flex items-center justify-between px-20 md:px-24 py-16 md:py-20 transition-colors ${
                        isCurrentYear 
                          ? 'fbar fbar-current' 
                          : 'fbar fbar-past'
                      }`}
                    >
                      {/* 모바일: 건수 배지를 항상 연도 아래 줄에 둔다(연도마다 숫자 길이가 달라 어떤 해만 줄이 바뀌는 일이 없도록) */}
                      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-12 md:gap-16 sm:flex-wrap">
                        <span className={`text-lg md:text-[21px] font-bold ${isCurrentYear ? 'fbar-year text-[#9A7D1F]' : 'text-gray-800'}`}>{year}</span>
                        {/* White badge with counts - desktop */}
                        <span className="hidden sm:inline-flex px-10 md:px-12 py-4 md:py-5 bg-white rounded-full text-[10px] md:text-xs font-medium shadow-sm">
                          <span className="font-bold text-[#D6B14D]">{stats.journals}</span>
                          <span className="text-gray-500">&nbsp;{stats.journals === 1 ? 'Journal Paper' : 'Journal Papers'}</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#AC0E0E]">{stats.conferences}</span>
                          <span className="text-gray-500">&nbsp;{stats.conferences === 1 ? 'Conference Proceeding' : 'Conference Proceedings'}</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#E8D688]">{stats.books}</span>
                          <span className="text-gray-500">&nbsp;{stats.books === 1 ? 'Book' : 'Books'}</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#FFBAC4]">{stats.reports}</span>
                          <span className="text-gray-500">&nbsp;{stats.reports === 1 ? 'Report' : 'Reports'}</span>
                        </span>
                        {/* Mobile: compact labels so the counts stay on one line */}
                        <span className="sm:hidden inline-flex items-center px-10 py-4 bg-white rounded-full text-[10px] md:text-[11px] font-medium shadow-sm whitespace-nowrap">
                          <span className="font-bold text-[#D6B14D]">{stats.journals}</span>
                          <span className="text-gray-500">&nbsp;{stats.journals === 1 ? 'Journal' : 'Journals'}</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#AC0E0E]">{stats.conferences}</span>
                          <span className="text-gray-500">&nbsp;Conf.</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#E8D688]">{stats.books}</span>
                          <span className="text-gray-500">&nbsp;{stats.books === 1 ? 'Book' : 'Books'}</span>
                          <span className="text-gray-300">&nbsp;·&nbsp;</span>
                          <span className="font-bold text-[#FFBAC4]">{stats.reports}</span>
                          <span className="text-gray-500">&nbsp;{stats.reports === 1 ? 'Report' : 'Reports'}</span>
                        </span>
                      </div>
                      {expandedYears.has(year) ? (
                        <ChevronUp className="w-16 h-16 md:w-[20px] md:h-[20px] text-gray-500 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-16 h-16 md:w-[20px] md:h-[20px] text-gray-500 flex-shrink-0" />
                      )}
                    </button>
                    {expandedYears.has(year) && (
                      <div className="flex flex-col">
                        {pubs.length === 0 ? (
                          <div className="p-32 md:p-40 text-center bg-white border-t border-gray-100">
                            <p className="text-sm md:text-base text-gray-500">아직 등록된 논문이 없습니다.</p>
                          </div>
                        ) : pubs.map((pub, idx) => {
                          const authorList = getAuthorNames(pub.authors, pub.author_marks, pub.language)
                          const typeLabel = pub.type === 'journal' ? 'Journal' : pub.type === 'conference' ? 'Conference' : pub.type === 'book' ? 'Book' : pub.type === 'report' ? 'Report' : pub.type.charAt(0).toUpperCase() + pub.type.slice(1)
                          const typeColor = pub.type === 'journal'
                            ? 'bg-[#D6B14D]'
                            : pub.type === 'conference'
                            ? 'bg-[#AC0E0E]'
                            : pub.type === 'book'
                            ? 'bg-[#E8D688]'
                            : pub.type === 'report'
                            ? 'bg-[#FFBAC4]'
                            : 'bg-gray-500'

                          return (
                            <div key={idx} className="relative bg-white border-t border-gray-100 overflow-hidden">
                              {/* Mobile: Full-width top bar - solid color */}
                              <div className="md:hidden flex items-center justify-between px-12 py-8 border-b border-gray-50" style={{
                                background: pub.type === 'journal' ? '#D6B14D' :
                                  pub.type === 'conference' ? '#AC0E0E' :
                                  pub.type === 'book' ? '#E8D688' :
                                  pub.type === 'report' ? '#FFBAC4' :
                                  '#6B7280'
                              }}>
                                <div className="flex items-center gap-6">
                                  {/* Type Label */}
                                  <span className={`text-xs font-bold tracking-wide ${
                                    pub.type === 'book' || pub.type === 'report' ? 'text-gray-800' : 'text-white'
                                  }`}>
                                    {typeLabel}
                                  </span>
                                  {/* Divider */}
                                  <span className={`text-[10px] md:text-[11px] ${pub.type === 'book' || pub.type === 'report' ? 'text-gray-600' : 'text-white/60'}`}>|</span>
                                  {/* Number */}
                                  <span className={`text-xs font-bold ${
                                    pub.type === 'book' || pub.type === 'report' ? 'text-gray-700' : 'text-white/90'
                                  }`}>
                                    {getPublicationNumber(pub)}
                                  </span>
                                  {/* Indexing/Presentation next to number */}
                                  {pub.type === 'journal' && pub.indexing_group && (
                                    <>
                                      <span className="text-[10px] md:text-[11px] text-white/60">|</span>
                                      <span className="text-xs font-bold text-white/90">
                                        {indexingLabel(pub)}
                                      </span>
                                    </>
                                  )}
                                  {pub.type === 'book' && pub.language && (
                                    <>
                                      <span className="text-[10px] md:text-[11px] text-gray-600">|</span>
                                      <span className="text-xs font-bold text-gray-700">{pub.language}</span>
                                    </>
                                  )}
                                  {pub.type === 'conference' && (pub.presentation_type || pub.indexing_group) && (
                                    <>
                                      {pub.indexing_group && (
                                        <>
                                          <span className="text-[10px] md:text-[11px] text-white/60">|</span>
                                          <span className="text-xs font-bold text-white/90">
                                            {pub.indexing_group === 'Scopus' || pub.indexing_group === 'International Conference' ? 'International' : pub.indexing_group === 'Domestic Conference' ? 'Domestic' : ''}
                                          </span>
                                          {pub.indexing_group === 'Scopus' && (
                                            <>
                                              <span className="text-[10px] md:text-[11px] text-white/60">|</span>
                                              <span className="text-xs font-bold text-white/90">Scopus</span>
                                            </>
                                          )}
                                        </>
                                      )}
                                      {pub.presentation_type && (
                                        <>
                                          <span className="text-[10px] md:text-[11px] text-white/60">|</span>
                                          <span className="text-xs font-bold text-white/90">
                                            {pub.presentation_type === 'oral' ? 'Oral' : pub.presentation_type === 'poster' ? 'Poster' : ''}
                                          </span>
                                        </>
                                      )}
                                    </>
                                  )}
                                </div>
                                {/* Right side: Cite button */}
                                <button
                                  onClick={() => showModal({
                                    title: 'Citation Formats',
                                    maxWidth: '600px',
                                    children: <CitationModal citation={pub.citations} proceedings={pub.citations_proceedings} />
                                  })}
                                  className="px-10 py-5 bg-white/90 rounded text-[10px] md:text-[11px] font-bold text-gray-700 hover:bg-white transition-colors"
                                >
                                  Cite
                                </button>
                              </div>
                              
                              <div className="p-16 md:p-20 pb-20 md:pb-24">
                                <div className="flex flex-col gap-12 md:gap-16">
                                <div className="flex flex-row items-start gap-16 md:gap-20">
                                  {/* Desktop: Left Type Badge - Split design (top colored, bottom white) */}
                                  <div className="hidden md:flex flex-col items-center shrink-0 w-72">
                                    <div className="w-full rounded-lg overflow-hidden shadow-sm border border-gray-100">
                                      {/* Top part - colored background */}
                                      <div className={`w-full py-6 text-center ${
                                        pub.type === 'journal' ? 'bg-[#D6B14D]' :
                                        pub.type === 'conference' ? 'bg-[#AC0E0E]' :
                                        pub.type === 'book' ? 'bg-[#E8D688]' :
                                        pub.type === 'report' ? 'bg-[#FFBAC4]' : 'bg-gray-500'
                                      }`}>
                                        <span className={`inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold tracking-wide ${
                                          pub.type === 'book' || pub.type === 'report' ? 'text-gray-800' : 'text-white'
                                        }`}>
                                          {typeLabel}
                                        </span>
                                      </div>
                                      {/* Bottom part - white background with number */}
                                      <div className="w-full py-6 text-center bg-white">
                                        <span className={`text-lg font-bold ${
                                          pub.type === 'journal' ? 'text-[#D6B14D]' :
                                          pub.type === 'conference' ? 'text-[#AC0E0E]' :
                                          pub.type === 'book' ? 'text-[#B8962D]' :
                                          pub.type === 'report' ? 'text-[#E8889C]' : 'text-gray-500'
                                        }`}>
                                          {getPublicationNumber(pub)}
                                        </span>
                                      </div>
                                    </div>
                                    {/* Status badge below - Conference: 2-row design */}
                                    {pub.type === 'conference' && (pub.indexing_group || pub.presentation_type) && (
                                      <div className="w-full mt-4 space-y-4">
                                        {/* Row 1: Domestic/International */}
                                        {pub.indexing_group && (
                                          <div className={`w-full py-3 text-center rounded-md ${
                                            pub.indexing_group === 'International Conference' || pub.indexing_group === 'Scopus' ? 'bg-[#AC0E0E]/10 border border-[#AC0E0E]/30' : 
                                            'bg-[#E8889C]/10 border border-[#E8889C]/30'
                                          }`}>
                                            <span className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold" style={{color: pub.indexing_group === 'International Conference' || pub.indexing_group === 'Scopus' ? '#AC0E0E' : '#E8889C'}}>
                                              {pub.indexing_group === 'Scopus' || pub.indexing_group === 'International Conference' ? 'International' : 'Domestic'}
                                            </span>
                                          </div>
                                        )}
                                        {/* Scopus 등재 학회: International 과 별도 배지 */}
                                        {pub.indexing_group === 'Scopus' && (
                                          <div className="w-full py-3 text-center rounded-md border" style={{backgroundColor: 'rgba(214,195,96,0.1)', borderColor: 'rgba(214,195,96,0.3)'}}>
                                            <span className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold" style={{color: '#D6C360'}}>Scopus</span>
                                          </div>
                                        )}
                                        {/* Row 2: Oral/Poster */}
                                        {pub.presentation_type && (
                                          <div className={`w-full py-3 text-center rounded-md ${
                                            pub.presentation_type === 'oral' ? 'bg-[#FFBAC4]/20 border border-[#FFBAC4]/40' : 'bg-[#FFE4E9]/60 border border-[#FFE4E9]'
                                          }`}>
                                            <span className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold" style={{color: pub.presentation_type === 'oral' ? '#C41E3A' : '#E8889C'}}>
                                              {pub.presentation_type === 'oral' ? 'Oral' : 'Poster'}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    {pub.type === 'book' && pub.language && (
                                      <div className="w-full mt-4 py-4 text-center rounded-md border" style={{backgroundColor: 'rgba(232,214,136,0.15)', borderColor: 'rgba(232,214,136,0.4)'}}>
                                        <span className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold" style={{color: '#9A7D1F'}}>{pub.language}</span>
                                      </div>
                                    )}
                                    {pub.type === 'journal' && pub.indexing_group && [pub.indexing_group, ...(pub.indexing_extra ?? [])].map((ix) => (
                                      <div key={ix} className={`w-full mt-4 py-4 text-center rounded-md border`}
                                        style={{
                                          backgroundColor: 
                                            ['SCIE', 'SSCI', 'A&HCI'].includes(ix) ? 'rgba(214,177,77,0.1)' :
                                            ix === 'ESCI' || ix === 'Scopus' ? 'rgba(214,195,96,0.1)' :
                                            ix === 'Other International' ? 'rgba(232,214,136,0.15)' :
                                            ix === 'KCI' ? 'rgba(100,116,139,0.08)' : 'rgba(148,163,184,0.08)',
                                          borderColor: 
                                            ['SCIE', 'SSCI', 'A&HCI'].includes(ix) ? 'rgba(214,177,77,0.3)' :
                                            ix === 'ESCI' || ix === 'Scopus' ? 'rgba(214,195,96,0.3)' :
                                            ix === 'Other International' ? 'rgba(232,214,136,0.4)' :
                                            ix === 'KCI' ? 'rgba(100,116,139,0.2)' : 'rgba(148,163,184,0.2)'
                                        }}
                                      >
                                        <span 
                                          className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold"
                                          style={{
                                            color: ['SCIE', 'SSCI', 'A&HCI'].includes(ix) ? '#D6B14D' :
                                              ix === 'ESCI' || ix === 'Scopus' ? '#D6C360' :
                                              ix === 'Other International' ? '#9A7D1F' :
                                              ix === 'KCI' ? '#475569' : '#64748b'
                                          }}
                                        >
                                          {ix}
                                        </span>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Middle: Content */}
                                  <div className="flex-1 min-w-0">
                                  {/* Title with date at top-right on PC */}
                                  {(() => {
                                    const isKorean = pub.indexing_group?.includes('KCI') || pub.indexing_group?.includes('Domestic') || pub.language?.toLowerCase() === 'korean'
                                    const mainTitle = isKorean && pub.title_ko ? pub.title_ko : pub.title
                                    const subTitle = isKorean && pub.title_ko ? pub.title : pub.title_ko
                                    return (
                                      <>
                                        <div className="mb-6 md:mb-8">
                                          <h4 className="text-base md:text-md font-semibold text-gray-800 leading-snug title-measure">
                                            {pub.awards !== undefined && pub.awards !== null && pub.awards > 0 && (
                                              <span className="relative inline-block mr-6 group">
                                                <span className="cursor-help">🏆</span>
                                                <span className="absolute left-0 top-full mt-2 hidden group-hover:block z-50 w-max max-w-[280px] px-12 py-8 bg-gray-900 text-white text-xs rounded-lg shadow-lg whitespace-normal">
                                                  <span className="absolute left-4 bottom-full border-4 border-transparent border-b-gray-900"></span>
                                                  {pub.award_details ? (
                                                    ([] as AwardDetail[]).concat(pub.award_details).map((ad, ai) => (
                                                      <span key={ai} className={`block${ai > 0 ? ' mt-6 pt-6 border-t border-white/10' : ''}`}>
                                                        <span className="font-bold text-[#D6B14D]">
                                                          {ad.prize_ko || ad.prize}
                                                          {(ad.category_ko || ad.category)
                                                            ? ` (${ad.category_ko || ad.category})`
                                                            : ''}
                                                        </span>
                                                        <span className="block text-gray-400 mt-1 text-[10px] md:text-[11px]">{ad.organization_ko || ad.organization}</span>
                                                      </span>
                                                    ))
                                                  ) : (
                                                    <span>Award-winning paper</span>
                                                  )}
                                                </span>
                                              </span>
                                            )}
                                            {tieLastWord(mainTitle)}
                                          </h4>
                                        </div>
                                        {subTitle && (
                                          <p className="text-sm text-gray-600 mb-6 md:mb-8 title-measure">{tieLastWord(subTitle)}</p>
                                        )}
                                      </>
                                    )
                                  })()}
                                  <div className="flex flex-wrap gap-2 md:gap-4 mb-6 md:mb-8">
                                    {authorList.map((author, aIdx) => (
                                      <span key={aIdx} className="text-sm text-gray-600">
                                        {author.name}
                                        {author.mark && (
                                          <sup className="text-primary ml-1 text-[10px] md:text-[11px] font-semibold">{author.mark}</sup>
                                        )}
                                        {aIdx < authorList.length - 1 && ', '}
                                      </span>
                                    ))}
                                  </div>
                                  {/* Venue */}
                                  <p className="text-sm text-gray-700 font-bold leading-snug">
                                    {(pub.indexing_group?.includes('KCI') || pub.indexing_group?.includes('Domestic') || pub.language?.toLowerCase() === 'korean') && pub.venue_ko 
                                      ? pub.venue_ko 
                                      : pub.venue}
                                  </p>
                                  {/* 학술지 지표: 공개일 당시 JCR(SCIE·SSCI) 또는 CiteScore(ESCI·Scopus) */}
                                  <JournalMetricBadge key={`${pub.venue}|${pub.published_date}|${pub.title}`} pub={pub} data={journalMetrics} />
                                  {/* Edition info for books - only show for 2nd edition and above */}
                                  {pub.type === 'book' && pub.edition && pub.edition >= 2 && (
                                    <>
                                      {/* PC: Badge style */}
                                      <div className="hidden md:flex items-center gap-8 mt-6">
                                        <span className="inline-flex items-center gap-6 px-10 py-4 bg-[#FFF9E6] border border-[#E8D688] rounded-full">
                                          <span className="text-[10px] md:text-[11px] font-bold text-[#9A7D1F]">
                                            {(pub.edition || 1) === 1 ? '1st' : pub.edition === 2 ? '2nd' : pub.edition === 3 ? '3rd' : `${pub.edition}th`} Edition
                                          </span>
                                          <span className="text-[10px] md:text-[11px] text-[#B8962D]">·</span>
                                          <span className="text-[10px] md:text-[11px] font-medium text-[#B8962D]">{pub.edition_year || pub.year}</span>
                                        </span>
                                      </div>
                                      {/* Mobile: Text style */}
                                      <p className="md:hidden text-[10px] md:text-[11px] text-[#9A7D1F] font-medium mt-4">
                                        {(pub.edition || 1) === 1 ? '1st' : pub.edition === 2 ? '2nd' : pub.edition === 3 ? '3rd' : `${pub.edition}th`} Edition · {pub.edition_year || pub.year}
                                      </p>
                                    </>
                                  )}
                                  {/* Mobile: Date below venue */}
                                  <p className="md:hidden mt-4 inline-flex self-start date-badge" title={pubDateTitle(pub)}>
                                    <PubDate pub={pub} />
                                  </p>
                                  {/* DOI below venue/date - refined design */}
                                  {pub.doi && (
                                    <a
                                      href={`https://doi.org/${pub.doi}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex md:inline-flex w-fit max-w-full items-center gap-6 mt-10 md:mt-8 group/doi"
                                    >
                                      <span className="px-6 py-2 bg-gray-100 rounded text-[10px] md:text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                                        doi
                                      </span>
                                      <span className="text-xs text-gray-500 group-hover/doi:text-primary transition-colors break-all">
                                        {pub.doi}
                                      </span>
                                    </a>
                                  )}
                                  {/* 프로시딩에도 실린 발표: 총서·권(없으면 프로시딩 제목). 원문 주소가 있으면 링크 */}
                                  {pub.type === 'conference' && pub.proceedings && (() => {
                                    const label = pub.series ? `${pub.series}${pub.series_volume ? ` ${pub.series_volume}` : ''}` : pub.proceedings
                                    const inner = (
                                      <>
                                        <span className="shrink-0 px-6 py-2 bg-gray-100 rounded text-[10px] md:text-[11px] font-semibold text-gray-500 uppercase tracking-wide">
                                          proc.
                                        </span>
                                        <span className={`text-xs text-gray-500 ${pub.url ? 'group-hover/proc:text-primary transition-colors' : ''}`}>{label}</span>
                                      </>
                                    )
                                    const cls = 'flex w-fit max-w-full items-center gap-6 mt-6 group/proc'
                                    return pub.url
                                      ? <a href={pub.url} target="_blank" rel="noopener noreferrer" className={cls} title={pub.proceedings}>{inner}</a>
                                      : <span className={cls} title={pub.proceedings}>{inner}</span>
                                  })()}
                                </div>

                                {/* Right rail (PC only): date + Cite in their own column, so no line of the body runs under them */}
                                <div className="hidden md:flex flex-col items-stretch gap-8 shrink-0">
                                  <span className="inline-flex date-badge" title={pubDateTitle(pub)}>
                                    <PubDate pub={pub} />
                                  </span>
                                  <button
                                    onClick={() => showModal({
                                      title: 'Citation Formats',
                                      maxWidth: '600px',
                                      children: <CitationModal citation={pub.citations} proceedings={pub.citations_proceedings} />
                                    })}
                                    className="flex items-center justify-center gap-4 md:gap-6 px-10 md:px-12 py-4 md:py-6 bg-gray-50 border border-gray-100 rounded-lg text-[10px] md:text-xs font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-800 transition-colors"
                                  >
                                    Cite
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                          </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-gray-50 rounded-2xl p-60 text-center">
              <p className="text-md text-gray-500">No publications found.</p>
            </div>
          )}

        </div>
      </section>
    </div>
  )
}

export default memo(PublicationsTemplate)
