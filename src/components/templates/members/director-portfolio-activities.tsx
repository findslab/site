import { DirectorCardBody } from './director-card'
import CountUp from '@/components/common/CountUp'
import { memo, useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Home, ChevronDown, ChevronUp, User, Activity, BookOpen, X, Search } from 'lucide-react'
import { Medal, Trophy } from '@/components/common/Pictograms'
import type { AcademicActivitiesData, Mentee, HonorsData } from '@/types/data'
import { useStoreModal } from '@/store/modal'
import { pubIndexStats } from '@/data/director-common'

// Image Imports
import { BannerImage } from '@/components/common/BannerImage'

const formatHonorDate = (dateStr: string): string => {
  const monthMap: Record<string, string> = {
    'Jan': '01', 'Feb': '02', 'Mar': '03', 'Apr': '04', 'May': '05', 'Jun': '06',
    'Jul': '07', 'Aug': '08', 'Sep': '09', 'Oct': '10', 'Nov': '11', 'Dec': '12'
  }
  const parts = dateStr.split(' ')
  if (parts.length === 2) {
    const month = monthMap[parts[0]] || '00'
    const day = parts[1].padStart(2, '0')
    return `${month}-${day}`
  }
  return dateStr
}

import logoCaptima from '@/assets/images/logos/captima.webp'
import logoKfac from '@/assets/images/logos/kfac.webp'
import logoMensa from '@/assets/images/logos/mensa.svg'
import logoField from '@/assets/images/logos/field.webp'
import logoFba from '@/assets/images/logos/fba.webp'
import logoDading from '@/assets/images/logos/dading.webp'
import logoDam from '@/assets/images/logos/dam.webp'
import { ClubCards } from './director-club-cards'
import { maxCardShift } from '@/utils/stickyCard'
import { keepDotGroup } from '@/utils/typography'
import { loadData, loadPubs } from '@/utils/loadData'

// affiliations imported from @/data/director-common.ts

// 교내 활동: 학교 소속 동아리 (DAM 지도교수, CAPTIMA·KFAC 회원)
const onCampusActivities = [
  {
    name: 'DAM',
    logo: logoDam,
    fullName: 'Data Analytics & Management',
    fullNameKo: '가천대학교 빅데이터경영전공 학술동아리',
    generation: '',
    membership: [
      {role: 'Founder', period: '2026-09 – Present'},
      {role: 'Faculty Advisor', period: '2026-09 – Present'},
    ],
    leadership: [],
    url: '#',
    instagram: 'https://www.instagram.com/gcu_dam/'
  },
  {
    name: 'CAPTIMA',
    logo: logoCaptima,
    fullName: 'Computer Applications for Optima',
    fullNameKo: '경희대학교 산업경영공학과 컴퓨터학술동아리',
    generation: '27th Generation',
    membership: [
      {role: 'Member', period: '2013-03 – 2018-02'},
      {role: 'Alumni', period: '2018-03 – Present'},
    ],
    leadership: [
      {role: 'President', period: '2015-06 – 2015-12'},
      {role: 'Vice President', period: '2013-12 – 2014-08'},
    ],
    url: '#',
    instagram: 'https://www.instagram.com/captima_official/'
  },
  {
    name: 'KFAC',
    logo: logoKfac,
    fullName: 'KAIST Financial Analysis Club',
    fullNameKo: 'KAIST 금융분석학회',
    generation: '25th Generation',
    membership: [
      {role: 'Member', period: '2018-03 – 2019-02'},
      {role: 'Alumni', period: '2019-03 – Present'},
    ],
    leadership: [
      {role: 'Acting President', period: '2021-03 – 2021-08'},
      {role: 'Session Leader', period: '2018-09 – 2019-02'},
    ],
    url: '#',
    instagram: 'https://www.instagram.com/kaist_kfac/'
  },
]

// 교외 활동: 학교 밖 단체·연합동아리·연합 학회 (Mensa Korea, FIELD, FBA)
const activities = [
  {
    name: 'Mensa Korea',
    hidden: false,
    logo: logoMensa,
    fullName: 'The High IQ Society',
    fullNameKo: '멘사코리아',
    generation: '',
    membership: [
      {role: 'Lifetime Member', period: '2019-01 – Present'},
    ],
    leadership: [],
    url: 'https://mensa.kr/',
    instagram: ''
  },
  {
    name: 'FIELD',
    logo: logoField,
    fullName: 'Future Industrial Engineering Leaders and Dreamers',
    fullNameKo: '전국대학생산업공학도 모임',
    generation: '11th - 16th Generation',
    membership: [
      {role: 'Member', period: '2019-03 – 2024-12'},
      {role: 'Alumni', period: '2020-01 – Present'},
    ],
    leadership: [],
    url: '#',
    instagram: 'https://www.instagram.com/iefield/'
  },
  {
    name: 'FBA',
    hidden: false,
    logo: logoFba,
    fullName: 'FBA Quantitative Research Group',
    fullNameKo: '',
    generation: '12th Generation',
    membership: [
      {role: 'Member', period: '2022-01 – 2022-12'},
      {role: 'Alumni', period: '2023-01 – Present'},
    ],
    leadership: [],
    url: '#'
  },
  {
    name: 'DadingCoding',
    hidden: true,
    logo: logoDading,
    fullName: '',
    fullNameKo: '대딩코딩',
    generation: '6th Generation',
    membership: [
      {role: 'Member', period: '2024-02 – 2024-07'},
      {role: 'Alumni', period: '2024-08 – Present'},
    ],
    leadership: [],
    url: '#'
  },
]

// Mentee 타입 with id
type MenteeWithId = Mentee & { id: string }

// 연도별 멘티 그룹
type MenteesByYear = {
  [year: string]: MenteeWithId[]
}

// Helper function to get school info for a specific year based on schoolHistory
const getSchoolInfoForYear = (mentee: MenteeWithId, year: string | null): { university: string; department: string } => {
  if (!mentee.schoolHistory || mentee.schoolHistory.length === 0 || !year || year === 'all') {
    return { university: mentee.university, department: mentee.department }
  }
  
  const yearNum = parseInt(year.split('-')[0])
  
  for (const entry of mentee.schoolHistory) {
    const startYear = parseInt(entry.yearRange[0])
    const endYear = entry.yearRange[1] === '9999' ? 9999 : parseInt(entry.yearRange[1])
    
    if (yearNum >= startYear && yearNum <= endYear) {
      return { university: entry.university, department: entry.department }
    }
  }
  
  // Default to base school info if no matching history found
  return { university: mentee.university, department: mentee.department }
}


export const MembersDirectorPortfolioActivitiesTemplate = () => {
  const [activitiesData, setActivitiesData] = useState<AcademicActivitiesData | null>(null)
  const [showAllJournals, setShowAllJournals] = useState(false)
  const [showAllConferences, setShowAllConferences] = useState(false)
  const [loading, setLoading] = useState(true)
  const [mentees, setMentees] = useState<MenteeWithId[]>([])
  // 가장 최근 참여 연도(배지 강조). 새 연도의 멘티를 추가하면 강조도 저절로 넘어간다.
  const latestMenteeYear = useMemo(() => mentees.reduce((latest, mentee) => mentee.participationYears.reduce((max: string, py) => {
    const year = typeof py === 'string' ? py : py.year
    return year > max ? year : max
  }, latest), ''), [mentees])
  const [selectedMentoringYear, setSelectedMentoringYear] = useState<string>('all')
  const [selectedUniversity, setSelectedUniversity] = useState<string>('all')
  const [menteeSearchTerm, setMenteeSearchTerm] = useState('')
  const [programTooltip, setProgramTooltip] = useState<{name: string, org: string, x: number, y: number} | null>(null)

  useEffect(() => {
    if (!programTooltip) return
    const dismiss = () => setProgramTooltip(null)
    window.addEventListener('scroll', dismiss, true)
    window.addEventListener('touchstart', dismiss, true)
    return () => {
      window.removeEventListener('scroll', dismiss, true)
      window.removeEventListener('touchstart', dismiss, true)
    }
  }, [programTooltip])

  const parseProgramInfo = useCallback((program: string) => {
    const map: Record<string, {name: string, org: string}> = {
      '경희대학교 공학교육혁신센터 1인 1멘토 평생멘토링 프로그램': {name: '1인1멘토 평생멘토링 프로그램', org: '경희대학교 공학교육혁신센터'},
      '경희대학교 교수학습개발원 Learning Step-Up 튜터링 프로그램': {name: 'Learning Step-Up 튜터링 프로그램', org: '경희대학교 교수학습개발원'},
      '경희대학교 후마니타스칼리지 신입생세미나 프로그램': {name: '신입생세미나 프로그램', org: '경희대학교 후마니타스칼리지'},
      '자체 멘토링 프로그램': {name: '자체 멘토링 프로그램', org: ''},
      'JL Creatives & Contents 멘토링 프로그램': {name: 'JL Creatives & Contents 멘토링 프로그램', org: 'JL Creatives & Contents'},
    }
    return map[program] || {name: program, org: ''}
  }, [])
  const [emailCopied, setEmailCopied] = useState(false)
  const [honorsData, setHonorsData] = useState<HonorsData | null>(null)

  // Sort honors items by date descending (same as About > Honors page)
  const sortHonorItems = <T extends { date?: string }>(items: T[]): T[] => {
    const monthOrder: Record<string, number> = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12, January: 1, February: 2, March: 3, April: 4, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 }
    return [...items].sort((a, b) => {
      const aMonth = monthOrder[a.date?.split(' ')[0] || ''] || 0
      const aDay = parseInt(a.date?.split(' ')[1] || '0')
      const bMonth = monthOrder[b.date?.split(' ')[0] || ''] || 0
      const bDay = parseInt(b.date?.split(' ')[1] || '0')
      return bMonth !== aMonth ? bMonth - aMonth : bDay - aDay
    })
  }

  // 수상 연도는 모두 펼쳐 둔다. 해가 바뀌어도 새 연도가 접힌 채 나오지 않게 내년까지 만들어 둔다.
  const [expandedYears, setExpandedYears] = useState<Set<string>>(() => new Set(Array.from({length: new Date().getFullYear() - 2013 + 2}, (_, i) => String(2013 + i))))
  const [expandedSections, setExpandedSections] = useState<{[key: string]: boolean}>({
    onCampus: true,
    honorsAwards: true,
    awardsHonors: true,
    academicService: true,
    activities: true,
    collaborationNetwork: true,
    mentoringProgram: true,
  })
  const {showModal} = useStoreModal()

  // Sticky profile card refs and state
  const profileCardRef = useRef<HTMLDivElement>(null)
  const contentSectionRef = useRef<HTMLElement>(null)
  const [profileTop, setProfileTop] = useState(0)
  const [mobileTabOpen, setMobileTabOpen] = useState(false)
  
  // Sticky profile card effect
  useEffect(() => {
    const handleScroll = () => {
      if (!profileCardRef.current || !contentSectionRef.current) return
      if (window.innerWidth < 1024) return
      
      const section = contentSectionRef.current
      const card = profileCardRef.current
      const sectionRect = section.getBoundingClientRect()
      const cardHeight = card.offsetHeight
      const navHeight = 16
      const topOffset = navHeight + 16 // Below nav + small padding
      const bottomPadding = 32
      
      if (sectionRect.top <= topOffset) {
        if (sectionRect.bottom <= cardHeight + topOffset + bottomPadding) {
          setProfileTop(maxCardShift(card))
        } else {
          setProfileTop(Math.min(topOffset - sectionRect.top, maxCardShift(card)))
        }
      } else {
        setProfileTop(0)
      }
    }
    
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    handleScroll()
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [])

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({...prev, [section]: !prev[section]}))
  }

  const toggleYear = (year: string) => {
    setExpandedYears(prev => {
      const newSet = new Set(prev)
      if (newSet.has(year)) {
        newSet.delete(year)
      } else {
        newSet.add(year)
      }
      return newSet
    })
  }

  const directorEmail = 'ischoi@gachon.ac.kr'

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(directorEmail)
    setEmailCopied(true)
    setTimeout(() => setEmailCopied(false), 2000)
  }

  useEffect(() => {
    // Load academic activities data
    loadData('academicactivities.json')
      .then((data: AcademicActivitiesData) => {
        setActivitiesData(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Failed to load academic activities data:', err)
        setLoading(false)
      })

    // Load mentees data
    loadData('mentees.json')
      .then((data: { [id: string]: Mentee }) => {
        const menteesList = Object.entries(data).map(([id, mentee]) => ({
          id,
          ...mentee,
        }))
        setMentees(menteesList)
      })
      .catch((err) => {
        console.error('Failed to load mentees data:', err)
      })

    // Load honors data
    loadData('honors.json')
      .then((data: HonorsData) => {
        // Filter to show only items where director is a winner
        const filteredData: HonorsData = {}
        Object.keys(data).forEach((year) => {
          const items = data[year].filter((item) => 
            item.winners?.some((w: {name: string}) => w.name.includes('최인수') || w.name.toLowerCase().includes('insu'))
          )
          if (items.length > 0) {
            filteredData[year] = items
          }
        })
        setHonorsData(filteredData)
      })
      .catch((err) => {
        console.error('Failed to load honors data:', err)
        setHonorsData({})
      })
  }, [])

  // 연도별 멘티 그룹화
  const menteesByYear = useMemo(() => {
    const grouped: MenteesByYear = {}
    mentees.forEach((mentee) => {
      mentee.participationYears.forEach((py) => {
        const year = typeof py === 'string' ? py : py.year
        if (!grouped[year]) grouped[year] = []
        grouped[year].push(mentee)
      })
    })
    return grouped
  }, [mentees])

  // 연도 목록 (최신순 - 연도만, 학기 제외)
  const mentoringYears = useMemo(() => {
    const yearsSet = new Set<string>()
    Object.keys(menteesByYear).forEach((key) => {
      // Extract year only (e.g., "2015-1" -> "2015", "2015" -> "2015")
      const yearOnly = key.split('-')[0]
      yearsSet.add(yearOnly)
    })
    return Array.from(yearsSet).sort((a, b) => Number(b) - Number(a))
  }, [menteesByYear])

  // 연도별 멘티 수 계산 (해당 연도만)
  const getMenteeCountByYear = useCallback((year: string) => {
    const uniqueMentees = new Set<string>()
    Object.keys(menteesByYear).forEach((key) => {
      if (key === year || key.startsWith(year + '-')) {
        menteesByYear[key].forEach((m) => uniqueMentees.add(m.id))
      }
    })
    return uniqueMentees.size
  }, [menteesByYear])

  // 필터링된 멘티 (with year-based school info)
  const filteredMentees = useMemo(() => {
    let result: (MenteeWithId & { displayUniversity: string; displayDepartment: string })[] = []
    
    if (selectedMentoringYear === 'all') {
      // 중복 제거하여 전체 멘티 반환
      const uniqueMentees = new Map<string, MenteeWithId>()
      mentees.forEach((m) => uniqueMentees.set(m.id, m))
      result = Array.from(uniqueMentees.values()).map(m => ({
        ...m,
        displayUniversity: m.university,
        displayDepartment: m.department
      }))
    } else {
      // 선택한 연도와 해당 연도의 학기들 모두 포함
      const uniqueMentees = new Map<string, MenteeWithId>()
      Object.keys(menteesByYear).forEach((key) => {
        if (key === selectedMentoringYear || key.startsWith(selectedMentoringYear + '-')) {
          menteesByYear[key].forEach((m) => uniqueMentees.set(m.id, m))
        }
      })
      // Apply year-based school info transformation
      result = Array.from(uniqueMentees.values()).map(m => {
        const schoolInfo = getSchoolInfoForYear(m, selectedMentoringYear)
        return {
          ...m,
          displayUniversity: schoolInfo.university,
          displayDepartment: schoolInfo.department
        }
      })
    }
    
    // 대학 필터 적용 (use displayUniversity for filtering)
    if (selectedUniversity !== 'all') {
      result = result.filter(m => m.displayUniversity === selectedUniversity)
    }
    
    // 검색어 필터 적용 (search in both original and display values)
    if (menteeSearchTerm.trim()) {
      const term = menteeSearchTerm.toLowerCase().trim()
      result = result.filter(m => 
        m.name.toLowerCase().includes(term) ||
        m.displayUniversity.toLowerCase().includes(term) ||
        m.displayDepartment.toLowerCase().includes(term)
      )
    }
    
    // 정렬: 참여연차 많은 순 → 이름 가나다순
    const getFilteredCount = (m: MenteeWithId) => {
      if (selectedMentoringYear === 'all') return m.participationYears.length
      return m.participationYears.filter(py => {
        const y = py.year.split('-')[0]
        return Number(y) <= Number(selectedMentoringYear)
      }).length
    }
    result.sort((a, b) => {
      const aYears = getFilteredCount(a)
      const bYears = getFilteredCount(b)
      if (aYears !== bYears) return bYears - aYears
      return a.name.localeCompare(b.name, 'ko')
    })
    
    return result
  }, [selectedMentoringYear, selectedUniversity, menteeSearchTerm, mentees, menteesByYear])

  // 대학별 통계 (using displayUniversity)
  const universityStats = useMemo(() => {
    const stats = new Map<string, number>()
    filteredMentees.forEach((m) => {
      stats.set(m.displayUniversity, (stats.get(m.displayUniversity) || 0) + 1)
    })
    return Array.from(stats.entries())
      .sort((a, b) => a[0].localeCompare(b[0], 'ko'))
  }, [filteredMentees])

  const [publicationStats, setPublicationStats] = useState<{label: string, count: number}[]>(pubIndexStats([]))

  useEffect(() => {
    loadPubs()
      .then((pubs: any[]) => {
        setPublicationStats(pubIndexStats(pubs))
      })
      .catch(console.error)
  }, [])

  // citationStats imported from @/data/director-common.ts

  const journals = useMemo(() => {
    if (!activitiesData) return []
    return activitiesData.activities.filter(a => a.category === 'journal').sort((a, b) => a.name.localeCompare(b.name))
  }, [activitiesData])

  const sessionChairs = useMemo(() => {
    if (!activitiesData) return []
    return activitiesData.activities.filter(a => a.category === 'chair').sort((a, b) => (b.period || b.since || '').localeCompare(a.period || a.since || ''))
  }, [activitiesData])

  const committees = useMemo(() => {
    if (!activitiesData) return []
    return activitiesData.activities.filter(a => a.category === 'committee').sort((a, b) => (b.period || b.since || '').localeCompare(a.period || a.since || ''))
  }, [activitiesData])

  const conferenceReviewers = useMemo(() => {
    if (!activitiesData) return []
    return activitiesData.activities.filter(a => a.category === 'conference').sort((a, b) => (b.period || b.since || '').localeCompare(a.period || a.since || ''))
  }, [activitiesData])

  const conferences = useMemo(() => {
    if (!activitiesData) return []
    return activitiesData.activities.filter(a => a.category === 'conference' || a.category === 'chair' || a.category === 'committee')
  }, [activitiesData])

  const displayedJournals = useMemo(() => {
    return showAllJournals ? journals : journals.slice(0, 20)
  }, [journals, showAllJournals])

  const displayedConferences = useMemo(() => {
    return showAllConferences ? conferences : conferences.slice(0, 20)
  }, [conferences, showAllConferences])

  return (
    <div className="flex flex-col bg-white">
      {/* Banner - 통일된 스타일 */}
      <div className="relative w-full h-[clamp(190px,26vw,440px)] overflow-hidden">
        <BannerImage name="director" />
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
              Members
            </span>
            <div className="w-8 md:w-12 h-px bg-gradient-to-l from-transparent to-[#D6B14D]/80" />
          </div>
          
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-white text-center tracking-tight [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] mb-16 md:mb-20">
            Director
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
            <Link to="/members" className="text-sm text-gray-500 font-medium hover:text-gray-800 transition-colors">Members</Link>
            <span className="text-gray-200">—</span>
            <Link to="/members/director" className="text-sm text-gray-500 font-medium hover:text-gray-800 transition-colors">Director</Link>
            <span className="text-gray-200">—</span>
            <span className="text-sm text-primary font-semibold">Activities</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <section ref={contentSectionRef} className="max-w-1480 mx-auto w-full px-16 md:px-20 pb-60 md:pb-100 pt-24 md:pt-32">
        <div className="flex flex-col lg:flex-row gap-32 md:gap-60">
          {/* Left Column: Profile Card & Quick Info */}
          <aside className="lg:w-340 shrink-0">
        {/* Profile Card */}
            <div 
              ref={profileCardRef}
              className="transition-transform duration-100"
              style={{ transform: `translateY(${profileTop}px)` }}
            >
              {/* Tab Navigation - Desktop: above profile card */}
              <div className="hidden lg:flex items-center gap-6 mb-12">
                <Link
                  to="/members/director/portfolio/profile"
                  className="flex-1 flex items-center justify-center gap-5 py-10 rounded-full text-sm font-semibold transition-all duration-300 bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                >
                  <User size={14} />
                  Profile
                </Link>
                <Link
                  to="/members/director/portfolio/academic"
                  className="flex-1 flex items-center justify-center gap-5 py-10 rounded-full text-sm font-semibold transition-all duration-300 bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                >
                  <BookOpen size={14} />
                  Academics
                </Link>
                <Link
                  to="/members/director/portfolio/activities"
                  className="flex-1 flex items-center justify-center gap-5 py-10 rounded-full text-sm font-semibold transition-all duration-300 bg-primary text-white shadow-md shadow-primary/25"
                >
                  <Activity size={14} />
                  Activities
                </Link>
              </div>
              <div className="bg-white border border-gray-100 rounded-2xl md:rounded-3xl p-16 md:p-20 shadow-sm">
              <DirectorCardBody />
              <Link 
                to="/members/director"
                className="flex items-center justify-center gap-4 mt-8 py-10 bg-white border border-gray-200 text-gray-500 text-xs font-medium rounded-xl hover:bg-gray-50 hover:text-gray-700 transition-all"
              >
                <ChevronLeft size={12}/> Back to Overview
              </Link>
            </div>
            </div>
          </aside>

          {/* Right Column: Activities Only */}
          <div className="flex-1 flex flex-col gap-40 md:gap-56 min-w-0">
            {/* Honors & Awards */}
            {/* 불러오는 동안 자리를 잡아 두어 아래 섹션이 밀려나지 않게 한다 */}
            {!honorsData && (
              <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden min-h-screen" aria-busy="true">
                <div className="flex items-center justify-between p-20 md:p-24 fbar fbar-section">
                  <h3 className="text-lg md:text-xl font-bold text-gray-900">Honors & Awards</h3>
                  <ChevronDown size={20} className="text-gray-500 rotate-180"/>
                </div>
              </section>
            )}
            {honorsData && Object.keys(honorsData).length > 0 && (
            <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('honorsAwards')}
                className="w-full flex items-center justify-between p-20 md:p-24 fbar fbar-section"
              >
                <h3 className="text-lg md:text-xl font-bold text-gray-900">Honors & Awards</h3>
                <ChevronDown size={20} className={`text-gray-500 transition-transform duration-300 ${expandedSections.honorsAwards ? 'rotate-180' : ''}`}/>
              </button>

              {expandedSections.honorsAwards && (
                <div className="border-t border-gray-100 p-20 md:p-24 soft-in">
                  <div className="space-y-12">
                    {Object.keys(honorsData).sort((a, b) => Number(b) - Number(a)).map((year) => {
                      const items = honorsData[year]
                      const awards = items.filter((item) => item.type === 'award')
                      const honors = items.filter((item) => item.type === 'honor')
                      const isExpanded = expandedYears.has(year)
                      const currentYear = new Date().getFullYear()
                      const isCurrentYear = Number(year) === currentYear

                      return (
                        <div key={year} className="border border-gray-100 rounded-xl overflow-hidden">
                          <button
                            onClick={() => toggleYear(year)}
                            className={`w-full flex items-center justify-between px-16 py-14 transition-colors ${
                              isCurrentYear 
                                ? 'fbar fbar-current' 
                                : 'fbar fbar-past'
                            }`}
                          >
                            <div className="flex items-center gap-12 flex-wrap">
                              <span className={`text-lg font-bold ${isCurrentYear ? 'fbar-year text-[#9A7D1F]' : 'text-gray-800'}`}>{year}</span>
                              <span className="px-10 py-4 bg-white rounded-full text-[10px] md:text-[11px] font-medium shadow-sm">
                                <span className="font-bold" style={{color: '#D6B14D'}}>{honors.length}</span>
                                <span className="text-gray-500"> {honors.length === 1 ? 'Honor' : 'Honors'}</span>
                                <span className="text-gray-300"> · </span>
                                <span className="font-bold" style={{color: '#AC0E0E'}}>{awards.length}</span>
                                <span className="text-gray-500"> {awards.length === 1 ? 'Award' : 'Awards'}</span>
                              </span>
                            </div>
                            <ChevronDown 
                              size={18} 
                              className={`text-gray-500 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>

                          {isExpanded && (
                            <div className="flex flex-col soft-in">
                              {sortHonorItems(items).map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-start gap-12 p-16 bg-white border-t border-gray-100"
                                >
                                  <div
                                    className={`w-36 h-36 rounded-lg flex items-center justify-center flex-shrink-0 mt-2 ${
                                      item.type === 'honor' ? 'bg-[#FFF3CC]' : 'bg-[#FFBAC4]/20'
                                    }`}
                                  >
                                    {item.type === 'honor' ? (
                                      <Medal className="size-26" alt="Honor" />
                                    ) : (
                                      <Trophy className="size-26" alt="Award" />
                                    )}
                                  </div>
                                  <div className="flex-1 min-w-0 flex flex-col md:flex-row md:items-start md:justify-between gap-8 md:gap-16">
                                    <div className="flex-1 min-w-0 break-words">
                                      <h4 className="text-sm md:text-base font-bold text-gray-800 mb-4">{keepDotGroup(item.title)}</h4>
                                      {item.event && item.event !== item.title && <p className="text-sm text-gray-600 font-medium mb-4">{keepDotGroup(item.event)}</p>}
                                      <p className="text-sm text-gray-500 font-medium">{keepDotGroup(item.organization)}</p>
                                      <p className="md:hidden mt-4 inline-flex self-start date-badge">{year}-{formatHonorDate(item.date)}</p>
                                    </div>
                                    <span className="hidden md:inline-flex date-badge">
                                      {year}-{formatHonorDate(item.date)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
            )}

            {/* On-Campus Activities */}
            <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('onCampus')}
                className="w-full flex items-center justify-between p-20 md:p-24 fbar fbar-section"
              >
                <h3 className="text-lg md:text-xl font-bold text-gray-900">On-Campus Activities</h3>
                <ChevronDown size={20} className={`text-gray-500 transition-transform duration-300 ${expandedSections.onCampus ? 'rotate-180' : ''}`}/>
              </button>
              {expandedSections.onCampus && <ClubCards items={onCampusActivities} />}
            </section>

            {/* Off-Campus Activities */}
            <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('activities')}
                className="w-full flex items-center justify-between p-20 md:p-24 fbar fbar-section"
              >
                <h3 className="text-lg md:text-xl font-bold text-gray-900">Off-Campus Activities</h3>
                <ChevronDown size={20} className={`text-gray-500 transition-transform duration-300 ${expandedSections.activities ? 'rotate-180' : ''}`}/>
              </button>
              {expandedSections.activities && <ClubCards items={activities} />}
            </section>

            {/* Mentoring Program Tooltip (fixed position, outside scroll) */}
            {programTooltip && (
              <div
                className="fixed px-12 py-8 bg-gray-900 text-white text-[10px] md:text-[11px] rounded-lg pointer-events-none shadow-2xl border border-gray-700/50"
                style={{left: programTooltip.x, top: programTooltip.y, zIndex: 99999}}
              >
                <span className="font-bold text-[#D6B14D] block">{programTooltip.name}</span>
                {programTooltip.org && <span className="block text-gray-500 mt-1">{programTooltip.org}</span>}
              </div>
            )}

            {/* Mentoring Program */}
            <section className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggleSection('mentoringProgram')}
                className="w-full flex items-center justify-between p-20 md:p-24 fbar fbar-section"
              >
                <h3 className="text-lg md:text-xl font-bold text-gray-900">Mentoring & Tutoring Program</h3>
                <ChevronDown size={20} className={`text-gray-500 transition-transform duration-300 ${expandedSections.mentoringProgram ? 'rotate-180' : ''}`}/>
              </button>

              {expandedSections.mentoringProgram && (
                <div className="border-t border-gray-100 soft-in">
                {/* Header with Stats */}
                <div className="bg-gray-50/50 px-20 md:px-24 py-24 border-b border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
                    <div className="text-center">
                      <p className="text-2xl md:text-3xl font-bold text-primary"><CountUp value={mentees.length}/></p>
                      <p className="text-[10px] md:text-xs font-bold text-gray-500 mt-4">Total Mentees & Tutees</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl md:text-3xl font-bold" style={{color: '#D6A076'}}><CountUp value={mentoringYears.length}/></p>
                      <p className="text-[10px] md:text-xs font-bold text-gray-500 mt-4">Years Active</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl md:text-3xl font-bold" style={{color: '#AC0E0E'}}><CountUp value={mentoringYears.length ? getMenteeCountByYear(mentoringYears[0]) : 0}/></p>
                      <p className="text-[10px] md:text-xs font-bold text-gray-500 mt-4">Current Mentees & Tutees</p>
                    </div>
                  </div>
                </div>

                {/* Year Distribution */}
                <div className="px-20 md:px-24 pt-16">
                  <p className="text-[10px] md:text-[11px] font-bold text-gray-500">Year Distribution</p>
                </div>

                {/* Year Filter */}
                <div className="px-20 md:px-24 py-16 border-b border-gray-100 flex items-center gap-8 md:gap-12 overflow-x-auto">
                  <button
                    onClick={() => setSelectedMentoringYear('all')}
                    className={`px-12 md:px-16 py-6 md:py-8 rounded-full text-xs font-bold transition-all shrink-0 flex flex-col items-center ${
                      selectedMentoringYear === 'all'
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    All
                    <span className={`inline-flex items-center justify-center min-w-[20px] h-[18px] px-5 rounded-full text-[10px] md:text-[11px] font-bold ${
                      selectedMentoringYear === 'all'
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-200 text-gray-500'
                    }`}>{mentees.length}</span>
                  </button>
                  {mentoringYears.map((year) => (
                    <button
                      key={year}
                      onClick={() => setSelectedMentoringYear(selectedMentoringYear === year ? 'all' : year)}
                      className={`px-12 md:px-16 py-6 md:py-8 rounded-full text-xs font-bold transition-all shrink-0 flex flex-col items-center ${
                        selectedMentoringYear === year
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {year}
                      <span className={`inline-flex items-center justify-center min-w-[20px] h-[18px] px-5 rounded-full text-[10px] md:text-[11px] font-bold ${
                        selectedMentoringYear === year
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}>{getMenteeCountByYear(year)}</span>
                    </button>
                  ))}
                </div>

                {/* University Distribution - Clickable Filter */}
                {universityStats.length > 0 && (
                  <div className="px-20 md:px-24 py-16 border-b border-gray-100 bg-gray-50/30">
                    <div className="flex items-center justify-between mb-12">
                      <p className="text-[10px] md:text-[11px] font-bold text-gray-500">Affiliation Distribution</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6 md:gap-8">
                      {universityStats.map(([univ, count]) => (
                        <button
                          key={univ}
                          onClick={() => setSelectedUniversity(selectedUniversity === univ ? 'all' : univ)}
                          className={`px-10 md:px-12 py-6 md:py-8 rounded-lg text-xs font-medium transition-all flex items-center justify-between gap-4 ${
                            selectedUniversity === univ
                              ? 'text-white'
                              : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                          style={selectedUniversity === univ ? {backgroundColor: '#E8889C'} : {}}
                        >
                          <span className="truncate">{univ}</span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className={selectedUniversity === univ ? 'font-bold' : 'font-bold'} style={{color: selectedUniversity === univ ? 'white' : '#E8889C'}}>{count}</span>
                            {selectedUniversity === univ && <X size={12}/>}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Active Filters - Below Affiliation Distribution */}
                {(selectedMentoringYear !== 'all' || selectedUniversity !== 'all') && (
                  <div className="px-20 md:px-24 py-12 border-b border-gray-100 bg-primary/5">
                    <div className="flex items-center gap-8 flex-wrap">
                      <span className="text-[10px] md:text-xs font-bold text-gray-500 leading-none">
                        {(selectedMentoringYear !== 'all' && selectedUniversity !== 'all') ? 'Active Filters' : 'Active Filter'}
                      </span>
                      {selectedMentoringYear !== 'all' && (
                        <button
                          onClick={() => setSelectedMentoringYear('all')}
                          className="inline-flex items-center justify-center gap-4 px-10 py-4 rounded-full text-xs font-medium bg-primary text-white hover:bg-primary/90 transition-all leading-none"
                        >
                          <span>{selectedMentoringYear}</span>
                          <X size={10} />
                        </button>
                      )}
                      {selectedUniversity !== 'all' && (
                        <button
                          onClick={() => setSelectedUniversity('all')}
                          className="inline-flex items-center justify-center gap-4 px-10 py-4 rounded-full text-xs font-medium text-white hover:opacity-90 transition-all leading-none"
                          style={{backgroundColor: '#E8889C'}}
                        >
                          <span>{selectedUniversity}</span>
                          <X size={10} />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedMentoringYear('all')
                          setSelectedUniversity('all')
                        }}
                        className="text-xs font-medium text-gray-500 hover:text-gray-700 underline ml-auto"
                      >
                        Reset All
                      </button>
                    </div>
                  </div>
                )}

                {/* Mentee Search */}
                <div className="px-20 md:px-24 py-16 border-b border-gray-100">
                  <div className="relative">
                    <Search size={16} className="absolute left-12 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      type="text"
                      placeholder="Search mentees by name, university, or department..."
                      value={menteeSearchTerm}
                      onChange={(e) => setMenteeSearchTerm(e.target.value)}
                      className="w-full pl-36 pr-12 py-10 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {/* Mentee List */}
                <div tabIndex={0} className="max-h-400 overflow-y-auto" style={{overflowX: "clip"}}>
                  {filteredMentees.length > 0 ? (
                    <div className="divide-y divide-gray-50">
                      {filteredMentees.map((mentee) => (
                        <div
                          key={mentee.id}
                          className="px-20 md:px-24 py-12 md:py-16 hover:bg-gray-50/50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-12 md:flex-row">
                            <div className="flex items-center gap-12 md:gap-16 min-w-0 flex-1">
                              <div className="size-36 md:size-40 rounded-full flex items-center justify-center shrink-0" style={{backgroundColor: 'rgba(255,186,196,0.2)'}}>
                                <span className="text-sm md:text-base font-bold" style={{color: 'rgb(172,14,14)'}}>{
                                  selectedMentoringYear === 'all'
                                    ? mentee.participationYears.length
                                    : mentee.participationYears.filter(py => {
                                        const y = py.year.split('-')[0]
                                        return Number(y) <= Number(selectedMentoringYear)
                                      }).length
                                }</span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm md:text-base font-bold text-gray-900">{mentee.name}</p>
                                <p className="text-sm text-gray-500 truncate">
                                  {mentee.displayUniversity} · {mentee.displayDepartment} · {mentee.entryYear}학번
                                </p>
                              </div>
                            </div>
                            <div className="hidden md:flex items-center gap-8 md:gap-12 shrink-0">
                              <div className="flex gap-4 flex-wrap justify-end">
                                {mentee.participationYears.map((py) => {
                                  const year = typeof py === 'string' ? py : py.year
                                  const program = typeof py === 'string' ? '' : py.program
                                  return (
                                    <span
                                      key={year}
                                      className={`relative px-6 md:px-8 py-2 rounded text-[10px] md:text-[11px] font-bold ${program ? 'cursor-help' : ''} ${
                                        year === latestMenteeYear
                                          ? ''
                                          : 'bg-gray-100 text-gray-500'
                                      }`}
                                      style={year === latestMenteeYear ? {backgroundColor: 'rgba(255,186,196,0.3)', color: 'rgb(172,14,14)'} : {}}
                                      onMouseEnter={(e) => { if (program) { const rect = e.currentTarget.getBoundingClientRect(); const info = parseProgramInfo(program); setProgramTooltip({name: info.name, org: info.org, x: rect.left, y: rect.bottom + 6}); }}}
                                      onMouseLeave={() => setProgramTooltip(null)}
                                    >
                                      {year}
                                    </span>
                                  )
                                })}
                              </div>
                            </div>
                          </div>
                          {/* Mobile year badges - below info */}
                          <div className="flex md:hidden gap-4 flex-wrap mt-8 ml-48">
                            {mentee.participationYears.map((py) => {
                              const year = typeof py === 'string' ? py : py.year
                              const program = typeof py === 'string' ? '' : py.program
                              return (
                                <span
                                  key={year}
                                  className={`relative px-6 py-2 rounded text-[10px] md:text-[11px] font-bold ${program ? 'cursor-help' : ''} ${
                                    year === latestMenteeYear
                                      ? ''
                                      : 'bg-gray-100 text-gray-500'
                                  }`}
                                  style={year === latestMenteeYear ? {backgroundColor: 'rgba(255,186,196,0.3)', color: 'rgb(172,14,14)'} : {}}
                                  onMouseEnter={(e) => { if (program) { const rect = e.currentTarget.getBoundingClientRect(); const info = parseProgramInfo(program); setProgramTooltip({name: info.name, org: info.org, x: rect.left, y: rect.bottom + 6}); }}}
                                  onMouseLeave={() => setProgramTooltip(null)}
                                >
                                  {year}
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-40 text-center text-gray-500">
                      <User size={40} className="mx-auto mb-12 opacity-30"/>
                      <p className="text-sm mb-12">No mentees found for this filter combination.</p>
                      {(selectedMentoringYear !== 'all' || selectedUniversity !== 'all') && (
                        <button
                          onClick={() => {
                            setSelectedMentoringYear('all')
                            setSelectedUniversity('all')
                          }}
                          className="px-16 py-8 rounded-full text-xs font-medium bg-primary text-white hover:bg-primary/90 transition-all"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-20 md:px-24 py-12 md:py-16 bg-gray-50/50 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    Showing <span className="font-bold text-gray-700">{filteredMentees.length}</span> mentee{filteredMentees.length !== 1 ? 's' : ''}
                    {selectedMentoringYear !== 'all' && <span className="text-primary"> in {selectedMentoringYear}</span>}
                    {selectedUniversity !== 'all' && <span className="text-primary"> from {selectedUniversity}</span>}
                  </p>
                </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </section>

      {/* Mobile Floating Tab Button */}
      <div className="lg:hidden fixed bottom-24 right-16 z-50">
        {mobileTabOpen && (
          <div data-tab-menu className="absolute bottom-56 right-0 flex flex-col gap-8 mb-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
            <Link
              to="/members/director/portfolio/profile"
              className="flex items-center gap-8 px-14 py-10 rounded-full text-xs font-bold shadow-lg border border-gray-200 whitespace-nowrap bg-white text-gray-600 hover:bg-gray-50"
            >
              <User size={13} />
              Profile
            </Link>
            <Link
              to="/members/director/portfolio/academic"
              className="flex items-center gap-8 px-14 py-10 rounded-full text-xs font-bold shadow-lg border border-gray-200 whitespace-nowrap bg-white text-gray-600 hover:bg-gray-50"
            >
              <BookOpen size={13} />
              Academics
            </Link>
            <Link
              to="/members/director/portfolio/activities"
              className="flex items-center gap-8 px-14 py-10 rounded-full text-xs font-bold shadow-lg border border-primary/20 whitespace-nowrap bg-primary text-white"
            >
              <Activity size={13} />
              Activities
            </Link>
          </div>
        )}
        <button
          onClick={() => setMobileTabOpen(!mobileTabOpen)}
          aria-label="Menu"
          aria-expanded={mobileTabOpen}
          className="w-48 h-48 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 border-2"
          style={{ 
            backgroundColor: mobileTabOpen ? '#fff' : '#D6B14D',
            borderColor: '#D6B14D',
            color: mobileTabOpen ? '#D6B14D' : '#fff'
          }}
        >
          {mobileTabOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button>
      </div>
    </div>
  )
}

export default memo(MembersDirectorPortfolioActivitiesTemplate)
