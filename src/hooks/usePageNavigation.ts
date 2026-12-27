import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const SITE = 'FINDS Lab'
const HOME_TITLE = document.title
const EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
const TITLES: Record<string, string> = {
  '/publications': 'Publications',
  '/projects': 'Projects',
  '/about/introduction': 'Introduction',
  '/about/research': 'Research Areas',
  '/about/honors': 'Honors & Awards',
  '/about/location': 'Location',
  '/members/director': 'Director',
  '/members/current': 'Current Members',
  '/members/alumni': 'Alumni',
  '/archives/news': 'News',
  '/archives/notice': 'Notice',
  '/archives/gallery': 'Gallery',
  '/archives/playlist': 'Playlist',
}

// 탭 이름: "Publications | FINDS Lab". 회원 페이지는 이름을 안 뒤에 detail.tsx가 넣는다.
export const setPageTitle = (name?: string) => {
  document.title = name ? `${name} | ${SITE}` : HOME_TITLE
}

// 페이지를 옮기면 맨 위에서 시작하고, 뒤로·앞으로 가면 보던 자리로 돌아간다.
export const usePageNavigation = () => {
  const { pathname, key } = useLocation()
  const type = useNavigationType()
  const positions = useRef(new Map<string, number>())
  const keyRef = useRef(key)
  const restoring = useRef(false)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    const save = () => { if (!restoring.current) positions.current.set(keyRef.current, window.scrollY) }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [])

  // 화면이 바뀌며 페이지가 짧아질 때 나는 스크롤이 이전 페이지의 자리로 적히지 않도록 화면을 그리기 전에 처리한다(Safari).
  // Top 100 전체 화면처럼 같은 페이지에서 기록만 바뀌면 자리를 그대로 이어받는다
  useLayoutEffect(() => {
    if (keyRef.current === key) return
    if (!positions.current.has(key)) positions.current.set(key, window.scrollY)
    keyRef.current = key
  }, [key])

  useLayoutEffect(() => {
    setPageTitle(TITLES[pathname] ?? (pathname.startsWith('/members/director/') ? 'Director' : undefined))
    const target = type === 'POP' ? positions.current.get(key) ?? 0 : 0
    window.scrollTo(0, 0)
    positions.current.set(key, target)
    if (!target) return

    // 목록을 불러와 페이지가 충분히 길어질 때까지 기다리고, 자리가 잠시 유지되면 끝낸다. 그사이 직접 움직이면 그만둔다.
    restoring.current = true
    let steady = 0
    const started = Date.now()
    const stop = () => {
      restoring.current = false
      window.clearInterval(timer)
      for (const name of EVENTS) window.removeEventListener(name, stop)
    }
    const timer = window.setInterval(() => {
      const reachable = document.documentElement.scrollHeight - window.innerHeight >= target
      if (reachable && Math.abs(window.scrollY - target) > 1) { window.scrollTo(0, target); steady = 0 }
      else steady = reachable ? steady + 1 : 0
      if (steady > 10 || Date.now() - started > 3000) stop()
    }, 50)
    for (const name of EVENTS) window.addEventListener(name, stop, { passive: true })
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 페이지가 바뀔 때만 움직인다
  }, [pathname])
}
