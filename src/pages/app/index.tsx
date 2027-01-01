import "../../assets/css/common.css";
import "../../assets/css/theme.css";
import "../../assets/css/font.css";

import {Route, Routes, useLocation, useNavigate, useNavigationType, Navigate} from "react-router-dom";
import {lazy, Suspense, useCallback, useEffect, memo, useRef, useState} from "react";
import { Play, Pause, X, SkipBack, SkipForward, Minimize2, Maximize2, ListMusic, Minus } from 'lucide-react'
import { Music } from '@/components/common/Pictograms'
import { useMusicPlayerStore } from '@/store/musicPlayer'
import { useStoreLayout, useStoreLayoutValue } from '@/store/layout'
import { RouteErrorBoundary } from '@/components/atoms/route-error-boundary'
import { useSecretCombo } from '@/hooks/useSecretCombo'
import { loadYouTubeApi } from '@/utils/youtube'
import { FloatingButtons } from '@/components/common/FloatingButtons'
import { usePageNavigation } from '@/hooks/usePageNavigation'
import { loaders } from './loaders'
import { Top100Overlay } from '@/components/common/Top100Overlay'
import { loadData } from '@/utils/loadData'
import { DataLoadNotice } from '@/components/common/DataLoadNotice'

const Home = lazy(() => loaders.Home().then((module) => ({ default: module.Home })));
const Publications = lazy(() => loaders.Publications().then((module) => ({ default: module.Publications })));
const Projects = lazy(() => loaders.Projects().then((module) => ({ default: module.Projects })));
const AboutIntroduction = lazy(() => loaders.AboutIntroduction().then((module) => ({ default: module.AboutIntroduction })));
const AboutResearch = lazy(() => loaders.AboutResearch().then((module) => ({ default: module.AboutResearch })));
const AboutHonors = lazy(() => loaders.AboutHonors().then((module) => ({ default: module.AboutHonors })));
const AboutLocation = lazy(() => loaders.AboutLocation().then((module) => ({ default: module.AboutLocation })));
const MembersDirector = lazy(() => loaders.MembersDirector().then((module) => ({ default: module.MembersDirector })));
const MembersDirectorPortfolio = lazy(() => loaders.MembersDirectorPortfolio().then((module) => ({ default: module.MembersDirectorPortfolio })));
const MembersDirectorPortfolioAcademic = lazy(() => loaders.MembersDirectorPortfolioAcademic().then((module) => ({ default: module.MembersDirectorPortfolioAcademic })));
const MembersDirectorPortfolioActivities = lazy(() => loaders.MembersDirectorPortfolioActivities().then((module) => ({ default: module.MembersDirectorPortfolioActivities })));
const MembersDirectorActivities = lazy(() => loaders.MembersDirectorActivities().then((module) => ({ default: module.default })));
const MembersDirectorAcademic = lazy(() => loaders.MembersDirectorAcademic().then((module) => ({ default: module.MembersDirectorAcademic })));
const MembersCurrent = lazy(() => loaders.MembersCurrent().then((module) => ({ default: module.MembersCurrent })));
const MembersAlumni = lazy(() => loaders.MembersAlumni().then((module) => ({ default: module.MembersAlumni })));
const MembersDetail = lazy(() => loaders.MembersDetail().then((module) => ({ default: module.MembersDetail })));
const ArchivesNews = lazy(() => loaders.ArchivesNews().then((module) => ({ default: module.ArchivesNews })));
const ArchivesNotice = lazy(() => loaders.ArchivesNotice().then((module) => ({ default: module.ArchivesNotice })));
const ArchivesGallery = lazy(() => loaders.ArchivesGallery().then((module) => ({ default: module.ArchivesGallery })));
const ArchivesPlaylist = lazy(() => loaders.ArchivesPlaylist().then((module) => ({ default: module.ArchivesPlaylist })));

declare global {
  interface Window {
    YT: {
      Player: new (elementId: string, config: {
        videoId: string;
        playerVars?: Record<string, number | string>;
        events?: {
          onReady?: (event: { target: YTPlayer }) => void;
          onStateChange?: (event: { data: number; target: YTPlayer }) => void;
          onError?: () => void;
        };
      }) => YTPlayer;
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  destroy: () => void;
}

// Top 100 전체 화면은 방문 기록 한 칸으로 연다. 그래야 휴대폰의 뒤로 가기로 작은 창에 돌아온다.
// 새로고침하면 값이 바뀌므로, 기록에 남은 옛 값으로 저절로 열리지 않는다.
const TOP100 = `top100-${Date.now()}`

const GlobalMusicPlayer = memo(() => {
  const { 
    playlist, currentIndex, isPlaying, isMinimized, isLoaded,
    setPlaylist, setIsLoaded, setCurrentIndex, nextTrack, prevTrack, togglePlay, toggleMinimize, setIsPlaying
  } = useMusicPlayerStore()
  
  const playerRef = useRef<YTPlayer | null>(null)
  const [trackInfo, setTrackInfo] = useState<{ artist: string; title: string }[]>([])
  const [playerReady, setPlayerReady] = useState(false)
  const lastVideoIdRef = useRef<string | null>(null)
  const shouldAutoPlayRef = useRef(false)
  const errorsRef = useRef(0)
  const [isCompact, setIsCompact] = useState(false)
  const [isHidden, setIsHidden] = useState(false)
  const [showQueue, setShowQueue] = useState(false)
  const { toggleDevMode } = useStoreLayout()
  const { devMode } = useStoreLayoutValue()
  const queueRef = useRef<HTMLDivElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  // Top 100 모드. JL이 켜져 있을 때만 열리고, 작은 창으로 시작해 전체 화면과 오간다.
  const [top100Open, setTop100Open] = useState(false)
  const top100 = devMode && top100Open
  const top100Full = top100 && (location.state as { top100?: string } | null)?.top100 === TOP100
  const top100MovingRef = useRef(false) // 전체 화면으로 오가는 이동이 끝나기 전에 또 누르면 무시한다

  // Helper functions for prev/next with auto-play
  const handlePrevTrack = () => {
    shouldAutoPlayRef.current = true
    prevTrack()
    setIsPlaying(true)
  }

  const handleNextTrack = () => {
    shouldAutoPlayRef.current = true
    nextTrack()
    setIsPlaying(true)
  }

  useEffect(() => {
    if (!isLoaded) {
      loadData('playlist/ischoi.json', { quiet: true }) // 재생목록은 없어도 페이지를 보는 데 지장이 없다
        .then(data => {
          const items = data.items.map((item: { url: string; artist?: string; title?: string }) => {
            // youtu.be/VIDEO_ID 또는 youtube.com/watch?v=VIDEO_ID 형식 모두 지원
            let videoId = null
            if (item.url.includes('youtu.be/')) {
              videoId = item.url.split('youtu.be/')[1]?.split('?')[0] || null
            } else {
              const match = item.url.match(/[?&]v=([^&]+)/)
              videoId = match ? match[1] : null
            }
            return { videoId, artist: item.artist || 'Unknown Artist', title: item.title || 'Unknown Title' }
          }).filter((item: { videoId: string | null }) => item.videoId)
          
          if (data.shuffle && items.length > 1) {
            const first = items[0]
            const rest = items.slice(1)
            for (let i = rest.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [rest[i], rest[j]] = [rest[j], rest[i]]
            }
            items.splice(0, items.length, first, ...rest)
          }
          
          setTrackInfo(items.map((item: { artist: string; title: string }) => ({ artist: item.artist, title: item.title })))
          setPlaylist(items.map((item: { videoId: string }) => item.videoId))
          setIsLoaded(true)
        })
        .catch(err => console.error('Failed to load playlist:', err))
    }
  }, [isLoaded, setPlaylist, setIsLoaded])

  const currentVideoId = playlist[currentIndex]
  const currentTrack = trackInfo[currentIndex]
  const isPlaylistPage = location.pathname === '/archives/playlist'
  const isPortfolioPage = location.pathname.startsWith('/members/director/portfolio')
  const showFullPlayer = devMode && !isMinimized && !isCompact && !isHidden && playlist.length > 0 && !isPlaylistPage && isPortfolioPage

  // 플레이어는 한 번만 만든다. YouTube API는 개발자 모드(플레이어 사용)일 때만 불러온다 — 일반 방문자는 약 4MB를 받지 않음
  useEffect(() => {
    if (!devMode || !currentVideoId || playerRef.current) return
    let cancelled = false

    const initPlayer = () => {
      if (cancelled || playerRef.current) return

      playerRef.current = new window.YT.Player('yt-player', {
        videoId: currentVideoId,
        playerVars: { autoplay: isPlaying ? 1 : 0, controls: 1, modestbranding: 1, rel: 0, playsinline: 1 },
        events: {
          onReady: () => { setPlayerReady(true); lastVideoIdRef.current = currentVideoId },
          // 재생할 수 없는 곡이면 다음 곡으로 넘어간다. 내리 다섯 곡이 안 되면 멈춘다.
          onError: () => {
            errorsRef.current += 1
            if (errorsRef.current > 5) { setIsPlaying(false); return }
            shouldAutoPlayRef.current = true
            nextTrack()
          },
          onStateChange: (event) => { 
            // 1 = playing, 2 = paused, 0 = ended
            if (event.data === 1) {
              errorsRef.current = 0
              setIsPlaying(true)
            } else if (event.data === 2) {
              setIsPlaying(false)
            } else if (event.data === 0) {
              // Track ended - auto-play next
              shouldAutoPlayRef.current = true
              nextTrack()
              setIsPlaying(true)
            }
          },
        },
      })
    }

    loadYouTubeApi().then(initPlayer).catch((err) => console.error(err))
    return () => { cancelled = true }
  }, [currentVideoId, devMode])

  // Handle track changes - auto-play when using prev/next buttons
  useEffect(() => {
    if (!playerRef.current || !playerReady || !currentVideoId) return
    if (lastVideoIdRef.current === currentVideoId) return
    
    lastVideoIdRef.current = currentVideoId
    const shouldAutoPlay = shouldAutoPlayRef.current || isPlaying
    
    // Always load the video
    playerRef.current.loadVideoById(currentVideoId)
    
    // Auto-play after short delay if requested
    if (shouldAutoPlay) {
      setTimeout(() => {
        if (playerRef.current) {
          playerRef.current.playVideo()
          setIsPlaying(true)
        }
        shouldAutoPlayRef.current = false
      }, 100)
    } else {
      shouldAutoPlayRef.current = false
    }
  }, [currentVideoId, playerReady, isPlaying, setIsPlaying])

  // Handle play/pause
  useEffect(() => {
    if (!playerRef.current || !playerReady) return
    if (isPlaying) {
      playerRef.current.playVideo()
    } else {
      playerRef.current.pauseVideo()
    }
  }, [isPlaying, playerReady])

  // 플레이어 안 보여줄 조건 - portfolio 페이지에서만 표시
  const hidePlayer = !devMode || isHidden || playlist.length === 0 || isPlaylistPage || !isPortfolioPage

  // 음악 창이 사라지거나(페이지 이동, J+L로 끄기) Top 100 모드가 열려 있으면 플레이어 정지
  useEffect(() => {
    if ((hidePlayer || top100) && isPlaying && playerRef.current) {
      playerRef.current.pauseVideo()
      setIsPlaying(false)
    }
  }, [hidePlayer, top100, isPlaying, setIsPlaying])

  // Top 100 작은 창 ↔ 전체 화면
  useEffect(() => { top100MovingRef.current = false }, [location.key])
  const toggleTop100Size = useCallback(() => {
    if (top100MovingRef.current) return
    top100MovingRef.current = true
    if (top100Full) navigate(-1)
    else navigate(location.pathname + location.search + location.hash, { state: { top100: TOP100 } })
  }, [top100Full, navigate, location.pathname, location.search, location.hash])
  const closeTop100 = useCallback(() => {
    if (top100Full) toggleTop100Size()
    setTop100Open(false)
  }, [top100Full, toggleTop100Size])

  // Secret toggle for the playlist: J+L on PC, "jl14" typed into a text field on mobile
  useSecretCombo('JL', () => {
    closeTop100()
    toggleDevMode()
    setIsHidden(false)
  })
  // PC: JL로 음악 창이 떠 있을 때 1, 4를 차례로 누르면 Top 100 작은 창으로 바뀐다. 다시 누르면 음악 창으로 돌아온다.
  useSecretCombo('14', () => {
    if (top100) closeTop100()
    else if (!hidePlayer && windowRef.current?.getBoundingClientRect().width) setTop100Open(true)
  })
  // 모바일(터치 기기): 코드(jl14)로 켜 둔 상태에서 디렉터 페이지의 View Full Portfolio를 누르면 작은 창이 뜬다
  const navigationType = useNavigationType()
  const fromRef = useRef(location.pathname)
  useEffect(() => {
    const from = fromRef.current
    fromRef.current = location.pathname
    if (devMode && navigationType === 'PUSH' && from === '/members/director' && location.pathname === '/members/director/portfolio/profile'
      && window.matchMedia('(pointer: coarse)').matches) setTop100Open(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 페이지를 옮긴 순간에만 본다
  }, [location.pathname])
  useSecretCombo('Escape', () => {
    if (top100Full) toggleTop100Size()
  })
  // 재생목록 페이지는 자체 플레이어가 있으므로 두 음악이 겹치지 않게 닫는다
  if (top100Open && isPlaylistPage) setTop100Open(false)

  // 영상을 누르면 키보드 입력이 유튜브로 들어가 단축키가 듣지 않는다. 마우스가 영상 밖으로 나오면 입력을 되돌린다.
  useEffect(() => {
    if (hidePlayer) return
    const handler = () => {
      if (document.activeElement?.id === 'yt-player') (document.activeElement as HTMLElement).blur()
    }
    document.addEventListener('mousemove', handler)
    return () => document.removeEventListener('mousemove', handler)
  }, [hidePlayer])

  const handleHidePlayer = () => {
    if (playerRef.current) playerRef.current.pauseVideo()
    setIsPlaying(false)
    setIsHidden(true)
  }

  const handlePlayFromQueue = (index: number) => {
    shouldAutoPlayRef.current = true
    setCurrentIndex(index)
    setIsPlaying(true)
    setShowQueue(false)
  }

  // Close queue on click outside
  useEffect(() => {
    if (!showQueue) return
    const handler = (e: MouseEvent) => {
      if (queueRef.current && !queueRef.current.contains(e.target as Node)) setShowQueue(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showQueue])

  // Auto-scroll to current track in queue
  useEffect(() => {
    if (showQueue && queueRef.current) {
      const activeItem = queueRef.current.querySelector('[data-active="true"]')
      if (activeItem) activeItem.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [showQueue, currentIndex])

  return (
    <>
      {/* 떠 있는 버튼과 음악 창. 음악 창은 태블릿·PC에서만 보인다.
          Director 하위 페이지는 화면이 좁을 때 오른쪽 아래에 메뉴 버튼이 있으므로 그 위로 비켜 놓는다. */}
      <div data-floating className={`fixed right-20 z-[9998] flex flex-col items-end gap-12 pointer-events-none *:pointer-events-auto ${location.pathname.startsWith('/members/director/') ? 'bottom-88 lg:bottom-20' : 'bottom-20'} ${top100 ? 'invisible' : ''}`}>
        <FloatingButtons />

        {/* Minimized Button */}
        {!hidePlayer && isMinimized && (
          <div ref={windowRef} className="hidden md:flex items-center gap-8">
            <button onClick={handleHidePlayer} className="flex items-center justify-center w-36 h-36 bg-gray-800 text-gray-500 rounded-full shadow-lg hover:bg-gray-700 hover:text-white transition-all duration-200 border border-gray-700/50" title="Hide playlist" aria-label="Hide playlist">
              <X className="w-16 h-16" />
            </button>
            <button onClick={() => toggleMinimize()} className="group flex items-center gap-14 px-28 py-18 bg-gradient-to-r from-gray-900 to-gray-800 text-white rounded-full shadow-2xl hover:shadow-[0_8px_30px_rgba(214,177,77,0.25)] transition-all duration-300 border border-gray-700/50 hover:scale-105">
              <div className="relative flex items-center justify-center w-52 h-52 rounded-full" style={{backgroundColor: 'rgba(214,177,77,0.12)', border: '2px solid rgba(214,177,77,0.25)'}}>
                <Music loading="lazy" className="w-22 h-22" />
                {isPlaying && <span className="absolute -top-2 -right-2 w-14 h-14 bg-primary rounded-full animate-pulse shadow-lg shadow-primary/50 border-2 border-gray-900" />}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-base font-bold tracking-wide" style={{color: 'rgb(214,177,77)'}}>FINDS</span>
                <span className="text-sm font-medium text-gray-400 max-w-160 truncate">{isPlaying && currentTrack ? currentTrack.title : 'Playlist'}</span>
              </div>
            </button>
          </div>
        )}
        
        {/* Compact UI */}
        {!hidePlayer && !isMinimized && isCompact && (
          <div ref={windowRef} className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-full shadow-2xl overflow-hidden border border-gray-700/50 hidden md:flex items-center gap-10 pl-16 pr-8 py-8 w-[340px]">
            <div className="flex items-center gap-6 flex-1 min-w-0">
              <div className="relative shrink-0">
                <Music loading="lazy" size={16} />
                {isPlaying && <span className="absolute -top-2 -right-2 w-6 h-6 bg-primary rounded-full animate-pulse" />}
              </div>
              <div className="min-w-0 flex-1 overflow-hidden">
                <p className="text-[10px] md:text-[11px] font-semibold truncate" style={{color: 'rgb(214,177,77)'}}>{currentTrack?.artist}</p>
                <div className="overflow-hidden">
                  <p className={`text-xs text-white font-medium ${(currentTrack?.title?.length || 0) > 40 ? 'whitespace-nowrap animate-marquee' : 'truncate'}`}>
                    {currentTrack?.title}{(currentTrack?.title?.length || 0) > 40 ? `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0${currentTrack?.title}` : ''}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button title="Previous" aria-label="Previous" onClick={handlePrevTrack} className="w-28 h-28 shrink-0 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600/50 transition-colors"><SkipBack size={12} className="text-gray-300" /></button>
              <button title={isPlaying ? "Pause" : "Play"} aria-label={isPlaying ? "Pause" : "Play"} onClick={togglePlay} className="w-32 h-32 shrink-0 rounded-full bg-primary/20 flex items-center justify-center hover:bg-primary/30 transition-colors">
                {isPlaying ? <Pause size={12} className="text-primary" /> : <Play size={12} className="text-primary ml-2" />}
              </button>
              <button title="Next" aria-label="Next" onClick={handleNextTrack} className="w-28 h-28 shrink-0 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600/50 transition-colors"><SkipForward size={12} className="text-gray-300" /></button>
              <button onClick={() => setIsCompact(false)} className="w-28 h-28 shrink-0 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600/50 transition-colors" title="Expand" aria-label="Expand"><Maximize2 size={12} className="text-gray-300" /></button>
              <button onClick={toggleMinimize} className="w-28 h-28 shrink-0 rounded-full bg-gray-700/50 flex items-center justify-center hover:bg-gray-600/50 transition-colors" title="Minimize" aria-label="Minimize"><Minus size={12} className="text-gray-300" /></button>
            </div>
          </div>
        )}
        
        {/* Full Player - 항상 렌더링, CSS로만 표시/숨김 (DOM 이동 없음) */}
        <div 
          ref={showFullPlayer ? windowRef : undefined}
          inert={!showFullPlayer}
          className="hidden md:block bg-gradient-to-b from-gray-900 to-gray-950 rounded-2xl shadow-2xl overflow-hidden w-[340px] border border-gray-800/50"
          style={{
            opacity: showFullPlayer ? 1 : 0,
            pointerEvents: showFullPlayer ? 'auto' : 'none',
            position: showFullPlayer ? 'relative' : 'absolute',
            left: showFullPlayer ? 'auto' : '-9999px',
            top: showFullPlayer ? 'auto' : '-9999px',
          }}
        >
          <div className="flex items-center justify-between px-20 py-16 bg-gradient-to-r from-gray-800/80 to-gray-900/80 backdrop-blur-sm border-b border-gray-800/50">
            <div className="flex items-center gap-14">
              <div className="w-44 h-44 rounded-xl flex items-center justify-center shadow-lg overflow-hidden shrink-0" style={{background: 'linear-gradient(135deg, rgb(214,177,77) 0%, rgb(184,150,45) 100%)'}}>
                <Music className="w-20 h-20 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-white tracking-wider">FINDS</span>
                <span className="text-sm font-medium" style={{color: 'rgb(214,177,77)'}}>Playlist</span>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <button onClick={() => setShowQueue(!showQueue)} className={`w-28 h-28 rounded-full flex items-center justify-center transition-colors border ${showQueue ? 'bg-[#D6B14D]/20 border-[#D6B14D]/50 text-[#D6B14D]' : 'bg-gray-800/80 border-gray-700/50 text-gray-500 hover:bg-gray-700'}`} title="Queue" aria-label="Queue"><ListMusic className="w-12 h-12" /></button>
              <button onClick={() => { setIsCompact(true); setShowQueue(false) }} className="w-28 h-28 rounded-full bg-gray-800/80 flex items-center justify-center hover:bg-gray-700 transition-colors border border-gray-700/50" title="Compact" aria-label="Compact"><Minimize2 className="w-12 h-12 text-gray-500" /></button>
              <button onClick={() => { toggleMinimize(); setShowQueue(false) }} className="w-28 h-28 rounded-full bg-gray-800/80 flex items-center justify-center hover:bg-gray-700 transition-colors border border-gray-700/50" title="Minimize" aria-label="Minimize"><Minus className="w-12 h-12 text-gray-500" /></button>
            </div>
          </div>

          {/* Queue Panel */}
          {showQueue && (
            <div ref={queueRef} className="border-b border-gray-800/50 bg-gray-950/95 backdrop-blur-sm">
              <div className="flex items-center justify-between px-20 py-12 border-b border-gray-800/30">
                <div className="flex items-center gap-10">
                  <span className="text-[11px] font-semibold tracking-wider" style={{color: '#D6B14D'}}>Queue</span>
                  <span className="px-8 py-2 rounded-full text-[10px] md:text-[11px] font-bold tabular-nums" style={{backgroundColor: 'rgba(214,177,77,0.12)', color: '#D6B14D'}}>{playlist.length}</span>
                </div>
                <button onClick={() => setShowQueue(false)} className="text-gray-600 hover:text-gray-400 transition-colors p-4"><X className="w-10 h-10" /></button>
              </div>
              <div className="max-h-[240px] overflow-y-auto overscroll-contain" style={{scrollbarWidth: 'thin', scrollbarColor: '#374151 transparent'}}>
                {trackInfo.map((track, index) => {
                  const isCurrent = index === currentIndex
                  const isUpcoming = index > currentIndex
                  return (
                    <button
                      key={index}
                      onClick={() => handlePlayFromQueue(index)}
                      data-active={isCurrent ? 'true' : undefined}
                      className={`w-full flex items-center gap-12 px-20 py-10 text-left transition-all duration-150 group ${
                        isCurrent
                          ? 'bg-[#D6B14D]/10'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      {/* Track number / playing indicator */}
                      <div className="w-24 flex items-center justify-center shrink-0">
                        {isCurrent && isPlaying ? (
                          <div className="flex items-center gap-[2px]">
                            <div className="w-[2px] h-8 rounded-full animate-pulse" style={{backgroundColor: '#D6B14D', animationDelay: '0ms'}} />
                            <div className="w-[2px] h-12 rounded-full animate-pulse" style={{backgroundColor: '#D6B14D', animationDelay: '150ms'}} />
                            <div className="w-[2px] h-6 rounded-full animate-pulse" style={{backgroundColor: '#D6B14D', animationDelay: '300ms'}} />
                          </div>
                        ) : isCurrent ? (
                          <Pause className="w-10 h-10" style={{color: '#D6B14D'}} />
                        ) : (
                          <>
                            <span className="text-[11px] text-gray-600 font-medium group-hover:hidden">{index + 1}</span>
                            <Play className="w-10 h-10 text-gray-500 hidden group-hover:block" />
                          </>
                        )}
                      </div>
                      {/* Artist + Title */}
                      <div className="flex-1 min-w-0">
                        <p className={`text-[11px] font-semibold truncate ${isCurrent ? 'text-white' : isUpcoming ? 'text-gray-300' : 'text-gray-500'}`}>
                          {track.title}
                        </p>
                        <p className={`text-[10px] md:text-[11px] truncate ${isCurrent ? 'text-[#D6B14D]' : 'text-gray-600'}`}>
                          {track.artist}
                        </p>
                      </div>
                      {/* Current indicator dot */}
                      {isCurrent && (
                        <div className="w-6 h-6 rounded-full shrink-0" style={{backgroundColor: '#D6B14D', boxShadow: '0 0 8px rgba(214,177,77,0.5)'}} />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {currentTrack && (
            <div className="px-16 py-12 border-b border-gray-800/50 overflow-hidden">
              <p className="text-xs font-bold tracking-wider mb-1" style={{color: 'rgb(214,177,77)'}}>{currentTrack.artist}</p>
              <div className="overflow-hidden">
                <p className={`text-white text-[15px] font-semibold ${currentTrack.title.length > 35 ? 'whitespace-nowrap animate-marquee' : 'truncate'}`}>
                  {currentTrack.title}{currentTrack.title.length > 35 ? `\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0${currentTrack.title}` : ''}
                </p>
              </div>
            </div>
          )}

          {/* Video Area - yt-player가 항상 여기에 있음 */}
          <div className="relative aspect-video bg-black">
            <div id="yt-player" style={{width: '100%', height: '100%'}} />
          </div>

          <div className="px-20 py-16 bg-gradient-to-t from-gray-950 to-gray-900 border-t border-gray-800/50">
            <div className="flex items-center justify-center gap-20 mb-12">
              <button onClick={handlePrevTrack} className="w-44 h-44 rounded-full bg-gray-800/60 flex items-center justify-center hover:bg-gray-700 transition-all duration-200 border border-gray-700/30" title="Previous" aria-label="Previous"><SkipBack className="w-20 h-20 text-gray-300" /></button>
              <button onClick={togglePlay} className="w-56 h-56 rounded-full flex items-center justify-center hover:scale-105 transition-transform duration-200 shadow-lg" style={{background: 'linear-gradient(135deg, rgb(214,177,77) 0%, rgb(184,150,45) 100%)', boxShadow: '0 4px 20px rgba(214,177,77,0.35)'}} title={isPlaying ? "Pause" : "Play"} aria-label={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? <Pause className="w-24 h-24 text-white" /> : <Play className="w-24 h-24 text-white ml-2" />}
              </button>
              <button onClick={handleNextTrack} className="w-44 h-44 rounded-full bg-gray-800/60 flex items-center justify-center hover:bg-gray-700 transition-all duration-200 border border-gray-700/30" title="Next" aria-label="Next"><SkipForward className="w-20 h-20 text-gray-300" /></button>
            </div>
            <div className="flex items-center justify-center">
              <span className="text-sm text-gray-500 font-medium tracking-wide">{currentIndex + 1} <span className="text-gray-600 mx-1">/</span> {playlist.length}</span>
            </div>
          </div>
        </div>
      </div>
      <Top100Overlay open={top100} full={top100Full} onToggleSize={toggleTop100Size} onClose={closeTop100} />
    </>
  )
})

export const App = () => {
  const location = useLocation();
  usePageNavigation();

  return (
    <>
      <GlobalMusicPlayer />
      <DataLoadNotice />
      <RouteErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="w-24 h-24 border-2 border-[#D6B14D] border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/publications" element={<Publications />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/about/introduction" element={<AboutIntroduction />} />
          <Route path="/about/research" element={<AboutResearch />} />
          <Route path="/about/honors" element={<AboutHonors />} />
          <Route path="/about/location" element={<AboutLocation />} />
          <Route path="/members/director" element={<MembersDirector />} />
          <Route path="/members/director/portfolio/profile" element={<MembersDirectorPortfolio />} />
          <Route path="/members/director/portfolio/academic" element={<MembersDirectorPortfolioAcademic />} />
          <Route path="/members/director/portfolio/activities" element={<MembersDirectorPortfolioActivities />} />
          <Route path="/members/director/activities" element={<MembersDirectorActivities />} />
          <Route path="/members/director/academic" element={<MembersDirectorAcademic />} />
          <Route path="/members/current" element={<MembersCurrent />} />
          <Route path="/members/alumni" element={<MembersAlumni />} />
          <Route path="/members/detail/:id" element={<MembersDetail />} />
          <Route path="/archives/news" element={<ArchivesNews />} />
          <Route path="/archives/notice" element={<ArchivesNotice />} />
          <Route path="/archives/gallery" element={<ArchivesGallery />} />
          <Route path="/archives/playlist" element={<ArchivesPlaylist />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      </RouteErrorBoundary>
    </>
  );
};
