import type {PubGroup, PubStat} from '@/data/director-common'
import CountUp from '@/components/common/CountUp'

// Research Overview / Publications 칸 (Director 페이지 공용).
// Project Overview 와 같은 모양: 작은 대문자 머리말 + 같은 크기의 칸.
const StatCell = ({stat, className = ''}: {stat: PubStat; className?: string}) => (
  <div
    className={`${className} group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:shadow-lg transition-all duration-300`}
    onMouseEnter={(e) => { e.currentTarget.style.borderColor = stat.color + '66'; e.currentTarget.style.boxShadow = '0 10px 15px -3px ' + stat.color + '1a' }}
    onMouseLeave={(e) => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.boxShadow = '' }}
  >
    <div className="absolute top-0 left-16 right-16 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{background: `linear-gradient(to right, ${stat.color}99, transparent)`}} />
    <div className="flex flex-col items-center text-center">
      <span className="text-2xl md:text-3xl font-bold mb-4" style={{color: stat.color}}><CountUp value={stat.count}/></span>
      <span className="text-[10px] md:text-xs font-medium text-gray-500 whitespace-nowrap">{stat.label}</span>
    </div>
  </div>
)

const SectionLabel = ({children, className = ''}: {children: string; className?: string}) => (
  <p className={`text-[10px] md:text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-8 md:mb-12 ${className}`}>{children}</p>
)

export default function PubOverviewGrid({groups}: {groups: PubGroup[]}) {
  const [journals, ...rest] = groups
  const others = rest.flatMap((g) => g.items)
  return (
    <div>
      <SectionLabel>{journals.label}</SectionLabel>
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-8 md:gap-12">
        {journals.items.map((s, i, all) => (
          // 2칸 줄(모바일)에서 홀수 개면 마지막 칸을 한 줄 전체로
          <StatCell key={s.label} stat={s} className={all.length % 2 === 1 && i === all.length - 1 ? 'col-span-2 sm:col-span-1' : ''}/>
        ))}
      </div>
      <SectionLabel className="mt-16 md:mt-24">{rest.map((g) => g.label).join(' & ').replace(' & Books & ', ', Books & ')}</SectionLabel>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
        {others.map((s) => <StatCell key={s.label} stat={s}/>)}
      </div>
    </div>
  )
}
