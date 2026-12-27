import type { CSSProperties } from 'react'
import blurs from '@/assets/images/banner/bannerBlur.json'

// 페이지 맨 위 배너 그림. 그림을 바꾸면 scripts/make_images.py를 실행해 .avif와 bannerBlur.json을 다시 만든다.
const files = import.meta.glob<string>('../../assets/images/banner/*.{avif,webp}', { eager: true, import: 'default' })
const file = (name: string) => files[`../../assets/images/banner/${name}`]

// PC에서 위아래가 잘릴 때 보여 줄 세로 위치(인물 얼굴과 소품이 잘리지 않는 자리). 모바일은 모두 30%다.
const PC_Y = {
  intro: 32,
  honors: 36,
  location: 24,
  director: 65,
  current: 36,
  alumni: 72,
  projects: 20,
  publications: 10,
  news: 20,
  notice: 24,
  gallery: 29,
}
export type BannerName = keyof typeof PC_Y

const MOBILE = '(max-width: 767px)'
const mobileSet = (name: BannerName) => `${file(`${name}-m-750.avif`)} 750w, ${file(`${name}-m-1100.avif`)} 1100w`
const pcSet = (name: BannerName) => `${file(`${name}-1600.avif`)} 1600w, ${file(`${name}-2560.avif`)} 2560w`
const PC_SIZES = '105vw' // 살짝 확대해서 보여 준다(md:scale-105)

const preloaded = new Set<string>()
// 페이지 코드가 도착하기 전에 배너부터 받아 둔다
export const preloadBanner = (name: BannerName) => {
  const mobile = window.matchMedia(MOBILE).matches
  const key = `${name}${mobile}`
  if (preloaded.has(key)) return
  preloaded.add(key)
  const link = document.createElement('link')
  link.rel = 'preload'
  link.as = 'image'
  link.type = 'image/avif'
  link.setAttribute('imagesrcset', mobile ? mobileSet(name) : pcSet(name))
  link.setAttribute('imagesizes', mobile ? '100vw' : PC_SIZES)
  link.setAttribute('fetchpriority', 'high')
  document.head.append(link)
}

export const BannerImage = ({ name }: { name: BannerName }) => (
  // 그림이 뜨기 전에는 흐린 그림을 깔아 두어 빈 화면이 보이지 않게 한다
  <div
    data-banner
    className="absolute inset-0 bg-cover [background-image:var(--blur-m)] md:[background-image:var(--blur)] bg-[position:50%_30%] md:bg-[position:50%_var(--y)]"
    style={{ '--blur': `url(${blurs[name]})`, '--blur-m': `url(${blurs[`${name}-m`]})`, '--y': `${PC_Y[name]}%` } as CSSProperties}
  >
    <picture>
      <source media={MOBILE} type="image/avif" srcSet={mobileSet(name)} sizes="100vw" />
      <source media={MOBILE} srcSet={file(`${name}-m.webp`)} />
      <source type="image/avif" srcSet={pcSet(name)} sizes={PC_SIZES} />
      <img
        data-pan={PC_Y[name]}
        fetchPriority="high"
        src={file(`${name}.webp`)}
        alt=""
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-[50%_30%] md:object-[50%_var(--y)] md:scale-105 transition-transform duration-[2000ms]"
      />
    </picture>
  </div>
)
