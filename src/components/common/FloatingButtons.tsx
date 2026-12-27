import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowUp, Home as HomeIcon } from 'lucide-react'

const SHOW_AFTER = 1200

// 오른쪽 아래에 떠 있는 버튼: 맨 위로(길게 내렸을 때만), 홈으로(태블릿·PC)
export const FloatingButtons = () => {
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SHOW_AFTER)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
        className={`flex items-center justify-center w-40 h-40 lg:w-32 lg:h-32 bg-white text-gray-700 border border-gray-200 rounded-full shadow-lg hover:text-primary hover:border-primary/40 transition-all duration-200 ${scrolled ? '' : 'opacity-0 invisible translate-y-8'}`}
        title="맨 위로"
        aria-label="맨 위로"
      >
        <ArrowUp className="w-18 h-18 lg:w-16 lg:h-16" />
      </button>
      {location.pathname !== '/' && (
        <Link to="/" className="hidden md:flex items-center justify-center w-40 h-40 lg:w-32 lg:h-32 bg-primary text-white rounded-full shadow-xl hover:bg-primary/90 hover:scale-105 transition-all duration-200" title="홈으로" aria-label="홈으로">
          <HomeIcon className="w-18 h-18 lg:w-16 lg:h-16" />
        </Link>
      )}
    </>
  )
}
