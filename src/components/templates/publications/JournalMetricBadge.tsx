import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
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

// Q 칸 색: 공식 팔레트 금색 단계만 사용 (진할수록 상위). 밝은 면 글자는 진회색, 아주 연한 면은 Oak
const Q_CLASS: Record<string, string> = {
  Q1: 'bg-[#D6B14D] text-[#1F2937]',
  Q2: 'bg-[#E8D688] text-[#1F2937]',
  Q3: 'bg-[#FFF3CC] text-[#9A7D1F]',
  Q4: 'bg-[#FFF9E6] text-[#9A7D1F]',
}

// 상위 % (소수 첫째 자리까지 항상 표시: 42.0%, 6.8%)
const topPct = (pct: number) => Math.max(0.1, Math.round((100 - pct) * 10) / 10).toFixed(1)

const pill = 'inline-block align-middle leading-tight text-[10px] md:text-[11px]'
// 배지 안 라벨(JIF·Top)은 회색 보통 굵기, 값은 Oak 굵게
const label = 'font-medium text-gray-500'
const value = 'font-bold text-[#9A7D1F]'
// 말풍선(어두운 면) 안 라벨·값
const tipLabel = 'text-[10px] md:text-[11px] font-medium tracking-wide text-gray-400'

// 터치 기기는 hover 가 없으므로 탭으로 여닫는다. 바깥을 누르거나 Esc 로 닫힘.
function useTapToggle() {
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
  return { open, ref, toggle: () => setOpen((v) => !v) }
}

// after: 보이는 크기는 그대로 두고 누를 수 있는 자리만 위아래로 6px씩 넓힌다(휴대폰)
const badgeBtn = "relative inline-flex items-stretch rounded-md border border-[#E8D688] bg-white group/jcr cursor-help focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6B14D] after:absolute after:-inset-y-6 after:inset-x-0 after:content-['']"

// 마우스를 올리거나 탭하면 뜨는 말풍선 (카드가 overflow-hidden 이라 배지 위쪽에 띄움)
function Tip({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <span className={`absolute left-0 bottom-full mb-6 ${open ? 'block' : 'hidden'} group-hover/jcr:block z-50 w-max max-w-[min(320px,calc(100vw-64px))] px-12 py-10 bg-gray-900 text-white text-xs text-left font-normal rounded-lg shadow-lg whitespace-normal`}>
      <span className="absolute left-8 top-full border-4 border-transparent border-t-gray-900"></span>
      {children}
    </span>
  )
}

// JIF 표기: JCR 2022판(2023년 발표)부터 Clarivate 가 소수 첫째 자리로 표기하므로, 그 전 판의 셋째 자리 값도
// JCR 화면과 같이 첫째 자리로 반올림해 보여 준다 (예: 2.494 → 2.5). 원래 값은 journalmetrics.json 에 그대로 둔다.
const fmtJif = (v: string) => {
  const n = Number(v)
  return Number.isFinite(n) ? (Math.round(n * 10 + 1e-9) / 10).toFixed(1) : v
}

function getJournalMetric(pub: Publication, data: JournalMetricsData | null) {
  if (!data || pub.type !== 'journal' || !pub.published_date) return null
  if (JCR_GROUPS.includes(pub.indexing_group)) {
    const year = editionAt(data.jcr_releases, pub.published_date)
    const m = year ? data.jcr[pub.venue]?.[year] : undefined
    return m && year ? { kind: 'jcr' as const, year, m } : null
  }
  if (CITESCORE_GROUPS.includes(pub.indexing_group)) {
    const year = editionAt(data.citescore_releases, pub.published_date)
    const m = year ? data.citescore[pub.venue]?.[year] : undefined
    return m && year ? { kind: 'citescore' as const, year, m } : null
  }
  return null
}

function JcrBadge({ year, m }: { year: string; m: JcrMetric }) {
  const { open, ref, toggle } = useTapToggle()
  const top = topPct(m.pct)
  const [rankN, rankOf] = m.rank.split('/')
  return (
    <div className="mt-6">
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`${m.q} JIF ${fmtJif(m.jif)} Top ${top}% (JCR ${year}, ${m.category} ${rankN} / ${rankOf})`} // 화면에 보이는 글자로 시작해야 음성 명령·화면 낭독과 어긋나지 않는다
        className={badgeBtn}
      >
        {/* 칸 사이의 {' '}: 화면에는 나타나지 않고(inline-flex), 읽히는 글자가 "Q1JIF"처럼 붙지 않게 한다 */}
        <span className={`${pill} px-6 py-3 font-bold rounded-l-[5px] border-r border-[#E8D688] ${Q_CLASS[m.q] ?? Q_CLASS.Q4}`}>{m.q}</span>{' '}
        <span className={`${pill} px-8 py-3`}><span className={label}>JIF</span> <span className={value}>{fmtJif(m.jif)}</span></span>{' '}
        <span className={`${pill} px-8 py-3 border-l border-[#E8D688]`}><span className={label}>Top</span> <span className={value}>{top}%</span></span>
        <Tip open={open}>
          <span className="flex items-baseline gap-12 whitespace-nowrap">
            <span><span className={tipLabel}>JCR</span> <span className="font-semibold text-white">{year}</span></span>
            <span><span className={tipLabel}>JIF</span> <span className="text-sm font-bold text-[#D6B14D]">{fmtJif(m.jif)}</span></span>
          </span>
          <span className="block my-6 h-px bg-white/10"></span>
          <span className="block font-medium text-white leading-snug">{m.category}</span>
          <span className="flex items-center gap-8 mt-4 whitespace-nowrap">
            <span><span className="font-semibold text-white">{rankN}</span><span className="text-gray-400"> / {rankOf}</span></span>
            <span className={`${pill} px-6 py-1 rounded font-bold ${Q_CLASS[m.q] ?? Q_CLASS.Q4}`}>{m.q}</span>
            <span><span className={tipLabel}>Top</span> <span className="font-semibold text-[#E8D688]">{top}%</span></span>
          </span>
        </Tip>
      </button>
    </div>
  )
}

function CiteScoreBadge({ year, value: cs }: { year: string; value: string }) {
  const { open, ref, toggle } = useTapToggle()
  return (
    <div className="mt-6">
      <button
        ref={ref}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Scopus CiteScore ${year} ${cs}`}
        className={badgeBtn}
      >
        <span className={`${pill} px-8 py-3`}><span className={label}>CiteScore</span> <span className={value}>{cs}</span></span>
        <Tip open={open}>
          <span className="flex items-baseline gap-12 whitespace-nowrap">
            <span><span className={tipLabel}>Scopus</span> <span className="font-semibold text-white">{year}</span></span>
            <span><span className={tipLabel}>CiteScore</span> <span className="text-sm font-bold text-[#D6B14D]">{cs}</span></span>
          </span>
        </Tip>
      </button>
    </div>
  )
}

function JournalMetricBadge({ pub, data }: { pub: Publication; data: JournalMetricsData | null }) {
  const r = getJournalMetric(pub, data)
  if (!r) return null
  if (r.kind === 'jcr') return <JcrBadge year={r.year} m={r.m} />
  return <CiteScoreBadge year={r.year} value={r.m.citescore} />
}

export default memo(JournalMetricBadge)
