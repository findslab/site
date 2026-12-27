import { useCallback, useEffect, useRef, useState } from 'react'
import { listenSecretKeys } from '@/hooks/useSecretCombo'

const MS = 600

interface Top100OverlayProps {
  open: boolean
  // 음악 창의 위치. 이 자리에서 화면 전체로 펼쳐지고, 닫을 때 다시 이 자리로 접힌다.
  getOrigin: () => DOMRect | undefined
  onClose: () => void
}

const clipFrom = (r?: DOMRect) => (r && r.width
  ? `inset(${Math.max(0, r.top)}px ${Math.max(0, window.innerWidth - r.right)}px ${Math.max(0, window.innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 24px)`
  : 'inset(50% round 24px)')

// Top 100 모드: public/top100 페이지를 화면 전체에 띄운다.
export const Top100Overlay = ({ open, getOrigin, onClose }: Top100OverlayProps) => {
  const [mounted, setMounted] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [clip, setClip] = useState('')
  const frameRef = useRef<HTMLIFrameElement>(null)
  const unlistenRef = useRef<(() => void) | null>(null)

  // 열기: 음악 창 크기로 먼저 그린 다음 펼친다. 닫기: 접히는 동작이 끝난 뒤 페이지를 내린다(음악도 함께 멈춘다).
  useEffect(() => {
    const timers = open
      ? [
          window.setTimeout(() => { setClip(clipFrom(getOrigin())); setMounted(true) }, 0),
          window.setTimeout(() => setExpanded(true), 40),
        ]
      : [
          window.setTimeout(() => { setClip(clipFrom(getOrigin())); setExpanded(false) }, 0),
          window.setTimeout(() => { setMounted(false); setLoaded(false) }, MS),
        ]
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [open, getOrigin])

  // 떠 있는 동안 뒤 페이지가 스크롤되지 않게 하고, 닫히면 키보드 포커스를 원래 자리로 돌려준다
  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    const overflow = root.style.overflow
    const focused = document.activeElement as HTMLElement | null
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = overflow
      unlistenRef.current?.()
      unlistenRef.current = null
      focused?.focus?.({ preventScroll: true })
    }
  }, [mounted])

  const handleLoad = useCallback(() => {
    const win = frameRef.current?.contentWindow
    if (!win) return
    unlistenRef.current?.()
    unlistenRef.current = listenSecretKeys(win)
    const close = win.document.getElementById('close')
    if (close) {
      close.hidden = false
      close.onclick = onClose
    }
    setLoaded(true)
    win.focus()
  }, [onClose])

  if (!mounted) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Top 100"
      className="fixed inset-0 z-[10000] bg-black motion-reduce:!transition-none"
      style={{
        // 휴대폰을 눕혔을 때 카메라 자리에 화면이 가리지 않게 한다
        padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)',
        clipPath: expanded ? 'inset(0px round 0px)' : clip,
        transition: `clip-path ${MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
      }}
    >
      {/* 펼쳐지고 접히는 동안 보이는 숫자 */}
      <div aria-hidden className="absolute inset-0 flex items-center justify-center text-[#D6B14D] text-[200px] font-extralight leading-none tracking-[-0.055em]">100</div>
      <iframe
        ref={frameRef}
        src={`${import.meta.env.BASE_URL}top100/index.html`}
        title="Top 100"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture; clipboard-write; web-share"
        onLoad={handleLoad}
        className="relative block w-full h-full border-0 bg-black transition-opacity"
        style={{ opacity: loaded && expanded ? 1 : 0, transitionDuration: expanded ? '350ms' : '150ms', transitionDelay: expanded ? `${MS}ms` : '0ms' }}
      />
    </div>
  )
}
