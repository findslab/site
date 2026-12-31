// 주소별 페이지 이름. 브라우저 탭 이름과, 빌드할 때 만드는 페이지별 HTML(vite.config.ts)의 제목이 함께 쓴다.
export const PAGE_TITLES: Record<string, string> = {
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
