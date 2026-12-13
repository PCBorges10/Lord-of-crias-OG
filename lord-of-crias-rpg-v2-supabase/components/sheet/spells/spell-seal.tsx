import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const LEVEL_INK = ['#6b4a2b', '#7a5a2a', '#2f5d50', '#8a2e1f', '#2e4a7a', '#5a2e6e', '#7a5a12', '#1f5a3a', '#6e1f3a', '#8a6a1c']

const ROMAN = ['T', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']

const FRAME_STYLE = [
  'border-solid border-2',
  'border-solid border-[3px]',
  'border-dashed border-2',
  'border-double border-4',
  'border-dotted border-[3px]',
  'border-double border-[5px]',
  'border-groove border-4',
  'border-ridge border-4',
  'border-double border-[6px]',
  'border-ridge border-[6px]',
]

const pt = (i: number, n: number, r: number, rot = -90) => {
  const a = ((rot + (360 / n) * i) * Math.PI) / 180
  return `${(32 + r * Math.cos(a)).toFixed(2)},${(32 + r * Math.sin(a)).toFixed(2)}`
}
const polygon = (n: number, r: number, rot = -90) => Array.from({ length: n }, (_, i) => pt(i, n, r, rot)).join(' ')
const star = (n: number, k: number, r: number, rot = -90) => Array.from({ length: n }, (_, i) => pt((i * k) % n, n, r, rot)).join(' ')
const rays = (n: number, r1: number, r2: number) =>
  Array.from({ length: n }, (_, i) => {
    const [x1, y1] = pt(i, n, r1).split(',')
    const [x2, y2] = pt(i, n, r2).split(',')
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
  })
const dots = (n: number, r: number, size = 1.6) =>
  Array.from({ length: n }, (_, i) => {
    const [x, y] = pt(i, n, r).split(',')
    return <circle key={i} cx={x} cy={y} r={size} fill="currentColor" stroke="none" />
  })

const GEOMETRY: (() => ReactNode)[] = [
  () => (
    <>
      <circle cx="32" cy="32" r="28" />
      {dots(3, 28, 2.2)}
      <circle cx="32" cy="32" r="13" strokeDasharray="2 3" />
    </>
  ),
  () => (
    <>
      <circle cx="32" cy="32" r="28" />
      <polygon points={polygon(3, 26)} />
    </>
  ),
  () => (
    <>
      <circle cx="32" cy="32" r="28" />
      <polygon points={polygon(4, 26)} />
      <circle cx="32" cy="32" r="14" />
    </>
  ),
  () => (
    <>
      <polygon points={polygon(5, 29)} />
      <polygon points={star(5, 2, 27)} strokeWidth="1" />
    </>
  ),
  () => (
    <>
      <polygon points={polygon(6, 29)} />
      <polygon points={polygon(3, 25)} strokeWidth="1" />
      <polygon points={polygon(3, 25, 90)} strokeWidth="1" />
    </>
  ),
  () => (
    <>
      <circle cx="32" cy="32" r="29" />
      <polygon points={polygon(7, 27)} />
      <polygon points={star(7, 2, 25)} strokeWidth="0.9" />
    </>
  ),
  () => (
    <>
      <polygon points={polygon(8, 29, -67.5)} />
      <polygon points={star(8, 3, 27, -67.5)} strokeWidth="0.9" />
      <circle cx="32" cy="32" r="13" />
    </>
  ),
  () => (
    <>
      <circle cx="32" cy="32" r="29" />
      <circle cx="32" cy="32" r="25.5" strokeWidth="0.8" />
      <polygon points={star(7, 3, 25)} strokeWidth="0.9" />
      {dots(7, 29, 1.5)}
    </>
  ),
  () => (
    <>
      <g strokeWidth="1">{rays(16, 26, 31)}</g>
      <circle cx="32" cy="32" r="26" />
      <polygon points={polygon(4, 24)} strokeWidth="0.9" />
      <polygon points={polygon(4, 24, -45)} strokeWidth="0.9" />
      <circle cx="32" cy="32" r="12" />
    </>
  ),
  () => (
    <>
      <g strokeWidth="1.2">{rays(24, 24, 31.5)}</g>
      <circle cx="32" cy="32" r="24" />
      <circle cx="32" cy="32" r="21.5" strokeWidth="0.8" />
      <polygon points={star(9, 4, 21)} strokeWidth="0.8" />
      <circle cx="32" cy="32" r="11" />
      {dots(9, 24, 1.4)}
    </>
  ),
]

export function SpellSeal({ level, className, title }: { level: number; className?: string; title?: string }) {
  const l = Math.min(9, Math.max(0, level))
  return (
    <svg viewBox="0 0 64 64" className={cn('shrink-0', className)} style={{ color: LEVEL_INK[l] }} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        {GEOMETRY[l]()}
      </g>
      <text
        x="32"
        y="32"
        textAnchor="middle"
        dominantBaseline="central"
        fill="currentColor"
        style={{ fontFamily: 'var(--font-cinzel), serif', fontWeight: 700, fontSize: ROMAN[l].length > 2 ? 9 : 12 }}
      >
        {ROMAN[l]}
      </text>
    </svg>
  )
}

export function SealFrame({ level, image, alt, className }: { level: number; image?: string; alt: string; className?: string }) {
  const l = Math.min(9, Math.max(0, level))
  return (
    <div className={cn('relative shrink-0', className)}>
      <div
        className={cn('size-full overflow-hidden rounded-sm bg-parchment-deep p-0.5', FRAME_STYLE[l])}
        style={{ borderColor: LEVEL_INK[l] }}
      >
        {image ? (
          <img src={image || '/placeholder.svg'} alt={alt} className="size-full object-cover sepia-[0.25]" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <SpellSeal level={l} className="size-3/4 opacity-80" />
          </div>
        )}
      </div>
      {image && (
        <div className="absolute -left-3 -top-3 rounded-full bg-parchment p-0.5 shadow-sm">
          <SpellSeal level={l} className="size-9" />
        </div>
      )}
    </div>
  )
}
