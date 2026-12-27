import { loaders } from '@/pages/app/loaders'
import { preloadBanner, type BannerName } from '@/components/common/BannerImage'

// 주소마다 필요한 페이지 코드와 배너
const PAGES: [RegExp, keyof typeof loaders, BannerName?][] = [
  [/^\/$/, 'Home'],
  [/^\/publications$/, 'Publications', 'publications'],
  [/^\/projects$/, 'Projects', 'projects'],
  [/^\/about\/introduction$/, 'AboutIntroduction', 'intro'],
  [/^\/about\/research$/, 'AboutResearch', 'intro'],
  [/^\/about\/honors$/, 'AboutHonors', 'honors'],
  [/^\/about\/location$/, 'AboutLocation', 'location'],
  [/^\/members\/director$/, 'MembersDirector', 'director'],
  [/^\/members\/director\/portfolio\/profile$/, 'MembersDirectorPortfolio', 'director'],
  [/^\/members\/director\/portfolio\/academic$/, 'MembersDirectorPortfolioAcademic', 'director'],
  [/^\/members\/director\/portfolio\/activities$/, 'MembersDirectorPortfolioActivities', 'director'],
  [/^\/members\/director\/activities$/, 'MembersDirectorActivities', 'director'],
  [/^\/members\/director\/academic$/, 'MembersDirectorAcademic', 'director'],
  [/^\/members\/current$/, 'MembersCurrent', 'current'],
  [/^\/members\/alumni$/, 'MembersAlumni', 'alumni'],
  [/^\/members\/detail\//, 'MembersDetail', 'current'],
  [/^\/archives\/news$/, 'ArchivesNews', 'news'],
  [/^\/archives\/notice$/, 'ArchivesNotice', 'notice'],
  [/^\/archives\/gallery$/, 'ArchivesGallery', 'gallery'],
  [/^\/archives\/playlist$/, 'ArchivesPlaylist'],
]

// 처음 들어온 페이지는 바로, 다른 페이지는 링크에 마우스를 올리거나 손을 댄 순간 미리 받아 둔다.
export const initPagePreload = (basename: string) => {
  const base = basename === '/' ? '' : basename
  const preload = (pathname: string) => {
    if (base && !pathname.startsWith(base)) return
    const path = pathname.slice(base.length).replace(/\/+$/, '') || '/'
    const page = PAGES.find(([pattern]) => pattern.test(path))
    if (!page) return
    if (page[2]) preloadBanner(page[2])
    loaders[page[1]]().catch(() => undefined) // 실패하면 실제로 들어갈 때 다시 받는다
  }
  preload(window.location.pathname)

  const onIntent = (e: Event) => {
    const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
    if (link && link.origin === window.location.origin && link.target !== '_blank') preload(link.pathname)
  }
  for (const name of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(name, onIntent, { passive: true })
}
