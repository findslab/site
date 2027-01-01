import { preload } from 'react-dom'
import hero1Avif from '@/assets/images/hero/1.avif'
import hero2Avif from '@/assets/images/hero/2.avif'
import hero3Avif from '@/assets/images/hero/3.avif'
import hero4Avif from '@/assets/images/hero/4-2560.avif'
import hero4AvifM from '@/assets/images/hero/4-1280.avif'

// 홈 첫 화면 그림의 주소와 미리 받기. 홈 페이지(templates/home)와 미리 받기(utils/preloadPage)가 함께 쓴다.
export { hero1Avif, hero2Avif, hero3Avif }

// 높이가 정해져 있어 그림 폭은 모바일 713px, PC 984px 아래로 줄지 않는다.
// 모바일은 그림 위에 어두운 막(60%)이 덮여 선명도 차이가 보이지 않으므로, 화면 밀도 2배 휴대폰이 1280 그림(2560의 3분의 1 크기)을 받도록 640px로 알린다.
export const HERO4_SET = `${hero4AvifM} 1280w, ${hero4Avif} 2560w`
export const HERO4_SIZES = '(max-width: 767px) 640px, max(100vw, 984px)'

const isPc = () => window.matchMedia('(min-width: 768px)').matches

// 맨 처음 보이는 그림(PC 1번, 휴대폰 4번). 페이지 코드와 같이 받기 시작해, 화면이 그려질 때 그림도 와 있게 한다.
export const preloadHeroFirst = () => {
  if (isPc()) preload(hero1Avif, { as: 'image', type: 'image/avif', fetchPriority: 'high' })
  else preload(hero4Avif, { as: 'image', type: 'image/avif', imageSrcSet: HERO4_SET, imageSizes: HERO4_SIZES, fetchPriority: 'high' })
}

// 이어서 넘겨 볼 그림(PC의 2·3번). 첫 화면이 뜬 뒤에 받는다.
export const preloadHeroRest = () => {
  if (isPc()) for (const src of [hero2Avif, hero3Avif]) preload(src, { as: 'image', type: 'image/avif', fetchPriority: 'low' })
}
