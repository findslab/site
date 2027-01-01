import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path';
import fs from 'fs';
import { createHash } from 'crypto';
import { PAGE_TITLES } from './src/data/pageTitles';
import { parseMarkdown } from './src/utils/parseMarkdown';

const SITE_URL = 'https://findslab.github.io/site'

// 페이지마다 HTML을 하나씩 만든다(publications.html 등). GitHub Pages는 /publications 주소에 이 파일을 바로 보여 준다.
// 없으면 404.html을 거쳐 홈으로 갔다가 들어가므로 느리고, 카카오톡 미리보기와 검색에도 페이지가 잡히지 않는다.
// 재생목록과 포트폴리오는 공개 메뉴에 없으므로 만들지 않는다(주소로 들어오면 전처럼 404.html을 거쳐 열린다).
// 멤버 페이지(/members/detail/<id>)는 멤버 파일마다 하나씩 만든다.
// 논문 목록을 목록용과 인용문으로 나눈다(src/utils/loadData.ts가 읽는다). 원본 pubs.json도 그대로 둔다.
//   pubs.lite.json        인용문을 뺀 목록. 크기가 40% 정도라 Publications와 Director 페이지가 빨리 뜬다.
//   pubs.cite.<해시>.json  인용문. Cite를 누를 때만 받는다. 내용이 바뀌면 이름도 바뀌어 목록과 어긋나지 않는다.
const splitPubs = (out: string) => {
  const pubs = JSON.parse(fs.readFileSync(path.join(out, 'data/pubs.json'), 'utf8')) as Record<string, unknown>[]
  const cites = JSON.stringify(pubs.map((pub) => [pub.citations, pub.citations_proceedings ?? null]))
  const citeFile = `pubs.cite.${createHash('sha1').update(cites).digest('hex').slice(0, 8)}.json`
  const items = pubs.map((pub, cite) => {
    const item: Record<string, unknown> = { ...pub, cite }
    delete item.citations
    delete item.citations_proceedings
    return item
  })
  fs.writeFileSync(path.join(out, 'data', citeFile), cites)
  fs.writeFileSync(path.join(out, 'data/pubs.lite.json'), JSON.stringify({ cite: citeFile, items }))
}

// 글 목록(News·Notice·Gallery)의 index.json에 글마다의 머리말(제목·날짜·분류 등)을 함께 넣는다.
// 없으면 목록 하나를 그리려고 글 파일을 하나씩 모두 받아야 한다(News는 22번). 넣어 두면 한 번에 끝난다.
// 원본(public/data)은 그대로 두고 빌드 결과만 바꾼다. 개발 화면처럼 items가 없으면 전처럼 글 파일을 하나씩 읽는다.
const listItems = (out: string) => {
  for (const [kind, key, toFile] of [
    ['news', 'files', (name: string) => name],
    ['notice', 'files', (name: string) => name],
    ['gallery', 'folders', (name: string) => `${name}/index.md`],
  ] as const) {
    const indexFile = path.join(out, 'data', kind, 'index.json')
    const index = JSON.parse(fs.readFileSync(indexFile, 'utf8')) as Record<string, unknown>
    const items = ((index[key] as string[] | undefined) ?? []).flatMap((name) => {
      const file = path.join(out, 'data', kind, toFile(name))
      return fs.existsSync(file) ? [{ name, data: parseMarkdown(fs.readFileSync(file, 'utf8')).data }] : []
    })
    fs.writeFileSync(indexFile, JSON.stringify({ ...index, items }))
  }
}

const pageHtml = (): Plugin => {
  let out = ''
  return {
  name: 'page-html',
  apply: 'build',
  configResolved(config) {
    out = path.resolve(config.root, config.build.outDir)
  },
  closeBundle() {
    splitPubs(out)
    listItems(out)
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    const pages: Record<string, string> = { ...PAGE_TITLES, '/members/director/academic': 'Director', '/members/director/activities': 'Director' }
    delete pages['/archives/playlist']
    const write = (route: string, page: string) => {
      const file = path.join(out, `${route}.html`)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, page.replace(/(<meta property="og:url" content="|<link rel="canonical" href=")[^"]*/g, `$1${SITE_URL}${route}`))
    }
    for (const [route, name] of Object.entries(pages)) {
      const title = `${name} | FINDS Lab`.replace(/&/g, '&amp;')
      write(route, html
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${title}`))
    }
    // 멤버 페이지(/members/detail/<id>)도 만든다. 주소로 바로 들어오거나 새로고침할 때 404.html을 거치지 않는다(실측: 0.1~0.2초 빠르다).
    // 제목은 홈과 같게 두고, 이름은 화면이 뜬 뒤 detail.tsx가 탭에 넣는다. 내린 멤버(status: removed)는 만들지 않는다.
    const members = path.join(out, 'data/members')
    for (const name of fs.readdirSync(members)) {
      if (!name.endsWith('.json')) continue
      if (JSON.parse(fs.readFileSync(path.join(members, name), 'utf8')).status === 'removed') continue
      write(`/members/detail/${name.slice(0, -5)}`, html)
    }
  },
  }
}

export default defineConfig({
  plugins: [react(), pageHtml()],
  base: '/site/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          ui: ['lucide-react', 'zustand'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    minify: 'esbuild',
    target: 'es2020',
    cssMinify: true,
    assetsInlineLimit: 4096,
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
  },
})
