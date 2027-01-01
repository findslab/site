import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DATA_LOAD_FAILED } from '@/utils/loadData'

// 데이터를 받지 못했을 때(오프라인, 서버 오류) 화면 위쪽에 알림을 띄운다.
// 알림이 없으면 목록이 빈 채로 "아직 등록된 논문이 없습니다"처럼 보여, 내용이 없는 것으로 오해한다.
// 문구와 단추는 페이지 오류 화면(atoms/route-error-boundary)과 같은 말투·모양이다.
// 다른 메뉴로 옮기면 알림을 내린다. 그 페이지에서 또 실패하면 다시 뜬다.
export const DataLoadNotice = () => {
  // location은 메뉴를 옮기거나 뒤로 갈 때마다 새 값이 된다. 알림이 뜬 때의 값과 지금 값이 같을 때만 보여 준다.
  const location = useLocation()
  const current = useRef(location)
  const [failedAt, setFailedAt] = useState<typeof location | null>(null)

  useEffect(() => {
    current.current = location
  }, [location])
  useEffect(() => {
    const onFail = () => setFailedAt(current.current)
    window.addEventListener(DATA_LOAD_FAILED, onFail)
    return () => window.removeEventListener(DATA_LOAD_FAILED, onFail)
  }, [])

  if (failedAt !== location) return null
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-[9997] flex justify-center px-16 pt-[calc(env(safe-area-inset-top)+76px)] md:pt-[calc(env(safe-area-inset-top)+92px)] pointer-events-none">
      <div className="pointer-events-auto flex items-center gap-12 pl-16 pr-8 py-8 bg-white border border-gray-100 rounded-full shadow-lg">
        <span className="w-8 h-8 rounded-full bg-[#D6B14D] shrink-0" />
        <p className="text-sm font-semibold text-gray-900">데이터를 불러오지 못했습니다.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-14 py-6 rounded-full bg-[#D6B14D] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          새로고침
        </button>
      </div>
    </div>
  )
}
