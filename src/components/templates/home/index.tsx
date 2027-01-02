import { memo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Newspaper, Megaphone } from '@/components/common/Pictograms'
import Slider from '@/components/atoms/slider'
import { loadList, peekList, type ListEntry } from '@/utils/loadList'

// Image Imports
import hero1 from '@/assets/images/hero/1.webp'
import hero2 from '@/assets/images/hero/2.webp'
import hero3 from '@/assets/images/hero/3.webp'
import hero1Depth from '@/assets/images/hero/1_depth.webp'
import hero2Depth from '@/assets/images/hero/2_depth.webp'
import hero3Depth from '@/assets/images/hero/3_depth.webp'
import hero4 from '@/assets/images/hero/4.webp'
import logoFinds from '@/assets/images/brand/logo-finds.webp'
import HoloImage from '@/components/common/HoloImage'
import WelcomeScreen from './WelcomeScreen'
import { hero1Avif, hero2Avif, hero3Avif, HERO4_SET, HERO4_SIZES, preloadHeroFirst, preloadHeroRest } from '@/components/common/heroImage'
import { keepDotGroup } from '@/utils/typography'

// 슬라이드 데이터
const heroSlides = [
  {
    id: 1,
    badge: 'FINDS Lab',
    verb: 'Illuminate',
    title: 'Data-Illuminated\nFinancial Innovation',
    image: hero1,
    avif: hero1Avif,
    depth: hero1Depth,
    buttons: [
      { label: 'Introduction', path: '/about/introduction' },
      { label: 'Honors & Awards', path: '/about/honors' },
    ],
  },
  {
    id: 2,
    badge: 'FINDS Lab',
    verb: 'Highlight',
    title: 'Research &\nAccomplishments',
    image: hero2,
    avif: hero2Avif,
    depth: hero2Depth,
    buttons: [
      { label: 'Publications', path: '/publications' },
      { label: 'Projects', path: '/projects' },
    ],
  },
  {
    id: 3,
    badge: 'FINDS Lab',
    verb: 'Flash',
    title: 'News &\nAnnouncements',
    image: hero3,
    avif: hero3Avif,
    depth: hero3Depth,
    buttons: [
      { label: 'News', path: '/archives/news' },
      { label: 'Notice', path: '/archives/notice' },
    ],
  },
]

// 나침반 화면(WelcomeScreen): 이미 보여 주었는지(이 문서에서 한 번만), 보여 주는 시간, 사라지는 시간.
// INTRO_MS는 나침반의 움직임 한 번(바늘이 북쪽에 멈추기까지 0.7초)에 맞춘 값이다. 줄이면 움직임이 도중에 끊긴다.
let introShown = false
const INTRO_MS = 720
const EXIT_MS = 280

// 최신 글 2개의 제목과 날짜
type LatestPost = { title: string; date: string; slug: string }
const toLatest = (entries: ListEntry[]): LatestPost[] =>
  entries.map(({ name, data }) => ({ title: (data.title as string) || 'No Title', date: (data.date as string) || '', slug: name.replace('.md', '') }))

export const HomeTemplate = () => {
  // 첫 화면(나침반)이 도는 동안 바로 다음에 보일 그림을 미리 받아 둔다
  preloadHeroFirst()
  preloadHeroRest()
  // 나침반 화면: 홈을 처음 열 때 한 번만 잠깐(INTRO_MS) 보여 준다. 다른 메뉴에 갔다가 돌아오면 건너뛴다.
  const [intro] = useState(() => !introShown)
  // 최신 글 목록을 이미 받아 두었으면(미리 받기, 다른 페이지에 갔다가 돌아온 경우) 기다리지 않고 바로 쓴다
  const [ready] = useState(() => {
    const news = peekList('news', 2)
    const notice = peekList('notice', 2)
    return news && notice ? { news: toLatest(news), notice: toLatest(notice) } : null
  })
  const [newsItems, setNewsItems] = useState<LatestPost[]>(ready?.news ?? [])
  const [noticeItems, setNoticeItems] = useState<LatestPost[]>(ready?.notice ?? [])
  const [isLoaded, setIsLoaded] = useState(!!ready)
  const [showWelcome, setShowWelcome] = useState(intro || !ready)
  const [leaving, setLeaving] = useState(false) // 나침반이 사라지는 중(그 아래에 홈이 이미 그려져 있다)
  const [loadStartTime] = useState(() => Date.now())
  const [logoTapped, setLogoTapped] = useState(false)

  useEffect(() => {
    introShown = true
    let timer = 0
    let shownAt = 0 // 나침반이 실제로 화면에 그려진 때. 보여 주는 시간은 여기서부터 잰다(느린 기기에서 움직임이 잘리지 않게).
    const frame = requestAnimationFrame(() => { shownAt = Date.now() })
    const hide = () => {
      setLeaving(true)
      timer = window.setTimeout(() => setShowWelcome(false), EXIT_MS)
    }
    // 나침반을 내린다. 처음 여는 홈이면 INTRO_MS를 채우고, 목록이 그보다 늦으면 목록이 오는 대로 내린다.
    // 처음이 아닌데 목록을 기다린 경우: 200ms 안에 왔으면 바로, 아니면 잠시 더 보여 주고 내린다.
    const close = () => {
      const elapsed = Date.now() - loadStartTime
      const wait = intro ? INTRO_MS - (shownAt ? Date.now() - shownAt : 0) : elapsed < 200 ? 0 : 400
      if (wait > 0) timer = window.setTimeout(hide, wait)
      else hide()
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
    if (ready) {
      if (intro) timer = window.setTimeout(close, 0)
      return stop
    }
    // 뉴스와 공지를 동시에 받는다. 한쪽이 실패해도 다른 쪽은 보여 준다.
    const latest = (kind: 'news' | 'notice') => loadList(kind, 2).then(toLatest, (err) => {
      console.error('Failed to load home data:', err)
      return null
    })
    let active = true
    Promise.all([latest('news'), latest('notice')]).then(([news, notice]) => {
      if (!active) return
      if (news) setNewsItems(news)
      if (notice) setNoticeItems(notice)
      setIsLoaded(true)
      close()
    })
    return () => {
      active = false
      stop()
    }
  }, [intro, ready, loadStartTime])

  // Welcome Loading Screen - Clean Engineering Style (White Background)
  // 나침반 화면은 홈과 같은 자리(맨 앞)에 두어, 사라지는 동안에도 다시 만들어지지 않는다(움직임이 처음부터 다시 돌지 않는다)
  const welcome = showWelcome ? <WelcomeScreen leaving={leaving} /> : null
  if (showWelcome && !leaving) return <>{welcome}<div className="min-h-screen" /></>

  return (
    <>
    {welcome}
    <div className="flex flex-col bg-white">
      {/* Hero Section - PC only */}
      <section className="hidden md:block relative px-16 md:px-20 py-24 md:py-40">
        <div className="max-w-1480 mx-auto">
          <Slider loop autoplay autoplayDelay={5000} arrows dots>
            {heroSlides.map((slide) => (
              <div key={slide.id} className="group/slide relative bg-white h-full rounded-2xl md:rounded-3xl px-20 md:px-48 lg:px-60 xl:px-100 py-24 md:py-44 lg:py-48 flex items-center justify-between overflow-hidden border border-gray-100">
                {/* Subtle background accent */}
                <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#D6B14D]/30 to-transparent" />
                <div className="flex flex-col flex-1 gap-10 md:gap-16 lg:gap-20 z-10">
                  {/* Badge */}
                  <div className="inline-flex items-center px-12 md:px-14 lg:px-16 py-6 md:py-10 lg:py-12 border border-primary/30 rounded-full bg-white shadow-sm w-fit">
                    <span className="text-xs md:text-md font-bold text-primary">{slide.badge}</span>
                  </div>
                  {/* Verb - large accent word */}
                  <div className="flex items-baseline gap-10">
                    <span className="text-2xl md:text-[40px] lg:text-[48px] xl:text-[60px] font-black tracking-tight bg-gradient-to-r from-[#9A7D1F] to-[#B8962D] bg-clip-text text-transparent leading-tight pb-2 cursor-pointer transition-all duration-500 hover:drop-shadow-[0_0_25px_rgba(214,177,77,0.7)] hover:brightness-125 hover:scale-[1.02]">
                      {slide.verb}
                    </span>
                    <span className="hidden lg:block w-12 lg:w-20 h-[2px] bg-gradient-to-r from-[#D6B14D] to-transparent rounded-full" />
                  </div>
                  {/* Buttons */}
                  <div className="flex gap-8 md:gap-10">
                    {slide.buttons.map((button, btnIndex) => (
                      <Link
                        key={btnIndex}
                        to={button.path}
                        className="px-12 md:px-18 lg:px-20 py-8 md:py-14 lg:py-16 bg-primary text-white text-sm lg:text-md font-bold rounded-xl hover:bg-primary/90 transition-colors whitespace-nowrap"
                      >
                        {button.label}
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="hidden md:block md:flex-1 md:max-w-350 lg:max-w-450 xl:max-w-650">
                  <HoloImage eager src={slide.image} avifSrc={slide.avif} depthSrc={slide.depth} alt="Hero Illustration" className="w-full" />
                </div>
              </div>
            ))}
          </Slider>
        </div>
      </section>

      {/* Banner Section */}
      <section className="relative h-300 md:h-414 overflow-hidden">
        <picture>
          <source type="image/avif" srcSet={HERO4_SET} sizes={HERO4_SIZES} />
          <img loading="lazy" decoding="async" src={hero4} alt="" className="absolute inset-0 w-full h-full object-cover" />
        </picture>
        <div className="absolute inset-0 bg-black/60" />
        <div className="ink-keep relative h-full flex flex-col items-center justify-center text-center text-white px-16">
          {/* 배경 그림 속 로고와 구분되도록 얇은 윤곽선 + 부드러운 그림자 (색 전환 필터와 분리하기 위해 바깥 틀에 적용) */}
          <div
            className="mb-16 md:mb-24"
            style={{ filter: 'drop-shadow(0 0 1px rgba(0,0,0,0.9)) drop-shadow(0 0 1px rgba(0,0,0,0.6)) drop-shadow(0 4px 12px rgba(0,0,0,0.55))' }}
          >
            <img loading="eager" src={logoFinds} alt="FINDS Lab" 
              className={`w-80 md:w-112 h-auto transition-all duration-700 cursor-pointer ${logoTapped ? '' : 'brightness-0 invert'} ${!logoTapped ? 'md:hover:brightness-100 md:hover:invert-0' : ''}`}
              onClick={() => setLogoTapped(prev => !prev)}
            />
          </div>
          <h1 className="text-xl md:text-2xl font-semibold text-primary mb-8">FINDS Lab</h1>
          <p className="text-base md:text-xl font-medium mb-12 md:mb-16">
            <span style={{ color: '#E8D688' }}>Fin</span>
            <span className="text-white">ancial </span>
            <span style={{ color: '#E8D688' }}>D</span>
            <span className="text-white">ata Intelligence & </span>
            <span style={{ color: '#E8D688' }}>S</span>
            <span className="text-white">olutions Laboratory</span>
          </p>
          <p className="text-sm md:text-xl font-medium max-w-500">
            {keepDotGroup('가천대학교 경영대학 금융·빅데이터학부 빅데이터경영전공')}
            <br />
            <span style={{ color: '#D6B14D' }}>금융데이터인텔리전스</span> 연구실 홈페이지입니다.
          </p>
        </div>
      </section>

      {/* News & Notice Section */}
      <section className="bg-gray-50 py-40 md:py-60 lg:py-80 px-16 md:px-20">
        <div className="max-w-1480 mx-auto">
          <div className="flex flex-col md:flex-row gap-32 md:gap-40 lg:gap-60">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-16 md:mb-20 lg:mb-24">
                <div className="flex items-center gap-8">
                  <Newspaper className="size-28 md:size-32 lg:size-36" />
                  <h3 className="text-lg md:text-xl lg:text-[25px] font-semibold text-gray-900">News</h3>
                </div>
                <Link
                  to="/archives/news"
                  className="flex items-center gap-4 md:gap-6 lg:gap-8 px-12 md:px-14 lg:px-16 py-8 md:py-10 lg:py-12 bg-white border border-gray-100 rounded-full text-sm md:text-base font-medium text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  자세히 보기
                  <ChevronRight size={16} className="text-primary" />
                </Link>
              </div>
              <div className="bg-white rounded-xl md:rounded-2xl border border-gray-100 overflow-hidden">
                {!isLoaded ? (
                  // Skeleton placeholder - looks like content
                  <>
                    {[0, 1].map((i) => (
                      <div key={i} className="flex items-center justify-between px-12 md:px-14 lg:px-16 py-12 md:py-14 lg:py-16 border-b border-gray-100 last:border-b-0">
                        <div className="h-16 md:h-20 bg-gray-100 rounded w-3/4" />
                        <div className="h-12 md:h-16 bg-gray-100 rounded w-80 shrink-0" />
                      </div>
                    ))}
                  </>
                ) : newsItems.length > 0 ? (
                  newsItems.map((item, index) => (
                    <Link
                      key={index}
                      to={`/archives/news?id=${item.slug}`}
                      className="flex items-center justify-between px-12 md:px-14 lg:px-16 py-12 md:py-14 lg:py-16 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <span className="text-sm md:text-base font-medium text-gray-900 truncate flex-1 mr-12">· {item.title}</span>
                      <span className="text-sm lg:text-base text-gray-500 shrink-0">{item.date}</span>
                    </Link>
                  ))
                ) : (
                  <div className="px-16 py-32 md:py-36 lg:py-40 text-center text-sm md:text-base text-gray-500">
                    등록된 뉴스가 없습니다.
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-16 md:mb-20 lg:mb-24">
                <div className="flex items-center gap-8">
                  <Megaphone className="size-28 md:size-32 lg:size-36" />
                  <h3 className="text-lg md:text-xl lg:text-[25px] font-semibold text-gray-900">Notice</h3>
                </div>
                <Link
                  to="/archives/notice"
                  className="flex items-center gap-4 md:gap-6 lg:gap-8 px-12 md:px-14 lg:px-16 py-8 md:py-10 lg:py-12 bg-white border border-gray-100 rounded-full text-sm md:text-base font-medium text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  자세히 보기
                  <ChevronRight size={16} className="text-primary" />
                </Link>
              </div>
              <div className="bg-white rounded-xl md:rounded-2xl border border-gray-100 overflow-hidden">
                {!isLoaded ? (
                  // Skeleton placeholder - looks like content
                  <>
                    {[0, 1].map((i) => (
                      <div key={i} className="flex items-center justify-between px-12 md:px-14 lg:px-16 py-12 md:py-14 lg:py-16 border-b border-gray-100 last:border-b-0">
                        <div className="h-16 md:h-20 bg-gray-100 rounded w-3/4" />
                        <div className="h-12 md:h-16 bg-gray-100 rounded w-80 shrink-0" />
                      </div>
                    ))}
                  </>
                ) : noticeItems.length > 0 ? (
                  noticeItems.map((item, index) => (
                    <Link
                      key={index}
                      to={`/archives/notice?id=${item.slug}`}
                      className="flex items-center justify-between px-12 md:px-14 lg:px-16 py-12 md:py-14 lg:py-16 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <span className="text-sm md:text-base font-medium text-gray-900 truncate flex-1 mr-12">· {item.title}</span>
                      <span className="text-sm lg:text-base text-gray-500 shrink-0">{item.date}</span>
                    </Link>
                  ))
                ) : (
                  <div className="px-16 py-32 md:py-36 lg:py-40 text-center text-sm md:text-base text-gray-500">
                    등록된 공지사항이 없습니다.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  )
}

export default memo(HomeTemplate)
