import { memo, useState, useEffect } from 'react'
import CountUp from '@/components/common/CountUp'
import { FilterPopover, SearchClear } from '@/components/common/FilterPopover'
import { toggleIn } from '@/components/common/filterUtils'
import { DIRECTOR_NAME_KO } from '@/data/director-common'
import {Link} from 'react-router-dom'
import {Home, School, Landmark, Building, Briefcase, ChevronDown, ChevronUp, Folder, TrendingUp, X, Search, CheckCircle} from 'lucide-react'
import bannerProjects from '@/assets/images/banner/projects.webp'
import bannerProjectsM from '@/assets/images/banner/projects-m.webp'
import { tieLastWord } from '@/utils/typography'

type Project = {
  titleEn: string
  titleKo: string
  period: string
  fundingAgency: string
  fundingAgencyKo?: string
  amount?: string
  type: 'government' | 'industry' | 'institution' | 'academic'
  language?: 'ko' | 'en'
  roles: {
    principalInvestigator?: string
    leadResearcher?: string | {name: string, lab: boolean}[]
    visitingResearcher?: string
    researchers?: (string | {name: string, lab: boolean})[]
  }
}

const typeConfig = {
  government: {
    icon: Landmark,
    label: 'Government',
    labelShort: 'Gov.',
    labelPlural: 'Government Projects',
    labelKo: '정부과제',
    color: 'bg-[#D6B14D]',
    bgColor: 'bg-[#FFF9E6]',
    borderColor: 'border-[#D6B14D]/30',
    textColor: 'text-[#9A7D1F]',
  },
  industry: {
    icon: Building,
    label: 'Industry',
    labelShort: 'Ind.',
    labelPlural: 'Industry Projects',
    labelKo: '산업체과제',
    color: 'bg-[#AC0E0E]',
    bgColor: 'bg-[#FFE4E9]',
    borderColor: 'border-[#FFBAC4]',
    textColor: 'text-[#AC0E0E]',
  },
  institution: {
    icon: School,
    label: 'Institutional',
    labelShort: 'Inst.',
    labelPlural: 'Institutional Projects',
    labelKo: '기관과제',
    color: 'bg-[#E8D688]',
    bgColor: 'bg-[#FFF9E6]',
    borderColor: 'border-[#E8D688]/40',
    textColor: 'text-[#B8962D]',
  },
  academic: {
    icon: Briefcase,
    label: 'Research',
    labelShort: 'Res.',
    labelPlural: 'Research Projects',
    labelKo: '연구과제',
    color: 'bg-[#E8889C]',
    bgColor: 'bg-[#FFE4E9]',
    borderColor: 'border-[#E8889C]/30',
    textColor: 'text-[#E8889C]',
  },
}

// Filter Modal Component
const FilterModal = ({
  filters,
  onChange,
}: {
  filters: { type: string[]; status: string[] }
  onChange: (key: 'type' | 'status', value: string) => void
}) => {
  const typeOptions = ['government', 'industry', 'institution', 'academic']
  const statusOptions = ['ongoing', 'completed']

  const typeFilterColors: Record<string, { bg: string; text: string }> = {
    government: { bg: '#D6B14D', text: '#FFFFFF' },
    industry: { bg: '#AC0E0E', text: '#FFFFFF' },
    institution: { bg: '#E8D688', text: '#9A7D1F' },
    academic: { bg: '#E8889C', text: '#FFFFFF' },
  }
  const statusFilterColors: Record<string, { bg: string; text: string }> = {
    ongoing: { bg: '#D6B14D', text: '#FFFFFF' },
    completed: { bg: '#6B6B6B', text: '#FFFFFF' },
  }

  return (
    <>

      {/* Type Filter */}
      <div className="flex flex-col gap-12">
        <h4 className="text-sm font-bold text-gray-500">Type</h4>
        <div className="flex flex-wrap gap-8">
          {typeOptions.map((type) => {
            const config = typeConfig[type as keyof typeof typeConfig]
            const isActive = filters.type.includes(type)
            const color = typeFilterColors[type]
            return (
              <button
                key={type}
                onClick={() => onChange('type', type)}
                className="flex items-center gap-6 px-10 md:px-12 py-6 md:py-8 rounded-lg text-sm font-medium transition-all border"
                style={isActive && color ? {
                  backgroundColor: color.bg,
                  borderColor: color.bg,
                  color: color.text,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                } : {
                  backgroundColor: 'white',
                  borderColor: '#f0f0f0',
                  color: '#7f8894'
                }}
              >
                <config.icon size={14} />
                {config.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-col gap-12">
        <h4 className="text-sm font-bold text-gray-500">Status</h4>
        <div className="flex flex-wrap gap-8">
          {statusOptions.map((status) => {
            const isActive = filters.status.includes(status)
            const color = statusFilterColors[status]
            return (
              <button
                key={status}
                onClick={() => onChange('status', status)}
                className="px-10 md:px-12 py-6 md:py-8 rounded-lg text-sm font-medium transition-all border"
                style={isActive && color ? {
                  backgroundColor: color.bg,
                  borderColor: color.bg,
                  color: color.text,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                } : {
                  backgroundColor: 'white',
                  borderColor: '#f0f0f0',
                  color: '#7f8894'
                }}
              >
                {status === 'ongoing' ? 'Ongoing' : 'Completed'}
              </button>
            )
          })}
        </div>
      </div>

    </>
  )
}

export const ProjectsTemplate = () => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [statsExpanded, setStatsExpanded] = useState(true)
  const [expandedYears, setExpandedYears] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<{ type: string[]; status: string[] }>({
    type: [],
    status: [],
  })

  const toggleYear = (year: string) => {
    const isMobile = window.innerWidth < 768
    if (isMobile) {
      setExpandedYears(prev => prev.has(year) ? new Set() : new Set([year]))
    } else {
      setExpandedYears(prev => {
        const next = new Set(prev)
        if (next.has(year)) next.delete(year)
        else next.add(year)
        return next
      })
    }
  }

  useEffect(() => {
    const baseUrl = import.meta.env.BASE_URL || '/'
    fetch(`${baseUrl}data/projects.json`)
      .then((res) => res.json())
      .then((data: Project[]) => {
        // 2025년 6월 14일 이후 시작된 프로젝트만 표시
        const cutoffDate = new Date('2025-06-14')
        
        const now = new Date()
        // 개시 7일 전부터 미리 노출
        const previewWindow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
        const filteredProjects = data.filter((p) => {
          const periodParts = p.period.split('–')
          const startDateStr = periodParts[0].trim()
          const startDate = new Date(startDateStr)
          // 시작이 7일보다 더 남았으면 숨김
          if (startDate > previewWindow) return false
          return startDate >= cutoffDate
        })
        setProjects(filteredProjects)
        setLoading(false)
        
        if (filteredProjects.length > 0) {
          const currentYear = new Date().getFullYear()
          setExpandedYears(new Set([String(currentYear), String(currentYear - 1), String(currentYear - 2)]))
        }
      })
      .catch((err) => {
        console.error('Failed to load projects:', err)
        setLoading(false)
      })
  }, [])

  // 검색어나 필터가 있을 때 검색 결과가 있는 모든 연도 펼침
  useEffect(() => {
    if (searchQuery.trim() || filters.type.length > 0 || filters.status.length > 0) {
      const yearsWithResults = [...new Set(filteredProjects.map(p => p.period.split('–')[0].trim().slice(0, 4)))]
      setExpandedYears(new Set(yearsWithResults))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, filters, projects])

  const handleFilterChange = (key: 'type' | 'status', value: string) => {
    setFilters((prev) => toggleIn(prev, key, value))
  }

  const handleFilterReset = () => {
    setFilters({ type: [], status: [] })
  }

  const getProjectStatus = (period: string): 'ongoing' | 'completed' => {
    const periodParts = period.split('–')
    const endDateStr = periodParts[1]?.trim() || periodParts[0].trim()
    const endDate = new Date(endDateStr)
    const today = new Date()
    return endDate >= today ? 'ongoing' : 'completed'
  }

  // 검색어·필터를 적용한 목록. 필터 팝업의 결과 수 미리보기에도 쓴다.
  const filterProjects = (filters: { type: string[]; status: string[] }) => projects.filter((p) => {
    if (filters.type.length > 0 && !filters.type.includes(p.type)) return false
    if (filters.status.length > 0) {
      const status = getProjectStatus(p.period)
      if (!filters.status.includes(status)) return false
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      const matchesTitle = p.titleEn.toLowerCase().includes(query) || p.titleKo.toLowerCase().includes(query)
      const matchesFunding = p.fundingAgency.toLowerCase().includes(query) || (p.fundingAgencyKo?.toLowerCase() || '').includes(query)
      const matchesPeriod = p.period.includes(query)
      if (!matchesTitle && !matchesFunding && !matchesPeriod) return false
    }
    return true
  })
  const filteredProjects = filterProjects(filters)

  const projectsByYear = filteredProjects.reduce((acc, project) => {
    const year = project.period.split('–')[0].trim().slice(0, 4)
    if (!acc[year]) acc[year] = []
    acc[year].push(project)
    return acc
  }, {} as Record<string, Project[]>)

  // 각 연도 그룹 내에서 시작일 내림차순 (최신이 위로)
  Object.keys(projectsByYear).forEach((year) => {
    projectsByYear[year].sort((a, b) => {
      const aStart = a.period.split('–')[0].trim()
      const bStart = b.period.split('–')[0].trim()
      return new Date(bStart).getTime() - new Date(aStart).getTime()
    })
  })

  const years = Object.keys(projectsByYear).sort((a, b) => parseInt(b) - parseInt(a))
  const currentYear = new Date().getFullYear().toString()
  const hasActiveFilters = searchQuery.trim() !== '' || filters.type.length > 0 || filters.status.length > 0
  // 필터 없을 때만 현재 연도 포함
  if (!hasActiveFilters && !years.includes(currentYear)) {
    years.unshift(currentYear)
  }

  const stats = {
    total: projects.length,
    ongoing: projects.filter(p => getProjectStatus(p.period) === 'ongoing').length,
    completed: projects.filter(p => getProjectStatus(p.period) === 'completed').length,
    government: projects.filter(p => p.type === 'government').length,
    industry: projects.filter(p => p.type === 'industry').length,
    institution: projects.filter(p => p.type === 'institution').length,
    academic: projects.filter(p => p.type === 'academic').length,
  }

  return (
    <div className="flex flex-col bg-white">
      {/* Banner */}
      <div className="relative w-full h-[clamp(190px,26vw,440px)] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center md:hidden"
          style={{ backgroundImage: `url(${bannerProjectsM})`, backgroundPosition: '50% 30%' }}
        />
        <div
          data-pan className="absolute inset-0 hidden md:block bg-cover bg-center md:scale-105 transition-transform duration-[2000ms]"
          style={{ backgroundImage: `url(${bannerProjects})`, backgroundPosition: '50% 20%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/42 via-black/22 to-black/10" />
        <div className="absolute inset-0" style={{background: 'radial-gradient(ellipse 55% 70% at 50% 50%, rgba(0,0,0,0.34) 0%, transparent 70%)'}} />
        <div className="absolute inset-0" style={{backgroundColor: 'rgba(214, 177, 77, 0.08)'}} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#D6B14D]/50 to-transparent" />
        <div className="absolute bottom-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        <div className="absolute top-1/4 right-[15%] w-32 h-32 rounded-full bg-[#D6B14D]/10 blur-3xl animate-pulse" />
        <div className="absolute bottom-1/3 left-[10%] w-24 h-24 rounded-full bg-primary/10 blur-2xl animate-pulse delay-1000" />

        <div className="relative h-full flex flex-col items-center justify-center px-20">
          <div className="flex items-center gap-8 mb-16 md:mb-20">
            <div className="w-8 md:w-12 h-px bg-gradient-to-r from-transparent to-[#D6B14D]/80" />
            <span className="text-[#FFEB99] text-[10px] md:text-xs font-semibold tracking-[0.3em] uppercase [text-shadow:0_1px_10px_rgba(0,0,0,0.6)]">
              Research
            </span>
            <div className="w-8 md:w-12 h-px bg-gradient-to-l from-transparent to-[#D6B14D]/80" />
          </div>
          
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white text-center tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] mb-16 md:mb-20">
            Projects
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
            <Link to="/" aria-label="Home" className="p-6 -m-6 text-gray-500 hover:text-gray-800 transition-all duration-300 hover:scale-110">
              <Home size={16}/>
            </Link>
            <span className="text-gray-200">—</span>
            <span className="text-sm text-gray-500 font-medium">Research</span>
            <span className="text-gray-200">—</span>
            <span className="text-sm text-primary font-semibold">Projects</span>
          </div>
        </div>
      </div>

      {/* Content */}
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
                <Folder className="size-20 md:size-24 mb-6" style={{color: '#D6B14D'}} />
                <span className="text-3xl md:text-4xl font-bold mb-4 transition-all duration-300" style={{color: '#9A7D1F'}}><CountUp value={stats.total}/></span>
                <span className="text-sm font-medium text-gray-600">Total</span>
              </div>
            </div>

            {/* Funding Source */}
            <p className="text-[10px] md:text-[11px] font-bold text-gray-500 uppercase tracking-widest -mb-8 md:-mb-12">Funding Source</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-[#D6B14D]/40 hover:shadow-lg hover:shadow-[#D6B14D]/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-[#D6B14D]/60 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <Landmark className="size-16 md:size-20 mb-6" style={{color: '#D6B14D'}} />
                  <span className="text-2xl md:text-3xl font-bold mb-4 transition-all duration-300" style={{color: '#D6B14D'}}><CountUp value={stats.government}/></span>
                  <span className="text-sm font-medium text-gray-600">Government</span>
                </div>
              </div>
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-[#AC0E0E]/30 hover:shadow-lg hover:shadow-[#AC0E0E]/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-[#AC0E0E]/60 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <Building className="size-16 md:size-20 mb-6" style={{color: '#AC0E0E'}} />
                  <span className="text-2xl md:text-3xl font-bold mb-4 transition-all duration-300" style={{color: '#AC0E0E'}}><CountUp value={stats.industry}/></span>
                  <span className="text-sm font-medium text-gray-600">Industry</span>
                </div>
              </div>
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-[#E8D688]/50 hover:shadow-lg hover:shadow-[#E8D688]/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-[#E8D688]/80 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <School className="size-16 md:size-20 mb-6" style={{color: '#E8D688'}} />
                  <span className="text-2xl md:text-3xl font-bold mb-4 transition-all duration-300" style={{color: '#E8D688'}}><CountUp value={stats.institution}/></span>
                  <span className="text-sm font-medium text-gray-600">Institutional</span>
                </div>
              </div>
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-[#E8889C]/50 hover:shadow-lg hover:shadow-[#E8889C]/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-[#E8889C]/80 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <Briefcase className="size-16 md:size-20 mb-6" style={{color: '#E8889C'}} />
                  <span className="text-2xl md:text-3xl font-bold mb-4 transition-all duration-300" style={{color: '#E8889C'}}><CountUp value={stats.academic}/></span>
                  <span className="text-sm font-medium text-gray-600">Research</span>
                </div>
              </div>
            </div>

            {/* Status */}
            <p className="text-[10px] md:text-[11px] font-bold text-gray-500 uppercase tracking-widest -mb-8 md:-mb-12">Status</p>
            <div className="grid grid-cols-2 gap-8 md:gap-12">
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-gray-400/40 hover:shadow-lg hover:shadow-gray-400/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-gray-400/60 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <TrendingUp className="size-16 md:size-20 mb-6 text-gray-600" />
                  <span className="text-2xl md:text-3xl font-bold mb-4 text-gray-900 transition-all duration-300"><CountUp value={stats.ongoing}/></span>
                  <span className="text-sm font-medium text-gray-600">Ongoing</span>
                </div>
              </div>
              <div className="group relative bg-white border border-gray-100 rounded-2xl p-16 md:p-20 hover:border-gray-300/50 hover:shadow-lg hover:shadow-gray-300/10 transition-all duration-300">
                <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-gray-300/60 to-transparent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="flex flex-col items-center text-center">
                  <CheckCircle className="size-16 md:size-20 mb-6 text-gray-500" />
                  <span className="text-2xl md:text-3xl font-bold mb-4 text-gray-500 transition-all duration-300"><CountUp value={stats.completed}/></span>
                  <span className="text-sm font-medium text-gray-500">Completed</span>
                </div>
              </div>
            </div>
            </div>
            )}
          </section>

          {/* Filter & Search - Matching Publications Style Exactly */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-12 md:gap-20 relative z-30">
            <FilterPopover
              applied={filters}
              onApply={setFilters}
              countFor={(f) => filterProjects(f).length}
            >
              {(draft, toggle) => <FilterModal filters={draft} onChange={toggle} />}
            </FilterPopover>

            <div className="flex-1 flex items-center px-12 md:px-16 py-12 md:py-16 bg-white border border-gray-100 rounded-xl focus-within:border-primary transition-colors">
              <input
                type="text"
                placeholder="Search by title, funding agency..."
                className="flex-1 text-sm md:text-base text-gray-700 outline-none min-w-0"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                  }
                }}
              />
              <SearchClear value={searchQuery} onClear={() => setSearchQuery('')} />
              <Search className="size-16 md:size-20 text-gray-500 shrink-0 ml-8" />
            </div>
            <div className="px-12 md:px-16 py-12 md:py-16 bg-gray-50 border border-gray-100 rounded-xl text-sm md:text-base font-medium text-gray-500 text-center shrink-0">
              {filteredProjects.length} of {projects.length}
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-8 -mt-8">
              {filters.type.map((type) => {
                const config = typeConfig[type as keyof typeof typeConfig]
                return (
                  <span
                    key={type}
                    className={`flex items-center gap-6 px-12 py-6 ${config.bgColor} ${config.textColor} text-sm font-medium rounded-full`}
                  >
                    {config.label}
                    <button onClick={() => handleFilterChange('type', type)} className="hover:opacity-70">
                      <X size={14} />
                    </button>
                  </span>
                )
              })}
              {filters.status.map((status) => (
                <span
                  key={status}
                  className={`flex items-center gap-6 px-12 py-6 text-sm font-medium rounded-full ${
                    status === 'ongoing' ? 'bg-[#FFF3CC] text-[#B8962D]' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {status === 'ongoing' ? 'Ongoing' : 'Completed'}
                  <button onClick={() => handleFilterChange('status', status)} className="hover:opacity-70">
                    <X size={14} />
                  </button>
                </span>
              ))}
              <button
                onClick={handleFilterReset}
                className="text-sm text-gray-500 hover:text-gray-600 transition-colors"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Projects by Year */}
          <div className="flex flex-col gap-12 md:gap-20">
            {loading ? (
              <div className="flex flex-col gap-16">
                {/* Centered Spinner */}
                <div className="flex items-center justify-center py-32">
                  <div className="relative">
                    <div className="w-40 h-40 rounded-full border-3 border-gray-200" />
                    <div className="absolute top-0 left-0 w-40 h-40 rounded-full border-3 border-transparent border-t-[#D6B14D] animate-spin" />
                  </div>
                </div>
                <div className="border border-gray-100 rounded-2xl overflow-hidden">
                  {/* Skeleton Loading - 3 year rows */}
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="bg-gray-50 px-20 md:px-32 py-16 md:py-24 border-b border-gray-100 last:border-b-0 animate-pulse">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-12 md:gap-16">
                          <div className="h-28 md:h-32 w-64 md:w-80 bg-gray-200 rounded" />
                          <div className="flex gap-6">
                            <div className="h-20 w-32 bg-gray-200 rounded-full" />
                            <div className="h-20 w-32 bg-gray-200 rounded-full" />
                            <div className="h-20 w-32 bg-gray-200 rounded-full" />
                          </div>
                        </div>
                        <div className="h-20 w-20 bg-gray-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : years.length === 0 ? (
              <div className="text-center py-40 bg-gray-50 rounded-2xl">
                <p className="text-gray-500">No projects found.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-16 md:gap-24">
                {years.map((year) => {
                  const yearProjects = projectsByYear[year] || []
                  const isCurrentYear = year === currentYear
                  const isExpanded = expandedYears.has(year)
                  
                  // 필터 있을 때 빈 연도 숨김
                  if (yearProjects.length === 0 && hasActiveFilters) return null
                  
                  // Type별 개수 계산
                  const yearStats = {
                    government: yearProjects.filter(p => p.type === 'government').length,
                    industry: yearProjects.filter(p => p.type === 'industry').length,
                    institution: yearProjects.filter(p => p.type === 'institution').length,
                    academic: yearProjects.filter(p => p.type === 'academic').length,
                  }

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
                        <div className="flex items-center gap-12 md:gap-[16px] flex-wrap">
                          <span className={`text-lg md:text-[21px] font-bold ${isCurrentYear ? 'fbar-year text-[#9A7D1F]' : 'text-gray-800'}`}>{year}</span>
                          {/* White badge with counts - PC: Full name with "Project" */}
                          <span className="hidden sm:inline-flex px-10 md:px-12 py-4 md:py-5 bg-white rounded-full text-[10px] md:text-xs font-medium shadow-sm">
                            <span className="font-bold" style={{color: '#D6B14D'}}>{yearStats.government}</span>
                            <span className="text-gray-500">&nbsp;Government {yearStats.government === 1 ? 'Project' : 'Projects'}</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#AC0E0E'}}>{yearStats.industry}</span>
                            <span className="text-gray-500">&nbsp;Industry {yearStats.industry === 1 ? 'Project' : 'Projects'}</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#E8D688'}}>{yearStats.institution}</span>
                            <span className="text-gray-500">&nbsp;Institutional {yearStats.institution === 1 ? 'Project' : 'Projects'}</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#E8889C'}}>{yearStats.academic}</span>
                            <span className="text-gray-500">&nbsp;Research {yearStats.academic === 1 ? 'Project' : 'Projects'}</span>
                          </span>
                          {/* Mobile: 1-line format with abbreviations */}
                          <span className="sm:hidden inline-flex px-8 py-4 bg-white rounded-full text-[10px] md:text-[11px] font-medium shadow-sm">
                            <span className="font-bold" style={{color: '#D6B14D'}}>{yearStats.government}</span>
                            <span className="text-gray-500">&nbsp;Gov.</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#AC0E0E'}}>{yearStats.industry}</span>
                            <span className="text-gray-500">&nbsp;Ind.</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#E8D688'}}>{yearStats.institution}</span>
                            <span className="text-gray-500">&nbsp;Inst.</span>
                            <span className="text-gray-300">&nbsp;·&nbsp;</span>
                            <span className="font-bold" style={{color: '#E8889C'}}>{yearStats.academic}</span>
                            <span className="text-gray-500">&nbsp;Res.</span>
                          </span>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-16 h-16 md:w-[20px] md:h-[20px] text-gray-500 flex-shrink-0" />
                        ) : (
                          <ChevronDown className="w-16 h-16 md:w-[20px] md:h-[20px] text-gray-500 flex-shrink-0" />
                        )}
                      </button>
                      
                      {isExpanded && (
                        <div className="flex flex-col soft-in">
                          {yearProjects.length === 0 ? (
                            <div className="p-32 md:p-40 text-center bg-white border-t border-gray-100">
                              <p className="text-sm md:text-base text-gray-500">아직 등록된 프로젝트가 없습니다.</p>
                            </div>
                          ) : yearProjects.map((project, idx) => {
                            const config = typeConfig[project.type]
                            const Icon = config?.icon || Briefcase
                            const status = getProjectStatus(project.period)
                            
                            const typeColors: Record<string, string> = {
                              government: 'bg-[#D6B14D]',
                              industry: 'bg-[#AC0E0E]',
                              institution: 'bg-[#E8D688]',
                              academic: 'bg-[#E8889C]',
                            }
                            
                            const typeTextColors: Record<string, string> = {
                              government: 'text-white',
                              industry: 'text-white',
                              institution: 'text-white',
                              academic: 'text-white',
                            }
                            
                            // Filter researchers - handle both string[] and {name, lab}[] formats, show only lab members
                            const filteredResearchers = (project.roles.researchers || [])
                              .filter((r: any) => {
                                const name = typeof r === 'string' ? r : r?.name
                                const isLab = typeof r === 'string' ? true : r?.lab !== false
                                return name && isLab && name !== project.roles.principalInvestigator
                              })
                              .map((r: any) => typeof r === 'string' ? r : r.name) as string[]
                            
                            // Handle leadResearcher - can be string or array of {name, lab}
                            const leadResearcherNames: string[] = (() => {
                              const lr = project.roles.leadResearcher
                              if (!lr) return []
                              if (typeof lr === 'string') return lr.split(', ')
                              if (Array.isArray(lr)) return lr.filter((r: any) => r.lab !== false).map((r: any) => r.name)
                              return []
                            })()
                            
                            return (
                              <div key={idx} className="relative bg-white border-t border-gray-100 hover:bg-gray-50/50 transition-all overflow-hidden">
                                {/* Mobile: Full-width top bar - solid color with Type | Role format */}
                                <div className="md:hidden flex items-center justify-between px-12 py-8 border-b border-gray-50" style={{
                                  background: project.type === 'government' ? '#D6B14D' :
                                    project.type === 'industry' ? '#AC0E0E' :
                                    project.type === 'institution' ? '#E8D688' :
                                    project.type === 'academic' ? '#E8889C' :
                                    '#6B7280'
                                }}>
                                  <div className="flex items-center gap-8">
                                    {/* Type | Role Label */}
                                    <span className="text-[10px] md:text-[11px] font-bold tracking-wide text-white">
                                      {config?.label || project.type}
                                    </span>
                                  </div>
                                  {/* Right side: Status badge */}
                                  <span className={`px-8 py-3 rounded text-[10px] md:text-[11px] font-bold ${
                                    status === 'ongoing' ? 'bg-white/90 text-[#D6B14D]' : 'bg-white/70 text-gray-500'
                                  }`}>
                                    {status === 'ongoing' ? 'Ongoing' : 'Completed'}
                                  </span>
                                </div>
                                
                                <div className="p-16 md:p-24">
                                <div className="flex flex-row items-start gap-12 md:gap-20">
                                  {/* Left: Type Badge - 3-tier design as in Publications; 84px wide so "Government"·"Institutional" keep side padding */}
                                  <div className="hidden md:flex flex-col items-center shrink-0 w-84">
                                    <div className="w-full rounded-lg overflow-hidden shadow-sm border border-gray-100">
                                      {/* Top part - Icon with type-matching border and white background */}
                                      <div className={`w-full py-6 flex items-center justify-center bg-white border-b ${
                                        project.type === 'government' ? 'border-[#D6B14D]/30' :
                                        project.type === 'industry' ? 'border-[#AC0E0E]/30' :
                                        project.type === 'institution' ? 'border-[#E8D688]/50' :
                                        project.type === 'academic' ? 'border-[#E8889C]/30' : 'border-gray-200'
                                      }`}>
                                        <Icon size={16} className={`${
                                          project.type === 'government' ? 'text-[#D6B14D]' :
                                          project.type === 'industry' ? 'text-[#AC0E0E]' :
                                          project.type === 'institution' ? 'text-[#B8962D]' :
                                          project.type === 'academic' ? 'text-[#E8889C]' : 'text-gray-500'
                                        }`} />
                                      </div>
                                      {/* Middle part - colored background with type label */}
                                      <div className={`w-full py-6 text-center ${
                                        project.type === 'government' ? 'bg-[#D6B14D]' :
                                        project.type === 'industry' ? 'bg-[#AC0E0E]' :
                                        project.type === 'institution' ? 'bg-[#E8D688]' :
                                        project.type === 'academic' ? 'bg-[#E8889C]' : 'bg-gray-300'
                                      }`}>
                                        <span className="inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold tracking-wide text-white">
                                          {config?.label || project.type}
                                        </span>
                                      </div>
                                    </div>
                                    {/* Bottom part - Status badge */}
                                    <div className={`w-full mt-4 py-4 text-center rounded-md ${
                                      status === 'ongoing' ? 'bg-[#FFF9E6] border border-[#FFEB99]' : 'bg-gray-50 border border-gray-200'
                                    }`}>
                                      <span className={`inline-block align-middle leading-tight text-[10px] md:text-[11px] font-bold ${
                                        status === 'ongoing' ? 'text-[#D6B14D]' : 'text-gray-500'
                                      }`}>
                                        {status === 'ongoing' ? 'Ongoing' : 'Completed'}
                                      </span>
                                    </div>
                                  </div>
                                  
                                  <div className="flex-1 min-w-0">
                                    {/* Title + Period (1024px 이상: 기간을 오른쪽에. 그보다 좁으면 제목이 너무 일찍 줄바꿈되므로 발주처 아래에 둔다) */}
                                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8 lg:gap-16">
                                      <div className="flex-1 min-w-0">
                                        <p className="text-base md:text-md font-bold text-gray-900 leading-snug whitespace-pre-line title-measure">{tieLastWord(project.titleKo)}</p>
                                        <p className="text-sm text-gray-600 mt-4 leading-relaxed whitespace-pre-line title-measure">{tieLastWord(project.titleEn)}</p>
                                      </div>
                                      {/* Period Badge - white background, right aligned */}
                                      <span className="hidden lg:inline-flex date-badge">
                                        {project.period}
                                      </span>
                                    </div>
                                    
                                    {/* Funding Agency */}
                                    <div className="flex flex-wrap items-center gap-8 mt-8">
                                      <p className="text-sm text-gray-700 font-bold whitespace-pre-line">
                                        {project.language === 'ko' && project.fundingAgencyKo ? project.fundingAgencyKo : project.fundingAgency}
                                      </p>
                                    </div>
                                    
                                    {/* Mobile: Date below FundingAgency - same as Publications */}
                                    <p className="lg:hidden mt-4 inline-flex self-start date-badge">
                                      {project.period}
                                    </p>
                                    
                                    {/* Roles - only show non-empty roles */}
                                    {(project.roles.principalInvestigator || leadResearcherNames.length > 0 || project.roles.visitingResearcher || filteredResearchers.length > 0) && (
                                      <div className="mt-12 pt-12 border-t border-gray-100">
                                        <div className="flex flex-col gap-6">
                                          {/* Principal Investigator - only show if exists */}
                                          {project.roles.principalInvestigator === DIRECTOR_NAME_KO && (
                                            <div className="flex items-center gap-6">
                                              <span className="shrink-0 px-8 py-3 bg-gray-900 text-white text-[10px] md:text-[11px] font-bold rounded-md">
                                                Principal Investigator
                                              </span>
                                              <span className="shrink-0 px-8 py-3 bg-gray-100 text-gray-700 text-[10px] md:text-[11px] font-bold rounded-md">
                                                {project.roles.principalInvestigator}
                                              </span>
                                            </div>
                                          )}
                                          
                                          {/* Lead Researcher - only show lab members */}
                                          {leadResearcherNames.length > 0 && (
                                            <div className="flex items-center gap-6 flex-wrap">
                                              <span className="shrink-0 px-8 py-3 bg-gray-700 text-white text-[10px] md:text-[11px] font-bold rounded-md">
                                                Lead Researcher
                                              </span>
                                              {leadResearcherNames.map((name, ni) => (
                                                <span key={ni} className="shrink-0 px-8 py-3 bg-gray-100 text-gray-700 text-[10px] md:text-[11px] font-bold rounded-md">
                                                  {name}
                                                </span>
                                              ))}
                                            </div>
                                          )}

                                          {/* Visiting Researcher - only show if exists */}
                                          {project.roles.visitingResearcher && (
                                            <div className="flex items-center gap-6">
                                              <span className="shrink-0 px-8 py-3 bg-gray-600 text-white text-[10px] md:text-[11px] font-bold rounded-md">
                                                Visiting Researcher
                                              </span>
                                              <span className="shrink-0 px-8 py-3 bg-gray-100 text-gray-700 text-[10px] md:text-[11px] font-bold rounded-md">
                                                {project.roles.visitingResearcher}
                                              </span>
                                            </div>
                                          )}
                                          
                                          {/* Researchers - only show if non-empty filtered list */}
                                          {filteredResearchers.length > 0 && (
                                            <div className="flex items-center gap-6 flex-wrap">
                                              <span className="shrink-0 px-8 py-3 bg-gray-500 text-white text-[10px] md:text-[11px] font-bold rounded-md">
                                                Researcher
                                              </span>
                                              {filteredResearchers.map((r, ri) => (
                                                <span key={ri} className="shrink-0 px-8 py-3 bg-gray-100 text-gray-700 text-[10px] md:text-[11px] font-bold rounded-md">
                                                  {r}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    )}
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
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default memo(ProjectsTemplate)
