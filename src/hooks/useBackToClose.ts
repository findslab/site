import { useEffect, useRef } from 'react'

// 휴대폰의 뒤로 가기(또는 브라우저 뒤로)로 창·메뉴를 닫는다. 없으면 창을 닫으려다 페이지를 떠나게 된다.
// - 열릴 때 같은 주소의 방문 기록을 한 칸 만들고, 뒤로 가면 그 칸만 사라지면서 닫힌다.
// - X·바깥 누르기·Esc로 닫으면 만들어 둔 칸을 되돌려, 뒤로 가기를 한 번 더 누르는 일이 없게 한다.
// - 메뉴에서 창으로 바로 넘어가는 경우(Contact Us)처럼 겹치면 한 칸을 함께 쓴다.
const MARK = 'overlay'
const opened = new Set<() => void>()
const marked = () => !!(window.history.state as Record<string, unknown> | null)?.[MARK]

window.addEventListener('popstate', () => {
  if (marked()) return
  for (const close of [...opened]) close()
})

export const useBackToClose = (open: boolean, onClose: () => void) => {
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  useEffect(() => {
    if (!open) return
    const close = () => closeRef.current()
    opened.add(close)
    // 라우터가 쓰는 값(key, idx)은 그대로 두어 같은 페이지로 남는다
    if (!marked()) window.history.pushState({ ...window.history.state, [MARK]: true }, '')
    return () => {
      opened.delete(close)
      // 링크를 눌러 다른 페이지로 갔다면 표시가 없으므로 아무것도 하지 않는다
      window.setTimeout(() => { if (!opened.size && marked()) window.history.back() })
    }
  }, [open])
}
