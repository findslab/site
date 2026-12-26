import {useEffect, useRef, useState} from 'react'

// 숫자 칸이 화면에 들어오면(또는 데이터가 늦게 도착해 값이 바뀌면) 지금 보이는 값에서 목표 값까지 부드럽게 올라간다.
// - 소수(1.71)는 목표 값의 자릿수를 유지
// - 숫자가 아닌 값('-' 등)은 그대로 보여 줌
// - 움직임 줄이기(prefers-reduced-motion) 설정이면 바로 최종 값
// - 숫자는 글자 고유 폭으로 그린다. tabular-nums(모든 숫자 같은 폭)를 쓰면 큰 글씨에서 "212"의 1 양옆이 벌어져 보인다
const DURATION = 900
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const canObserve = () => typeof IntersectionObserver !== 'undefined'

export default function CountUp({value, className = ''}: {value: number | string | null | undefined; className?: string}) {
  const raw = value ?? 0
  const target = typeof raw === 'number' ? raw : Number(raw)
  const numeric = Number.isFinite(target) && String(raw).trim() !== ''
  const decimals = numeric ? (String(raw).split('.')[1] || '').length : 0
  const [reduced] = useState(reducedMotion)

  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)
  const shownRef = useRef(0)
  const [visible, setVisible] = useState(() => !canObserve())

  useEffect(() => {
    const el = ref.current
    if (!el || !canObserve()) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); io.disconnect() }
    }, {threshold: 0.2})
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!numeric || reduced || !visible) return
    const from = shownRef.current
    if (from === target) return
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION)
      shownRef.current = t < 1 ? from + (target - from) * easeOutCubic(t) : target
      setShown(shownRef.current)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, visible, numeric, reduced])

  if (!numeric) return <span className={className}>{String(raw)}</span>
  const v = reduced ? target : shown
  return (
    <span ref={ref} className={className}>
      {decimals ? v.toFixed(decimals) : String(Math.round(v))}
    </span>
  )
}
