import { memo, useState, type CSSProperties } from 'react'

// 홈을 처음 열 때 잠깐 보이는 나침반 화면. "흩어진 데이터가 모여 방향을 찾는다."
// 색은 로고와 같은 두 색이다: 북쪽 바늘과 N은 FINDS Red, 나머지는 FINDS Gold.
// 움직임은 한 번만 재생된다(약 0.7초): 눈금판이 돌아 들어오고 → 점들이 고리로 모이고 → 바늘이 북쪽을 지나쳤다가 잦아들며 멈추고 → 빛 고리가 퍼진다.
// 그 뒤에는 바늘만 아주 약하게 흔들리며 기다린다(목록이 늦게 올 때). leaving이면 살짝 커지며 사라지고 아래의 홈이 드러난다.
// 보여 주는 시간은 templates/home/index.tsx의 INTRO_MS, 사라지는 시간은 EXIT_MS로 정한다.

const POINTS = 12 // 모이는 점의 수
const RING = 44 // 점들이 모여 이루는 고리의 반지름 (viewBox 200 기준)
const TICKS = 60 // 눈금 수 (6도마다)

const at = (angle: number, radius: number) => [100 + Math.cos(angle) * radius, 100 + Math.sin(angle) * radius] as const
const fix = (value: number) => Number(value.toFixed(2))

const WelcomeScreen = ({ leaving }: { leaving: boolean }) => {
  // 점마다 모일 자리(고리 위)와, 거기서 얼마나 떨어진 곳에서 출발하는지. 출발 자리는 처음 한 번만 정한다.
  const [points] = useState(() =>
    Array.from({ length: POINTS }, (_, i) => {
      const [x, y] = at((i / POINTS) * Math.PI * 2 - Math.PI / 2, RING)
      const [nextX, nextY] = at(((i + 1) / POINTS) * Math.PI * 2 - Math.PI / 2, RING)
      const [fromX, fromY] = at(Math.random() * Math.PI * 2, 24 + Math.random() * 62)
      return { x: fix(x), y: fix(y), nextX: fix(nextX), nextY: fix(nextY), dx: fix(fromX - x), dy: fix(fromY - y) }
    })
  )

  return (
    <div
      aria-hidden={leaving}
      className={`cp fixed inset-0 z-50 flex items-center justify-center bg-white transition-opacity duration-300 ease-out ${leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {/* 배경: 옅은 모눈과 가운데 금빛 */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(to right, #D6B14D 1px, transparent 1px), linear-gradient(to bottom, #D6B14D 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 44%, rgba(214,177,77,0.08) 0%, transparent 46%)' }} />

      <div className={`relative flex flex-col items-center transition-transform duration-300 ease-out ${leaving ? 'scale-[1.04]' : 'scale-100'}`}>
        <svg className="w-[188px] h-[188px] mb-32 overflow-visible" viewBox="0 0 200 200" role="img" aria-label="FINDS Lab">
          <defs>
            <radialGradient id="cpFace" cx="50%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#FFF9E6" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFF9E6" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* 위쪽 기준 표시(움직이지 않는다) */}
          <path className="cp-mark" d="M95.5 0 L104.5 0 L100 8 Z" fill="#AC0E0E" />

          {/* 바깥 테: 위에서부터 한 바퀴 그려진다 */}
          <circle className="cp-rim" cx="100" cy="100" r="92" fill="none" stroke="#D6B14D" strokeWidth="1.6"
            strokeDasharray="578.1" strokeDashoffset="578.1" transform="rotate(-90 100 100)" />

          {/* 눈금판: 돌아 들어와 제자리에 선다 */}
          <g className="cp-dial">
            <circle cx="100" cy="100" r="86" fill="none" stroke="#D6B14D" strokeWidth="0.5" opacity="0.4" />
            <circle cx="100" cy="100" r="66" fill="url(#cpFace)" stroke="#D6B14D" strokeWidth="0.8" opacity="0.7" />
            {Array.from({ length: TICKS }, (_, i) => {
              const angle = (i / TICKS) * Math.PI * 2 - Math.PI / 2
              const cardinal = i % 15 === 0
              const major = i % 5 === 0
              const [x1, y1] = at(angle, cardinal ? 72 : major ? 76 : 79.5)
              const [x2, y2] = at(angle, 84)
              return (
                <line key={i} x1={fix(x1)} y1={fix(y1)} x2={fix(x2)} y2={fix(y2)}
                  stroke={cardinal ? '#B8962D' : '#D6B14D'} strokeWidth={cardinal ? 1.8 : major ? 1.1 : 0.6} opacity={cardinal ? 0.95 : major ? 0.65 : 0.38} />
              )
            })}
            <g fontSize="10.5" fontWeight="700" textAnchor="middle" letterSpacing="0.5" fill="#9A7D1F">
              <text className="cp-north" x="100" y="45.8">N</text>
              <text x="158" y="103.8" opacity="0.5">E</text>
              <text x="100" y="161.5" opacity="0.5">S</text>
              <text x="42" y="103.8" opacity="0.5">W</text>
            </g>
          </g>

          {/* 흩어진 점들이 고리로 모이고, 점과 점이 이어진다 */}
          {points.map((point, i) => (
            <line key={`link-${i}`} className="cp-link" x1={point.x} y1={point.y} x2={point.nextX} y2={point.nextY}
              stroke="#D6B14D" strokeWidth="0.7" strokeDasharray="24" strokeDashoffset="24" style={{ animationDelay: `${360 + i * 10}ms` }} />
          ))}
          {points.map((point, i) => (
            <circle key={`point-${i}`} className="cp-point" cx={point.x} cy={point.y} r="2.3" fill={i === 0 ? '#AC0E0E' : '#D6B14D'}
              style={{ '--dx': `${point.dx}px`, '--dy': `${point.dy}px`, animationDelay: `${40 + i * 12}ms` } as CSSProperties} />
          ))}

          {/* 바늘이 북쪽에 설 때 퍼지는 빛 고리 */}
          <circle className="cp-flash" cx="100" cy="100" r="66" fill="none" stroke="#D6B14D" strokeWidth="1.4" />

          {/* 바늘: 북쪽 절반은 빨강, 남쪽 절반은 금색. 좌우 면의 밝기를 달리해 로고처럼 입체로 보인다 */}
          <g className="cp-needle">
            <path d="M100 50 L93.6 100 L100 100 Z" fill="#AC0E0E" />
            <path d="M100 50 L106.4 100 L100 100 Z" fill="#C41E3A" />
            <path d="M100 150 L93.6 100 L100 100 Z" fill="#B8962D" />
            <path d="M100 150 L106.4 100 L100 100 Z" fill="#D6B14D" />
          </g>
          <circle cx="100" cy="100" r="6.4" fill="#fff" stroke="#D6B14D" strokeWidth="2" />
          <circle className="cp-hub" cx="100" cy="100" r="2.2" fill="#AC0E0E" />
        </svg>

        <div className="text-center">
          <h1 className="cp-rise text-[25px] font-bold leading-none tracking-tight" style={{ animationDelay: '90ms' }}>
            <span style={{ color: '#D6B14D' }}>FINDS</span>{' '}
            <span className="text-gray-900">Lab</span>
          </h1>
          <div className="cp-rise mt-13 text-[10px] md:text-[11px] font-semibold tracking-wide" style={{ animationDelay: '180ms' }}>
            <span style={{ color: '#D6B14D' }}>F</span>
            <span style={{ color: '#E8D688' }}>inancial </span>
            <span style={{ color: '#D6B14D' }}>D</span>
            <span style={{ color: '#E8D688' }}>ata </span>
            <span style={{ color: '#D6B14D' }}>I</span>
            <span style={{ color: '#E8D688' }}>ntelligence &amp; </span>
            <span style={{ color: '#D6B14D' }}>S</span>
            <span style={{ color: '#E8D688' }}>olutions </span>
            <span className="text-gray-900/70">Laboratory</span>
          </div>
        </div>

        {/* 가는 진행선: 빨강에서 금색으로 */}
        <div className="mt-24 w-168 h-px bg-gray-200 overflow-hidden">
          <span className="cp-fill block h-full w-full origin-left" style={{ background: 'linear-gradient(to right, #AC0E0E, #D6B14D 38%, #D6B14D)' }} />
        </div>
      </div>

      {/* 네 귀퉁이 꺾쇠 */}
      <div className="absolute top-12 left-12 w-12 h-12 border-l border-t border-[#D6B14D]/20" />
      <div className="absolute top-12 right-12 w-12 h-12 border-r border-t border-[#D6B14D]/20" />
      <div className="absolute bottom-12 left-12 w-12 h-12 border-l border-b border-[#D6B14D]/20" />
      <div className="absolute bottom-12 right-12 w-12 h-12 border-r border-b border-[#D6B14D]/20" />

      <style>{`
        .cp-dial, .cp-needle, .cp-flash, .cp-hub { transform-origin: 100px 100px; }
        .cp-point { transform-box: fill-box; transform-origin: center; }
        .cp-mark   { animation: cpMark 280ms cubic-bezier(.2,.8,.2,1) both; }
        .cp-rim    { animation: cpRim 400ms cubic-bezier(.3,0,.2,1) forwards; }
        .cp-dial   { animation: cpDial 520ms cubic-bezier(.16,1,.3,1) both; }
        .cp-point  { animation: cpPoint 480ms cubic-bezier(.16,1,.3,1) both; }
        .cp-link   { animation: cpLink 240ms ease-out forwards; }
        .cp-needle { animation: cpSeek 700ms both, cpIdle 3.2s ease-in-out 750ms infinite; }
        .cp-flash  { opacity: 0; animation: cpFlash 440ms ease-out 390ms forwards; }
        .cp-north  { animation: cpNorth 330ms ease-out 390ms both; }
        .cp-hub    { animation: cpHub 330ms ease-out 390ms both; }
        .cp-rise   { animation: cpRise 340ms cubic-bezier(.16,1,.3,1) both; }
        .cp-fill   { animation: cpFill 680ms cubic-bezier(.4,0,.2,1) both; }

        @keyframes cpMark  { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        @keyframes cpRim   { to { stroke-dashoffset: 0; } }
        @keyframes cpDial  { from { opacity: 0; transform: rotate(-70deg) scale(.94); } to { opacity: 1; transform: none; } }
        @keyframes cpPoint { from { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.5); } 35% { opacity: .55; } to { opacity: 1; transform: none; } }
        @keyframes cpLink  { from { opacity: 0; stroke-dashoffset: 24; } to { opacity: .55; stroke-dashoffset: 0; } }
        /* 바늘: 크게 돌아 북쪽을 지나쳤다가, 점점 작게 되돌아오며 멈춘다 */
        @keyframes cpSeek {
          0%   { opacity: 0; transform: rotate(-250deg); animation-timing-function: cubic-bezier(.45,0,.25,1); }
          14%  { opacity: 1; }
          54%  { transform: rotate(16deg);   animation-timing-function: ease-in-out; }
          69%  { transform: rotate(-8deg);   animation-timing-function: ease-in-out; }
          81%  { transform: rotate(4deg);    animation-timing-function: ease-in-out; }
          91%  { transform: rotate(-1.5deg); animation-timing-function: ease-in-out; }
          100% { transform: rotate(0deg); }
        }
        @keyframes cpIdle  { 0%, 100% { transform: rotate(0deg); } 30% { transform: rotate(1.4deg); } 70% { transform: rotate(-1.1deg); } }
        @keyframes cpFlash { from { opacity: .7; transform: scale(.72); } to { opacity: 0; transform: scale(1.42); } }
        @keyframes cpNorth { from { fill: #9A7D1F; opacity: .5; } 45% { fill: #AC0E0E; opacity: 1; transform: translateY(-1.5px); } to { fill: #AC0E0E; opacity: 1; transform: none; } }
        @keyframes cpHub   { from { transform: scale(.4); opacity: .4; } 55% { transform: scale(1.5); opacity: 1; } to { transform: none; opacity: 1; } }
        @keyframes cpRise  { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes cpFill  { from { transform: scaleX(0); } to { transform: scaleX(1); } }

        /* 움직임을 줄이도록 설정한 기기: 움직이지 않고 다 맞춰진 모습만 보여 준다 */
        @media (prefers-reduced-motion: reduce) {
          .cp *, .cp { animation-duration: 1ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
          .cp-flash { animation: none !important; }
        }
      `}</style>
    </div>
  )
}

export default memo(WelcomeScreen)
