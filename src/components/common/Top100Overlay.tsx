import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { listenSecretKeys } from '@/hooks/useSecretCombo'
import logoFinds from '@/assets/images/brand/logo-finds.webp'

const MS = 460
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)'
const BAR_HEIGHT = 64

interface Top100OverlayProps {
  open: boolean
  full: boolean
  onToggleSize: () => void
  onClose: () => void
}

interface Box { top: number; left: number; width: number; height: number }
type Point = { x: number; y: number }

// 작은 창: PC는 음악 창이 있던 오른쪽 아래에 목록까지, 휴대폰은 화면 아래에 영상과 조작부만 띄운다.
// 접으면(mini) 같은 자리에 한 줄짜리 막대만 남는다.
const windowBox = (mini: boolean): Box => {
  const vw = document.documentElement.clientWidth
  const vh = window.innerHeight
  const mobile = vw < 768 || vh < 500
  const width = mobile ? Math.min(380, vw - 24) : 380
  const height = mini ? BAR_HEIGHT : mobile ? 46 + Math.max(200, Math.round((width * 9) / 16)) + 104 : Math.min(664, vh - 48)
  const margin = mobile ? 12 : 24
  const left = mobile && vw < 560 ? Math.round((vw - width) / 2) : vw - width - margin
  return { top: vh - height - margin, left, width, height }
}

// 끌어 옮긴 거리를 창이 화면 밖으로 나가지 않는 만큼으로 줄인다
const clamp = (box: Box, { x, y }: Point): Point => ({
  x: Math.max(8 - box.left, Math.min(x, document.documentElement.clientWidth - 8 - box.left - box.width)),
  y: Math.max(8 - box.top, Math.min(y, window.innerHeight - 8 - box.top - box.height)),
})

const Logo = () => (
  <div className="flex flex-col items-center gap-16">
    <img src={logoFinds} alt="" className="w-72 h-auto" />
    <span className="text-xl font-bold text-white"><span className="text-[#D6B14D]">FINDS </span>Lab</span>
  </div>
)

// Top 100 모드: public/top100 페이지를 작은 창으로 띄운다. 접은 막대 ↔ 작은 창 ↔ 전체 화면을 오가며,
// 어느 크기든 같은 iframe을 쓰므로 음악이 끊기지 않는다.
export const Top100Overlay = ({ open, full, onToggleSize, onClose }: Top100OverlayProps) => {
  const [mounted, setMounted] = useState(false)
  const [shown, setShown] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [mini, setMini] = useState(false)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [, redraw] = useState(0)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)
  const unlistenRef = useRef<(() => void) | null>(null)

  // 닫을 때는 사라지는 동작이 끝난 뒤 페이지를 내린다(음악도 함께 멈춘다)
  useEffect(() => {
    const timers = open
      ? [
          window.setTimeout(() => { setMini(false); setOffset({ x: 0, y: 0 }); setMounted(true) }, 0),
          window.setTimeout(() => setShown(true), 40),
        ]
      : [
          window.setTimeout(() => setShown(false), 0),
          window.setTimeout(() => { setMounted(false); setLoaded(false) }, MS),
        ]
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [open])

  useEffect(() => {
    if (!mounted) return
    const resize = () => redraw((n) => n + 1)
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      unlistenRef.current?.()
      unlistenRef.current = null
    }
  }, [mounted])

  // 전체 화면일 때만 뒤 페이지가 스크롤되지 않게 한다
  const covering = mounted && full
  useEffect(() => {
    if (!covering) return
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    return () => { root.style.overflow = overflow }
  }, [covering])

  // 안쪽 페이지에 지금 크기를 알려 버튼 모양과 이름을 맞춘다
  const syncView = useCallback(() => {
    const doc = frameRef.current?.contentDocument
    const size = doc?.getElementById('size')
    const min = doc?.getElementById('min')
    const close = doc?.getElementById('close')
    if (!doc || !size || !min || !close) return
    doc.documentElement.dataset.view = full ? 'full' : mini ? 'bar' : 'window'
    size.ariaLabel = full ? 'Small window' : 'Full screen'
    size.title = `${size.ariaLabel} (F)`
    min.ariaLabel = min.title = mini ? 'Restore' : 'Minimize'
    size.hidden = close.hidden = false
    size.onclick = onToggleSize
    min.onclick = () => setMini(!mini)
    close.onclick = onClose
  }, [full, mini, onToggleSize, onClose])
  useEffect(syncView, [syncView])

  // 작은 창의 제목 줄(접은 막대는 곡 이름)을 끌어 옮기고, 제목 줄을 두 번 누르면 전체 화면으로 키운다
  const wireDrag = (doc: Document) => {
    let from: { pointer: Point; rect: DOMRect; offset: Point } | null = null
    const inWindow = () => doc.documentElement.dataset.view !== 'full'
    const onControl = (e: Event) => !!(e.target as Element).closest('button, input, a')
    // 창이 따라 움직이므로 창 안 좌표를 화면 좌표로 바꿔 잰다
    const at = (e: PointerEvent): Point => {
      const r = boxRef.current?.getBoundingClientRect()
      return { x: e.clientX + (r?.left ?? 0), y: e.clientY + (r?.top ?? 0) }
    }
    doc.querySelectorAll<HTMLElement>('.top, .head').forEach((handle) => {
      const isTitle = handle.classList.contains('top')
      const end = () => { from = null; setDragging(false) }
      handle.addEventListener('pointerdown', (e) => {
        if (e.button || !inWindow() || onControl(e) || (!isTitle && doc.documentElement.dataset.view !== 'bar') || !boxRef.current) return
        const rect = boxRef.current.getBoundingClientRect()
        const [x = 0, y = 0] = getComputedStyle(boxRef.current).translate.split(' ').map(parseFloat).map((n) => n || 0)
        from = { pointer: at(e), rect, offset: { x, y } }
        handle.setPointerCapture(e.pointerId)
      })
      handle.addEventListener('pointermove', (e) => {
        if (!from) return
        if (!e.buttons) return end()   // 창 밖에서 손을 뗀 경우
        const p = at(e)
        const box = { top: from.rect.top - from.offset.y, left: from.rect.left - from.offset.x, width: from.rect.width, height: from.rect.height }
        setDragging(true)
        setOffset(clamp(box, { x: from.offset.x + p.x - from.pointer.x, y: from.offset.y + p.y - from.pointer.y }))
      })
      handle.addEventListener('pointerup', end)
      handle.addEventListener('pointercancel', end)
      if (isTitle) handle.addEventListener('dblclick', (e) => { if (!onControl(e)) doc.getElementById('size')?.click() })
    })
  }

  const handleLoad = () => {
    const win = frameRef.current?.contentWindow
    if (!win) return
    unlistenRef.current?.()
    unlistenRef.current = listenSecretKeys(win)
    wireDrag(win.document)
    syncView()
    setLoaded(true)
    win.focus()
  }

  if (!mounted) return null

  const box = windowBox(mini)
  const moved = clamp(box, offset)

  return (
    <div
      ref={boxRef}
      role="dialog"
      aria-modal={full}
      aria-label="Top 100"
      className="fixed z-[10000] bg-black overflow-hidden motion-reduce:!transition-none"
      style={{
        // 작은 창과 전체 화면을 같은 단위로 적어야 크기가 바뀌는 동작이 이어진다
        ...(full ? { top: 0, left: 0, width: '100%', height: '100%', borderRadius: 0 } : { ...box, borderRadius: mini ? 16 : 20 } as CSSProperties),
        translate: full ? '0px 0px' : `${moved.x}px ${moved.y}px`,
        // 휴대폰을 눕혔을 때 카메라 자리에 화면이 가리지 않게 한다
        padding: full ? 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' : 0,
        boxShadow: full ? 'none' : '0 0 0 1px #D6B14D, 0 24px 60px rgba(0, 0, 0, 0.45)',
        opacity: shown ? 1 : 0,
        transform: shown ? 'none' : 'translateY(24px) scale(0.94)',
        transformOrigin: 'bottom right',
        transition: dragging ? 'none' : ['top', 'left', 'width', 'height', 'border-radius', 'opacity', 'transform', 'translate'].map((p) => `${p} ${MS}ms ${EASE}`).join(', '),
      }}
    >
      {/* 페이지를 불러오는 동안 보이는 로고 */}
      <div aria-hidden className="absolute inset-0 flex items-center justify-center"><Logo /></div>
      <iframe
        ref={frameRef}
        src={`${import.meta.env.BASE_URL}top100/index.html`}
        title="Top 100"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write; web-share"
        onLoad={handleLoad}
        className="relative block w-full h-full border-0 bg-black transition-opacity duration-300"
        style={{ opacity: loaded ? 1 : 0, transitionDelay: loaded ? '450ms' : '0ms' }}
      />
      {/* 전체 화면으로 커지는 동안 덮는 로고 */}
      {full && <div aria-hidden className="top100-splash absolute inset-0 flex items-center justify-center bg-black"><Logo /></div>}
    </div>
  )
}
