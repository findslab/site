import { memo, useEffect, useRef, useState } from 'react'
import type { Publication, JournalMetricsData, JcrMetric } from '@/types/data'

// 논문 공개일 당시 이미 발표된 가장 최근 판의 연도 (없으면 null)
const editionAt = (releases: Record<string, string>, date: string): string | null => {
  let best: string | null = null
  for (const [year, released] of Object.entries(releases)) {
    if (released <= date && (best === null || year > best)) best = year
  }
  return best
}

const JCR_GROUPS = ['SCIE', 'SSCI', 'A&HCI']
const CITESCORE_GROUPS = ['ESCI', 'Scopus', 'Other International']

// Q 칸 색: 사이트 팔레트만 사용 (금색 = Q1·Q2, KCI 계열 회색 = Q3·Q4)
const Q_STYLE: Record<string, { bg: string; text: string }> = {
  Q1: { bg: '#D6B14D', text: '#FFFFFF' },
  Q2: { bg: '#FFF3CC', text: '#9A7D1F' },
  Q3: { bg: '#E2E8F0', text: '#475569' },
  Q4: { bg: '#F1F5F9', text: '#64748b' },
}

const topPct = (pct: number) => {
  const t = Math.round((100 - pct) * 10) / 10
  return t < 0.1 ? 0.1 : t
}

const pill = 'inline-block align-middle leading-tight text-[10px] md:text-[11px]'

function getJournalMetric(pub: Publication, data: JournalMetricsData | null) {
  if (!data || pub.type !== 'journal' || !pub.published_date) return null
  if (JCR_GROUPS.includes(pub.indexing_group)) {
    const year = editionAt(data.jcr_releases, pub.published_date)
    const m = year ? data.jcr[pub.venue]?.[year] : undefined
    return m && year ? { kind: 'jcr' as const, year, released: data.jcr_releases[year], m } : null
  }
  if (CITESCORE_GROUPS.includes(pub.indexing_group)) {
    const year = editionAt(data.citescore_releases, pub.published_date)
    const m = year ? data.citescore[pub.venue]?.[year] : undefined
    return m && year ? { kind: 'citescore' as const, year, released: data.citescore_releases[year], m } : null
  }
  return null
}

function JcrBadge({ year, released, m }: { year: string; released: string; m: JcrMetric }) {
  const q = Q_STYLE[m.q] ?? Q_STYLE.Q4
  const cats = m.categories ?? [[m.category, m.rank, m.q, m.pct] as [string, string, string, number]]
  // 터치 기기는 hover 가 없으므로 탭으로 여닫는다. 바깥을 누르거나 Esc 로 닫힘.
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4 mt-6">
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`JCR ${year} ${m.q}, JIF ${m.jif}, 상위 ${topPct(m.pct)}% — 분야별 순위 보기`}
        className="relative inline-flex items-stretch rounded-md border border-[#E8D688] bg-[#FFF9E6] group/jcr cursor-help focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B14D]"
      >
        <span className={`${pill} px-6 py-3 font-bold rounded-l-[5px] border-r border-[#E8D688]`} style={{ backgroundColor: q.bg, color: q.text }}>{m.q}</span>
        <span className={`${pill} px-8 py-3 font-bold text-[#9A7D1F]`}>JIF {m.jif}</span>
        <span className={`${pill} px-8 py-3 font-semibold text-[#B8962D] border-l border-[#E8D688]`}>Top {topPct(m.pct)}%</span>
        {/* 마우스를 올리거나 탭하면: 적용 판과 모든 분야 순위 (카드가 overflow-hidden 이라 위쪽에 띄움) */}
        <span className={`absolute left-0 bottom-full mb-6 ${open ? 'block' : 'hidden'} group-hover/jcr:block z-50 w-max max-w-[min(320px,calc(100vw-64px))] px-12 py-8 bg-gray-900 text-white text-xs text-left font-normal rounded-lg shadow-lg whitespace-normal`}>
          <span className="absolute left-8 top-full border-4 border-transparent border-t-gray-900"></span>
          <span className="block font-bold text-[#D6B14D]">JCR {year} · JIF {m.jif}</span>
          <span className="block text-gray-400 text-[10px] md:text-[11px] mb-4">{released} 발표판 · 논문 공개일 기준</span>
          {cats.map(([name, rank, cq, pct]) => (
            <span key={name} className="block leading-snug">
              {name} <span className="text-gray-400 whitespace-nowrap">{rank} · {cq} · {pct}%</span>
            </span>
          ))}
        </span>
      </button>
      <span className={`${pill} text-gray-500`}>
        {m.category} {m.rank}
        {cats.length > 1 && <span> 외 {cats.length - 1}개 분야</span>}
        <span> · JCR {year}</span>
      </span>
    </div>
  )
}

function CiteScoreBadge({ year, released, value }: { year: string; released: string; value: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4 mt-6">
      <span className="inline-flex items-stretch rounded-md overflow-hidden border border-[#E8D688] bg-[#FFF9E6]" title={`Scopus CiteScore ${year} (${released} 발표) · 논문 공개일 기준`}>
        <span className={`${pill} px-8 py-3 font-bold text-[#9A7D1F]`}>CiteScore {value}</span>
      </span>
      <span className={`${pill} text-gray-500`}>Scopus {year}</span>
    </div>
  )
}

function JournalMetricBadge({ pub, data }: { pub: Publication; data: JournalMetricsData | null }) {
  const r = getJournalMetric(pub, data)
  if (!r) return null
  if (r.kind === 'jcr') return <JcrBadge year={r.year} released={r.released} m={r.m} />
  return <CiteScoreBadge year={r.year} released={r.released} value={r.m.citescore} />
}

export default memo(JournalMetricBadge)
