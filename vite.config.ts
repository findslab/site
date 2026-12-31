import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path';
import fs from 'fs';
import { PAGE_TITLES } from './src/data/pageTitles';

const SITE_URL = 'https://findslab.github.io/site'

// 페이지마다 HTML을 하나씩 만든다(publications.html 등). GitHub Pages는 /publications 주소에 이 파일을 바로 보여 준다.
// 없으면 404.html을 거쳐 홈으로 갔다가 들어가므로 느리고, 카카오톡 미리보기와 검색에도 페이지가 잡히지 않는다.
// 재생목록과 포트폴리오는 공개 메뉴에 없으므로 만들지 않는다(주소로 들어오면 전처럼 404.html을 거쳐 열린다).
const pageHtml = (): Plugin => ({
  name: 'page-html',
  apply: 'build',
  closeBundle() {
    const out = path.resolve(__dirname, 'dist')
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    const pages: Record<string, string> = { ...PAGE_TITLES, '/members/director/academic': 'Director', '/members/director/activities': 'Director' }
    delete pages['/archives/playlist']
    for (const [route, name] of Object.entries(pages)) {
      const title = `${name} | FINDS Lab`.replace(/&/g, '&amp;')
      const page = html
        .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${title}`)
        .replace(/(<meta property="og:url" content="|<link rel="canonical" href=")[^"]*/g, `$1${SITE_URL}${route}`)
      const file = path.join(out, `${route}.html`)
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, page)
    }
  },
})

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
          query: ['@tanstack/react-query'],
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
