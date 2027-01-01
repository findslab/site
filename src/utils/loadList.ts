import { loadData, peekData } from '@/utils/loadData'
import { parseMarkdown } from '@/utils/parseMarkdown'

// ── 글 목록 (News·Notice·Gallery) ──
// 빌드할 때 index.json에 글마다의 머리말(제목·날짜·분류 등)을 items로 넣어 둔다(vite.config.ts의 listItems).
// 목록은 이 파일 하나로 그린다. 개발 화면처럼 items가 없으면 글 파일을 하나씩 읽어 같은 모양으로 만든다.
export type ListKind = 'news' | 'notice' | 'gallery'
export type ListEntry = { name: string; data: Record<string, string | string[]> }
type ListIndex = { files?: string[]; folders?: string[]; items?: ListEntry[] }

const BASE = `${import.meta.env.BASE_URL || '/'}data/`
const indexFile = (kind: ListKind) => `${kind}/index.json`
const first = <T>(list: readonly T[], limit?: number) => (limit ? list.slice(0, limit) : [...list])

// limit을 주면 앞에서부터 그만큼만(홈의 최신 글 2개)
export const loadList = async (kind: ListKind, limit?: number): Promise<ListEntry[]> => {
  const index = await loadData<ListIndex>(indexFile(kind))
  if (index.items) return first(index.items, limit)
  const entries = await Promise.all(
    first(index.files ?? index.folders ?? [], limit).map(async (name) => {
      try {
        const response = await fetch(`${BASE}${kind}/${kind === 'gallery' ? `${name}/index.md` : name}`)
        if (!response.ok) return null
        return { name, data: parseMarkdown(await response.text()).data }
      } catch {
        return null
      }
    })
  )
  return entries.filter((entry): entry is ListEntry => entry !== null)
}

// 이미 받아 둔 목록을 기다리지 않고 꺼낸다. 아직 없으면 undefined.
export const peekList = (kind: ListKind, limit?: number): ListEntry[] | undefined => {
  const items = peekData<ListIndex>(indexFile(kind))?.items
  return items && first(items, limit)
}
