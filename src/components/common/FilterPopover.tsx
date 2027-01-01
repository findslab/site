// 목록 페이지(Publications, Projects, Lectures, News, Notice, Gallery, Honors) 공통 필터 팝업
// - 팝업 안에서 고르는 값은 임시(draft)로만 바뀌고, [Apply]를 눌러야 목록에 반영된다.
// - [Apply] 버튼에 적용 시 결과 수를 미리 보여 준다. 결과가 0건이면 누를 수 없다.
// - X·바깥 클릭·Esc·[Cancel]은 고른 값을 버리고 닫는다. [Reset]은 임시 선택만 모두 지운다.
// - 필터 버튼에는 적용 중인 필터 개수를 숫자로 표시한다.
import {useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode} from 'react'
import {SlidersHorizontal, X} from 'lucide-react'
import {useBackToClose} from '@/hooks/useBackToClose'
import {countSelected, emptyLike, sameSelection, toggleIn, type FilterState} from './filterUtils'

type Props<T extends FilterState> = {
  applied: T
  onApply: (next: T) => void
  /** draft 상태로 적용했을 때 결과 수 (검색어 포함) */
  countFor: (draft: T) => number
  /** 팝업 폭 (Tailwind 클래스) */
  widthClass?: string
  /** 팝업 본문: draft 와 토글 함수를 받아 선택지를 그린다 */
  children: (draft: T, toggle: (key: keyof T, value: string) => void) => ReactNode
}

export function FilterPopover<T extends FilterState>({applied, onApply, countFor, widthClass = 'sm:w-[400px]', children}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<T>(applied)
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const appliedCount = countSelected(applied)
  const draftCount = countSelected(draft)
  const dirty = !sameSelection(draft, applied)
  const results = open ? countFor(draft) : 0

  const openPanel = () => { setDraft(applied); setOpen(true) }
  const close = () => { setOpen(false); triggerRef.current?.focus() }
  useBackToClose(open, close)
  const apply = () => { onApply(draft); setOpen(false); triggerRef.current?.focus() }

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close() } }
    // 팝업·필터 버튼 밖을 누르면 닫는다 (상단 메뉴처럼 바깥 막(overlay)보다 위에 있는 곳 포함)
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (panelRef.current?.contains(t) || triggerRef.current?.contains(t) || overlayRef.current === t) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    panelRef.current?.focus({preventScroll: true})
    // 화면 아래로 잘리면 팝업이 보이도록 살짝 스크롤
    panelRef.current?.scrollIntoView({block: 'nearest', behavior: 'smooth'})
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => (open ? close() : openPanel())}
        className={`w-full sm:w-auto flex items-center justify-center gap-8 px-12 md:px-16 py-12 md:py-16 border rounded-xl text-sm md:text-base transition-all ${
          open || appliedCount > 0
            ? 'bg-primary/5 border-primary text-primary font-medium'
            : 'bg-white border-gray-100 text-gray-500 hover:bg-gray-50'
        }`}
      >
        Filters
        {appliedCount > 0 && (
          <span className="min-w-20 h-20 px-6 rounded-full bg-primary text-white text-[11px] font-bold flex items-center justify-center">{appliedCount}</span>
        )}
        <SlidersHorizontal className="size-16 md:size-20" />
      </button>

      {open && (
        <>
          <div ref={overlayRef} className="fixed inset-0 z-10" onClick={close} aria-hidden="true" />
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Filters"
            tabIndex={-1}
            className={`absolute top-[calc(100%+12px)] left-0 w-[calc(100vw-32px)] ${widthClass} max-w-[calc(100vw-32px)] bg-white border border-gray-100 rounded-2xl shadow-xl z-20 overflow-hidden outline-none animate-in fade-in slide-in-from-top-2 duration-200 flex flex-col max-h-[min(72vh,720px)]`}
          >
            <div className="flex items-center justify-between px-20 pt-20 pb-12 shrink-0">
              <h3 className="text-base font-bold text-gray-900">
                Filters
                {draftCount > 0 && <span className="ml-8 text-xs font-medium text-gray-500">{draftCount} selected</span>}
              </h3>
              <button
                type="button"
                onClick={close}
                aria-label="Close filters without applying"
                className="size-32 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex flex-col gap-20 px-20 pb-20 overflow-y-auto overscroll-contain min-h-0">
              {children(draft, (key, value) => setDraft((d) => toggleIn(d, key, value)))}
            </div>

            <div className="flex items-center gap-8 px-20 py-12 border-t border-gray-100 bg-gray-50/60 shrink-0">
              <button
                type="button"
                onClick={() => setDraft(emptyLike(draft))}
                disabled={draftCount === 0}
                className="px-12 py-8 text-sm font-medium text-gray-500 hover:text-gray-800 disabled:opacity-40 disabled:hover:text-gray-500 transition-colors"
              >
                Reset
              </button>
              <div className="flex-1" />
              <button
                type="button"
                onClick={close}
                className="hidden sm:block px-14 py-8 text-sm font-medium text-gray-600 border border-gray-200 bg-white rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={apply}
                disabled={results === 0}
                className="px-16 py-8 text-sm font-bold text-white bg-primary rounded-lg hover:opacity-90 disabled:bg-gray-300 disabled:cursor-not-allowed transition-all"
              >
                {results === 0 ? 'No results' : `${dirty ? 'Apply' : 'Show'} · ${results} result${results === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// 검색창 오른쪽의 지우기 버튼 (검색어가 있을 때만)
// 검색칸 공통 속성. 휴대폰 자판의 완료 키를 '검색'으로 보여 주고, 누르면 자판을 내려 결과가 보이게 한다(PC에서는 입력을 이어 갈 수 있게 그대로 둔다).
// 검색칸 테두리는 <label>로 만든다: 글자 칸 바깥 여백이나 돋보기를 눌러도 입력이 시작된다.
export const searchInputProps = {
  enterKeyHint: 'search',
  'aria-label': 'Search',
  onKeyDown: (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    if (window.matchMedia('(pointer: coarse)').matches) e.currentTarget.blur()
  },
} as const

export const SearchClear = ({value, onClear}: {value: string; onClear: () => void}) =>
  value ? (
    <button
      type="button"
      onClick={onClear}
      aria-label="Clear search"
      className="size-28 -my-4 flex items-center justify-center rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 shrink-0 ml-4"
    >
      <X size={14} strokeWidth={2.5} />
    </button>
  ) : null
