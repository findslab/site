import type {PubGroup, PubStat} from '@/data/director-common'

// Research Overview / Publications 칸: 유형별 묶음 + 색인 칸 (Director 페이지 공용)
const StatCell = ({stat}: {stat: PubStat}) => (
  <div
    className="group relative bg-white border border-gray-100 rounded-2xl p-12 md:p-16 hover:shadow-lg transition-all duration-300"
    onMouseEnter={(e) => { e.currentTarget.style.borderColor = stat.color + '66'; e.currentTarget.style.boxShadow = '0 10px 15px -3px ' + stat.color + '1a' }}
    onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none' }}
  >
    <div className="absolute top-0 left-12 right-12 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity" style={{background: `linear-gradient(to right, ${stat.color}99, transparent)`}} />
    <div className="flex flex-col items-center text-center">
      <span className="text-lg md:text-xl font-bold mb-2" style={{color: stat.color}}>{stat.count}</span>
      <span className="text-[10px] md:text-xs font-medium text-gray-500 whitespace-nowrap">{stat.label}</span>
      {stat.note && <span className="mt-2 text-[10px] md:text-[11px] font-medium text-gray-500 whitespace-nowrap tabular-nums">{stat.note}</span>}
    </div>
  </div>
)

const GroupLabel = ({group}: {group: PubGroup}) => (
  <p className="text-[10px] md:text-[11px] font-bold text-gray-500 uppercase tracking-widest mb-8">
    {group.label}<span className="ml-6 text-gray-800 tabular-nums">{group.count}</span>
  </p>
)

export default function PubOverviewGrid({groups}: {groups: PubGroup[]}) {
  const [journals, ...rest] = groups
  return (
    <div className="flex flex-col gap-12 md:gap-16">
      <div>
        <GroupLabel group={journals}/>
        <div className="grid grid-cols-3 sm:grid-cols-4 xl:grid-cols-7 gap-8 md:gap-12">
          {journals.items.map((s) => <StatCell key={s.label} stat={s}/>)}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16">
        {rest.map((g) => (
          <div key={g.label} className="flex flex-col">
            <GroupLabel group={g}/>
            <div className="flex-1 grid grid-cols-2 gap-8 md:gap-12">
              {g.items.map((s) => <StatCell key={s.label} stat={s}/>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
