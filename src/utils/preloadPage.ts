import { loaders } from '@/pages/app/loaders'
import { preloadBanner, type BannerName } from '@/components/common/BannerImage'
import { preloadHeroFirst } from '@/components/common/heroImage'
import { preloadData } from '@/utils/loadData'

// 주소마다 필요한 페이지 코드, 배너, 데이터(public/data의 파일 이름). 홈은 배너 대신 첫 화면 그림을 받는다.
const PAGES: [RegExp, keyof typeof loaders, BannerName?, string[]?][] = [
  [/^\/$/, 'Home', undefined, ['news/index.json', 'notice/index.json']],
  [/^\/publications$/, 'Publications', 'publications', ['pubs.json', 'authors.json', 'journalmetrics.json', 'indexing.json']],
  [/^\/projects$/, 'Projects', 'projects', ['projects.json']],
  [/^\/about\/introduction$/, 'AboutIntroduction', 'intro'],
  [/^\/about\/research$/, 'AboutResearch', 'intro'],
  [/^\/about\/honors$/, 'AboutHonors', 'honors', ['honors.json']],
  [/^\/about\/location$/, 'AboutLocation', 'location'],
  [/^\/members\/director$/, 'MembersDirector', 'director', ['scholar.json', 'pubs.json', 'projects.json', 'lectures.json', 'honors.json', 'academicactivities.json']],
  [/^\/members\/director\/portfolio\/profile$/, 'MembersDirectorPortfolio', 'director', ['pubs.json', 'projects.json', 'lectures.json']],
  [/^\/members\/director\/portfolio\/academic$/, 'MembersDirectorPortfolioAcademic', 'director', ['pubs.json', 'authors.json', 'scholar.json', 'projects.json', 'lectures.json', 'academicactivities.json']],
  [/^\/members\/director\/portfolio\/activities$/, 'MembersDirectorPortfolioActivities', 'director', ['academicactivities.json', 'mentees.json', 'honors.json', 'pubs.json']],
  [/^\/members\/director\/activities$/, 'MembersDirectorActivities', 'director', ['academicactivities.json', 'mentees.json', 'honors.json', 'pubs.json']],
  [/^\/members\/director\/academic$/, 'MembersDirectorAcademic', 'director', ['pubs.json', 'authors.json', 'scholar.json', 'projects.json', 'lectures.json', 'academicactivities.json']],
  [/^\/members\/current$/, 'MembersCurrent', 'current'],
  [/^\/members\/alumni$/, 'MembersAlumni', 'alumni', ['alumni.json']],
  [/^\/members\/detail\//, 'MembersDetail', 'current'],
  [/^\/archives\/news$/, 'ArchivesNews', 'news', ['news/index.json']],
  [/^\/archives\/notice$/, 'ArchivesNotice', 'notice', ['notice/index.json']],
  [/^\/archives\/gallery$/, 'ArchivesGallery', 'gallery', ['gallery/index.json']],
  [/^\/archives\/playlist$/, 'ArchivesPlaylist'],
]

const isList = (file: string) => file.endsWith('/index.json')

// 처음 들어온 페이지는 바로, 다른 페이지는 링크에 마우스를 올리거나 손을 댄 순간 미리 받아 둔다.
export const initPagePreload = (basename: string) => {
  const base = basename === '/' ? '' : basename
  const preload = (pathname: string, first = false) => {
    if (base && !pathname.startsWith(base)) return
    const path = pathname.slice(base.length).replace(/\/+$/, '') || '/'
    const page = PAGES.find(([pattern]) => pattern.test(path))
    if (!page) return
    if (page[2]) preloadBanner(page[2])
    if (page[1] === 'Home') preloadHeroFirst()
    // 멤버 페이지: 그 멤버의 파일(1KB 안팎)을 코드와 함께 받는다
    if (page[1] === 'MembersDetail') preloadData([`members/${path.split('/').pop()}.json`])
    const code = loaders[page[1]]()
    code.catch(() => undefined) // 실패하면 실제로 들어갈 때 다시 받는다
    const data = page[3]
    if (!data) return
    // 링크에 손을 댄 경우: 아직 화면을 바꾸기 전이므로 데이터도 바로 받아 둔다.
    // 처음 들어온 페이지: 코드와 배너가 먼저다. 느린 회선에서 데이터가 이 둘과 회선을 나눠 쓰면 첫 화면이 늦어지므로(실측) 코드가 도착한 뒤에 받는다.
    // 글 목록(index.json)은 1~2KB라 회선을 다투지 않으므로 바로 받는다. 홈은 이 목록이 와 있으면 나침반 화면을 건너뛴다.
    if (!first) return preloadData(data)
    preloadData(data.filter(isList))
    code.then(() => preloadData(data.filter((file) => !isList(file))), () => undefined)
  }
  preload(window.location.pathname, true)

  const onIntent = (e: Event) => {
    const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
    if (link && link.origin === window.location.origin && link.target !== '_blank') preload(link.pathname)
  }
  for (const name of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(name, onIntent, { passive: true })
}
