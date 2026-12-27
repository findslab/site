import {memo, useEffect, useRef, useState} from 'react'

/**
 * HoloImage — 투명 배경 일러스트에 3D 틸트 + 깊이 시차 + 홀로 광택을 입히는 공용 컴포넌트.
 * - depthSrc: 같은 그림의 깊이 지도(밝을수록 앞). scripts 없이 미리 만들어 둔 webp.
 * - WebGL이 없거나 컨텍스트를 잃으면 원본 <img>만 보이며(틸트도 끔) 레이아웃은 그대로다.
 * - 홀로 색은 사이트 기본색 rgb(214,177,77)·rgb(172,14,14)를 중심으로 섞는다.
 * - prefers-reduced-motion: 자동 흔들림 없음, 포인터 틸트만.
 */

const MAX_TILT_DEG = 14
const PARALLAX = 0.07 // 튀어나오는 정도(데모 최대값)
const IDLE_AMP = 0.32

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'
const FS = `precision mediump float;
varying vec2 v;uniform sampler2D img,dep;uniform vec2 t;uniform float s;
vec3 pal(float x){
  vec3 gold=vec3(.839,.694,.302),pale=vec3(1.,.93,.70),red=vec3(.675,.055,.055),
       rose=vec3(.93,.42,.40),sky=vec3(.62,.86,.98),lilac=vec3(.80,.68,.98);
  x=fract(x)*6.;
  if(x<1.)return mix(gold,pale,x);
  if(x<2.)return mix(pale,sky,x-1.);
  if(x<3.)return mix(sky,lilac,x-2.);
  if(x<4.)return mix(lilac,rose,x-3.);
  if(x<5.)return mix(rose,red,x-4.);
  return mix(red,gold,x-5.);
}
void main(){
  const int N=28;vec2 d=t*s/float(N);vec2 uv=v;float layer=1.;float h=texture2D(dep,uv).r;
  for(int i=0;i<N;i++){if(h>=layer)break;uv-=d;layer-=1./float(N);h=texture2D(dep,uv).r;}
  vec2 pv=uv+d;float a=h-layer,b=texture2D(dep,pv).r-(layer+1./float(N));
  uv=mix(uv,pv,clamp(a/(a-b+1e-5),0.,1.));
  vec4 c=texture2D(img,uv);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)c=vec4(0.);
  float tl=length(t);
  float band=.5+.5*sin((v.x*1.15+v.y*.85)*22.+t.x*5.-t.y*3.5);
  vec3 holo=pal(v.x*.8+v.y*.55+t.x*.55+t.y*.35);
  float k=(.26+.50*band)*(.55+.45*min(tl,1.));
  float lum=dot(c.rgb,vec3(.299,.587,.114));float keep=.35+.65*lum;
  vec3 col=mix(c.rgb,c.rgb*(.40+1.20*holo),k);
  col=1.-(1.-col)*(1.-holo*.22*band*keep);
  vec2 lp=vec2(.5+t.x*.45,.42+t.y*.45);
  float g=pow(max(0.,1.-distance(v,lp)/.75),2.2);
  col+=vec3(1.,.96,.86)*g*.22*keep;
  gl_FragColor=vec4(min(col,1.),c.a);
}`

interface HoloImageProps {
  src: string
  /** 같은 그림의 AVIF(scripts/make_images.py가 만든다) */
  avifSrc: string
  depthSrc: string
  alt: string
  /** 바깥 래퍼 크기 지정용(기존 <img>에 쓰던 폭 클래스 그대로) */
  className?: string
  /** 첫 화면에 바로 보이는 그림이면 true (기존 <img loading="eager">와 같은 뜻) */
  eager?: boolean
}

function HoloImage({src, avifSrc, depthSrc, alt, className = '', eager = false}: HoloImageProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const [glReady, setGlReady] = useState(false)

  useEffect(() => {
    const wrap = wrapRef.current
    const tiltEl = tiltRef.current
    const cv = canvasRef.current
    if (!wrap || !tiltEl || !cv) return

    // 처음 화면에 들어올 때 WebGL을 켠다(모바일에서 숨긴 영역·아직 안 내린 그림은 컨텍스트를 만들지 않는다)
    let teardown: (() => void) | undefined
    const setup = (): (() => void) | undefined => {
      const gl = cv.getContext('webgl', {premultipliedAlpha: false, alpha: true, antialias: false})
      if (!gl) return

      const sh = (type: number, code: string) => {
        const o = gl.createShader(type)!
        gl.shaderSource(o, code)
        gl.compileShader(o)
        return o
      }
      const pr = gl.createProgram()!
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS))
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS))
      gl.linkProgram(pr)
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return
      gl.useProgram(pr)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(pr, 'p')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      const uT = gl.getUniformLocation(pr, 't')
      gl.uniform1i(gl.getUniformLocation(pr, 'img'), 0)
      gl.uniform1i(gl.getUniformLocation(pr, 'dep'), 1)
      gl.uniform1f(gl.getUniformLocation(pr, 's'), PARALLAX)
      const mkTex = (unit: number) => {
        const x = gl.createTexture()
        gl.activeTexture(gl.TEXTURE0 + unit)
        gl.bindTexture(gl.TEXTURE_2D, x)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        return x
      }
      const tImg = mkTex(0)
      const tDep = mkTex(1)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

      let disposed = false
      let ready = false
      let raf = 0
      let visible = false
      let pointerActive = false
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const cur = {x: 0, y: 0}
      const target = {x: 0, y: 0}
      const t0 = performance.now() + Math.random() * 4000

      const draw = () => {
        if (!ready) return
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.uniform2f(uT, cur.x, cur.y)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        tiltEl.style.transform = `perspective(900px) rotateY(${cur.x * MAX_TILT_DEG}deg) rotateX(${-cur.y * MAX_TILT_DEG}deg)`
      }

      const tick = (now: number) => {
        raf = 0
        if (disposed) return
        if (!pointerActive && !reduce) {
          const s = (now - t0) / 1000
          target.x = Math.sin(s * 0.7) * IDLE_AMP
          target.y = Math.sin(s * 0.9 + 1) * IDLE_AMP * 0.65
        }
        cur.x += (target.x - cur.x) * 0.14
        cur.y += (target.y - cur.y) * 0.14
        draw()
        const settling = Math.abs(target.x - cur.x) + Math.abs(target.y - cur.y) > 0.002
        if (visible && (pointerActive || !reduce || settling)) raf = requestAnimationFrame(tick)
      }
      const kick = () => {
        if (!raf && !disposed) raf = requestAnimationFrame(tick)
      }

      // 원본을 캔버스 크기로 미리 줄여 올린다(WebGL1은 2의 거듭제곱이 아닌 그림에 밉맵을 못 써서, 크게 줄이면 흐려지고 계단이 생긴다)
      let srcImg: HTMLImageElement | null = null
      let uploaded = ''
      const scratch = document.createElement('canvas')
      const upload = () => {
        if (!srcImg) return
        const w = Math.min(cv.width, srcImg.naturalWidth)
        const h = Math.min(cv.height, srcImg.naturalHeight)
        const key = `${w}x${h}`
        if (key === uploaded) return
        uploaded = key
        let source: TexImageSource = srcImg
        const ctx = scratch.getContext('2d')
        if (ctx && w < srcImg.naturalWidth) {
          scratch.width = w
          scratch.height = h
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'
          ctx.clearRect(0, 0, w, h)
          ctx.drawImage(srcImg, 0, 0, w, h)
          source = scratch
        }
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, tImg)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      }

      const resize = () => {
        const r = cv.getBoundingClientRect()
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        cv.width = Math.max(1, Math.round(r.width * dpr))
        cv.height = Math.max(1, Math.round(r.height * dpr))
        gl.viewport(0, 0, cv.width, cv.height)
        upload()
        draw()
      }
      const ro = new ResizeObserver(resize)
      ro.observe(cv)

      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        if (visible) kick()
      })
      io.observe(wrap)

      const load = (u: string) =>
        new Promise<HTMLImageElement>((res, rej) => {
          const i = new Image()
          i.decoding = 'async'
          i.onload = () => res(i)
          i.onerror = rej
          i.src = u
        })
      // 화면에 이미 떠 있는 그림을 그대로 쓴다(두 번 받지 않는다)
      const shown = () =>
        new Promise<HTMLImageElement>((res, rej) => {
          const i = imgRef.current
          if (!i) return rej()
          if (i.complete && i.naturalWidth) return res(i)
          i.addEventListener('load', () => res(i), {once: true})
          i.addEventListener('error', rej, {once: true})
        })
      Promise.all([shown(), load(depthSrc)])
        .then(([a, b]) => {
          if (disposed) return
          srcImg = a
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, tDep)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b)
          ready = true
          resize()
          setGlReady(true)
          kick()
        })
        .catch(() => undefined)

      const onMove = (e: PointerEvent) => {
        const r = wrap.getBoundingClientRect()
        target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
        target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
        pointerActive = true
        kick()
      }
      const onLeave = () => {
        pointerActive = false
        target.x = 0
        target.y = 0
        kick()
      }
      const onUp = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') onLeave()
      }
      wrap.addEventListener('pointermove', onMove)
      wrap.addEventListener('pointerdown', onMove)
      wrap.addEventListener('pointerleave', onLeave)
      wrap.addEventListener('pointercancel', onLeave)
      wrap.addEventListener('pointerup', onUp)

      const onLost = (e: Event) => {
        e.preventDefault()
        ready = false
        setGlReady(false)
        tiltEl.style.transform = ''
      }
      cv.addEventListener('webglcontextlost', onLost)

      return () => {
        disposed = true
        if (raf) cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        wrap.removeEventListener('pointermove', onMove)
        wrap.removeEventListener('pointerdown', onMove)
        wrap.removeEventListener('pointerleave', onLeave)
        wrap.removeEventListener('pointercancel', onLeave)
        wrap.removeEventListener('pointerup', onUp)
        cv.removeEventListener('webglcontextlost', onLost)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
    const gate = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || teardown) return
      gate.disconnect()
      teardown = setup() ?? (() => undefined)
    }, {rootMargin: '200px'})
    gate.observe(wrap)

    return () => {
      gate.disconnect()
      teardown?.()
    }
  }, [src, depthSrc])

  return (
    <div ref={wrapRef} className={`relative select-none [touch-action:pan-y] ${className}`}>
      <div ref={tiltRef} className="relative will-change-transform">
        <picture>
          <source type="image/avif" srcSet={avifSrc} />
          <img
            ref={imgRef}
            // 모바일에서 숨기는 그림은 eager여도 내려받지 않게 한다
            loading={eager && window.matchMedia('(min-width: 768px)').matches ? 'eager' : 'lazy'}
            decoding="async"
            src={src}
            alt={alt}
            draggable={false}
            className={`block w-full h-auto object-contain transition-opacity duration-300 ${glReady ? 'opacity-0' : 'opacity-100'}`}
          />
        </picture>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${glReady ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </div>
  )
}

export default memo(HoloImage)
