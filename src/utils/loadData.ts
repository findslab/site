import type { Publication } from '@/types/data'

// public/data의 JSON을 한 번만 받아 모든 페이지가 함께 쓴다. 페이지를 오갈 때 다시 받지 않는다.
// 돌려주는 값은 여러 화면이 같이 쓰므로 고치지 않는다. 정렬하거나 덧붙일 때는 복사해서 쓴다([...data].sort()).
// 개발 화면(pnpm dev)에서는 값을 얼려 두어, 실수로 고치면 바로 오류가 난다.
const BASE = `${import.meta.env.BASE_URL || '/'}data/`
const cache = new Map<string, Promise<unknown>>()
const ready = new Map<string, unknown>() // 이미 받은 값. 기다리지 않고 바로 꺼내 쓸 때 본다.

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const child of Object.values(value)) deepFreeze(child)
  }
  return value
}

const parse = (text: string) => {
  try {
    return JSON.parse(text)
  } catch {
    // 사람이 쓴 JSON의 끝 쉼표는 지우고 다시 읽는다
    return JSON.parse(text.replace(/,(\s*[}\]])/g, '$1'))
  }
}

// 배포 직후 등 캐시가 어긋나 JSON이 아닌 응답을 받으면 캐시를 우회해 최대 2번 더 받는다.
// 파일이 없다는 답(404)은 다시 받아도 같으므로 바로 끝낸다.
const fetchJson = async (file: string, retry: boolean) => {
  let lastError: unknown
  for (let attempt = 0; attempt < (retry ? 3 : 1); attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 400 * attempt))
    try {
      const url = BASE + file
      const response = await fetch(attempt === 0 ? url : `${url}?v=${Date.now()}`, attempt === 0 ? undefined : { cache: 'no-store' })
      if (response.status === 404) throw Object.assign(new Error(`HTTP 404 ${file}`), { missing: true })
      if (!response.ok) throw new Error(`HTTP ${response.status} ${file}`)
      const data = parse(await response.text())
      return import.meta.env.DEV ? deepFreeze(data) : data
    } catch (error) {
      lastError = error
      if ((error as { missing?: boolean }).missing) break
    }
  }
  throw lastError
}

// 처음 들어온 페이지에서는 첫 화면(머리말·배너·뼈대)이 그려진 뒤에 값을 넘긴다.
// 값이 먼저 와 있으면 React가 뼈대와 내용을 한 번에 그리느라 첫 화면이 늦게 뜬다(실측: 느린 휴대폰에서 0.2초).
// 첫 화면이 뜬 뒤(페이지를 오갈 때)에는 바로 넘겨, 뼈대가 잠깐 비치는 깜빡임이 없다.
let painted = false
try {
  new PerformanceObserver((list, observer) => {
    if (list.getEntriesByName('first-contentful-paint').length) { painted = true; observer.disconnect() }
  }).observe({ type: 'paint', buffered: true })
} catch {
  painted = true
}
const nextPaint = () => new Promise<void>((resolve) => {
  const done = () => { painted = painted || document.visibilityState === 'visible'; resolve() }
  requestAnimationFrame(() => setTimeout(done))
  setTimeout(resolve, 150) // 가려진 탭에서는 그리기가 멈추므로 기다리지 않는다
})

// 받지 못한 경우(오프라인, 서버 오류)를 화면에 알린다(components/common/DataLoadNotice).
// 파일이 없다는 답(404), 실패해도 다른 파일로 대신하는 요청(retry: false), 없어도 페이지를 보는 데 지장이 없는 요청(quiet: true)은 알리지 않는다.
export const DATA_LOAD_FAILED = 'finds:data-load-failed'
const reportFailure = (error: unknown) => {
  if (!(error as { missing?: boolean }).missing) window.dispatchEvent(new Event(DATA_LOAD_FAILED))
}

const request = (file: string, retry: boolean) => {
  let pending = cache.get(file)
  if (!pending) {
    pending = fetchJson(file, retry)
    cache.set(file, pending)
    pending.then((data) => ready.set(file, data), () => cache.delete(file)) // 실패는 남겨 두지 않는다. 다음에 다시 받는다.
  }
  return pending
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 파일마다 모양이 달라 받는 쪽에서 타입을 붙인다
export const loadData = <T = any>(file: string, { retry = true, quiet = false } = {}): Promise<T> => {
  const pending = request(file, retry)
  if (retry && !quiet) pending.catch(reportFailure)
  if (painted) return pending as Promise<T>
  return pending.then(async (data) => {
    if (!painted) await nextPaint()
    return data
  }) as Promise<T>
}

// 이미 받아 둔 값을 기다리지 않고 꺼낸다. 아직 없으면 undefined.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- loadData와 같다
export const peekData = <T = any>(file: string) => ready.get(file) as T | undefined

// 곧 쓸 파일을 미리 받아 둔다(utils/preloadPage). 실패해도 실제로 쓸 때 다시 받으므로 알리지 않고 넘어간다.
export const preloadData = (files: readonly string[]) => {
  for (const file of files) {
    if (file === 'pubs.json') request('pubs.lite.json', false).catch(() => request('pubs.json', true)).catch(() => undefined)
    else request(file, true).catch(() => undefined)
  }
}

// ── 논문 목록 ──
// 빌드할 때 pubs.json에서 두 파일을 만든다(vite.config.ts의 pageHtml).
//   pubs.lite.json        목록에 필요한 내용. 인용문이 빠져 크기가 40% 정도다.
//   pubs.cite.<해시>.json  인용문. Cite를 누를 때만 받는다.
// 개발 화면처럼 두 파일이 없으면 pubs.json을 그대로 쓴다.
type Citations = Publication['citations']
type PubsLite = { cite: string; items: Publication[] }
type CiteEntry = [Citations, Citations | null]

let liteCiteFile: string | null = null
export const loadPubs = (): Promise<Publication[]> =>
  loadData<PubsLite>('pubs.lite.json', { retry: false })
    .then((lite) => {
      liteCiteFile = lite.cite
      return lite.items
    })
    .catch(() => loadData<Publication[]>('pubs.json'))

const sameWork = (a: Publication, b: Publication) =>
  a.title === b.title && a.published_date === b.published_date && a.type === b.type && a.venue === b.venue

export const loadCitations = async (pub: Publication): Promise<{ citation: Citations; proceedings?: Citations }> => {
  if (pub.citations) return { citation: pub.citations, proceedings: pub.citations_proceedings }
  try {
    if (liteCiteFile == null || pub.cite == null) throw new Error('no citation file')
    const entry = (await loadData<CiteEntry[]>(liteCiteFile, { retry: false }))[pub.cite]
    return { citation: entry[0], proceedings: entry[1] ?? undefined }
  } catch {
    // 새 버전이 배포되어 인용문 파일 이름이 바뀐 경우: 전체 파일에서 같은 논문을 찾는다
    const found = (await loadData<Publication[]>('pubs.json')).find((item) => sameWork(item, pub))
    if (!found?.citations) throw new Error('citation not found')
    return { citation: found.citations, proceedings: found.citations_proceedings }
  }
}

// 인용문을 이미 받아 두었으면 바로 돌려준다(창이 열리자마자 내용이 보인다)
export const peekCitations = (pub: Publication): { citation: Citations; proceedings?: Citations } | null => {
  if (pub.citations) return { citation: pub.citations, proceedings: pub.citations_proceedings }
  const entry = liteCiteFile != null && pub.cite != null ? (ready.get(liteCiteFile) as CiteEntry[] | undefined)?.[pub.cite] : undefined
  return entry ? { citation: entry[0], proceedings: entry[1] ?? undefined } : null
}

// Cite 단추에 손을 대는 순간 인용문 파일을 받아 두어, 창이 열릴 때 기다리지 않게 한다
export const preloadCitations = () => {
  if (liteCiteFile) loadData(liteCiteFile, { retry: false }).catch(() => undefined)
}
