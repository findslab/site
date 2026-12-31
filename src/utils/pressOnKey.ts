import type { KeyboardEvent } from 'react'

// 버튼 역할을 하는 카드를 키보드로도 누를 수 있게 한다(Enter·스페이스)
export const pressOnKey = (e: KeyboardEvent<HTMLElement>) => {
  if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
  e.preventDefault()
  e.currentTarget.click()
}
