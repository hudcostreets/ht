/**
 * Vehicle icons, drawn facing right (side view) as SVG `<symbol>`s, so they render the same on every platform (emoji
 * vary by vendor, including which way they face) and server-side (no emoji font). `<IconDefs>` goes once in the SVG;
 * `<Icon>`s `<use>` them.
 */
import type { SVGProps } from 'react'
import type { Facing, Kind } from '../model/types'

/** Each symbol's viewBox size, and its length relative to a car's. */
const BOX: Record<Kind, { w: number, h: number, len: number }> = {
  car: { w: 32, h: 18, len: 1 },
  lead: { w: 32, h: 18, len: 1 },
  pace: { w: 32, h: 18, len: 1 },
  sweep: { w: 32, h: 18, len: 1.05 },
  bike: { w: 24, h: 20, len: .9 },
}

/** Car length, as a multiple of the layout's glyph size. */
export const CAR_LEN = 1.1

const TIRE = '#1f2937'
const HUB = '#cbd5e1'
const GLASS = '#b3e0ff'

function Wheel({ cx, cy }: { cx: number, cy: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={3.3} fill={TIRE} />
      <circle cx={cx} cy={cy} r={1.3} fill={HUB} />
    </>
  )
}

const SEDAN = 'M2.8 14.2C2 14.2 1.4 13.6 1.5 12.8L1.9 9.6C2.1 8.5 2.9 7.9 4 7.8L9.6 7.4L12.9 3.4C13.5 2.8 14.3 2.5 15.2 2.5L21.4 2.5C22.4 2.5 23.3 2.9 23.9 3.7L26.9 7.6C29.1 8 30.5 8.9 30.8 10.5L31 12.6C31.1 13.5 30.6 14.2 29.8 14.2Z'

function Sedan({ body, stroke, children }: { body: string, stroke: string, children?: React.ReactNode }) {
  return (
    <>
      <rect width={32} height={18} fill="transparent" />
      <path d={SEDAN} fill={body} stroke={stroke} strokeWidth={.6} />
      <path d="M11.7 7.2L14.3 4.1C14.5 3.95 14.7 3.9 15 3.9L19.6 3.9L19.6 7.2Z" fill={GLASS} />
      <path d="M20.6 3.9L21.9 3.9C22.4 3.9 22.8 4.1 23.1 4.5L25.3 7.2L20.6 7.2Z" fill={GLASS} />
      {children}
      <rect x={29.2} y={9.3} width={1.6} height={1.3} rx={.5} fill="#fde68a" />
      <rect x={1.6} y={9.4} width={1.1} height={1.5} rx={.4} fill="#fca5a5" />
      <Wheel cx={8} cy={14.2} />
      <Wheel cx={24.6} cy={14.2} />
    </>
  )
}

export function IconDefs() {
  return (
    <defs>
      <symbol id="ht-car" viewBox="0 0 32 18">
        <Sedan body="#e53935" stroke="#7f1d1d" />
      </symbol>
      <symbol id="ht-lead" viewBox="0 0 32 18">
        <Sedan body="#16a34a" stroke="#14532d">
          <rect x={3} y={9.8} width={26.5} height={1.7} fill="#f0fdf4" />
          <rect x={16} y={.7} width={4.2} height={1.9} rx={.6} fill="#f59e0b" stroke="#92400e" strokeWidth={.3} />
        </Sedan>
      </symbol>
      <symbol id="ht-pace" viewBox="0 0 32 18">
        <Sedan body="#f8fafc" stroke="#475569">
          <rect x={3} y={9.8} width={26.5} height={1.7} fill="#1d4ed8" />
          <rect x={15.4} y={.9} width={2.7} height={1.7} rx={.4} fill="#ef4444" />
          <rect x={18.1} y={.9} width={2.7} height={1.7} rx={.4} fill="#3b82f6" />
        </Sedan>
      </symbol>
      <symbol id="ht-sweep" viewBox="0 0 32 18">
        <rect width={32} height={18} fill="transparent" />
        <path
          d="M2.6 14.2C1.9 14.2 1.4 13.7 1.4 13L1.4 3.7C1.4 2.5 2.3 1.6 3.5 1.6L21.8 1.6C22.7 1.6 23.5 2 24.1 2.7L28.4 7.7C30 8.1 31 9.1 31 10.6L31 13C31 13.7 30.5 14.2 29.8 14.2Z"
          fill="#f1f5f9"
          stroke="#475569"
          strokeWidth={.6}
        />
        {[3.2, 9.2, 15.2].map(x => <rect key={x} x={x} y={3.2} width={5} height={3.8} rx={.5} fill={GLASS} />)}
        <path d="M21.4 3.2L22.6 3.2C23 3.2 23.3 3.35 23.6 3.7L26.6 7.2L21.4 7.2Z" fill={GLASS} />
        <rect x={1.4} y={9.4} width={29.6} height={1.8} fill="#f59e0b" />
        <rect x={29.3} y={11.6} width={1.4} height={1.2} rx={.4} fill="#fde68a" />
        <Wheel cx={7.6} cy={14.2} />
        <Wheel cx={25} cy={14.2} />
      </symbol>
      <symbol id="ht-bike" viewBox="0 0 24 20">
        <rect width={24} height={20} fill="transparent" />
        {[5, 19].map(cx => (
          <g key={cx}>
            <circle cx={cx} cy={15} r={4.2} fill="none" stroke={TIRE} strokeWidth={1.9} />
            <circle cx={cx} cy={15} r={3.1} fill="none" stroke={HUB} strokeWidth={.8} />
          </g>
        ))}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 15L10.6 15L9.2 8.4ZM9.2 8.6L16.6 8.6L10.6 15M16.6 8.6L19 15" stroke="#3b82f6" strokeWidth={1.5} />
          <path d="M7.9 8L10.4 8M16.6 8.6L16.2 7L17.8 6.8" stroke="#111827" strokeWidth={1.1} />
          <path d="M9.6 7.6L13 10.6L10.6 15" stroke="#334155" strokeWidth={1.8} />
          <path d="M9.8 7.2L14.4 3.9" stroke="#fbbf24" strokeWidth={3.4} />
          <path d="M14.4 4.4L17.2 6.9" stroke="#fbbf24" strokeWidth={1.5} />
        </g>
        <circle cx={16} cy={2.6} r={2} fill="#22c55e" />
      </symbol>
    </defs>
  )
}

/** A vehicle icon centered at (`x`, `y`), `size` px per car length (×`scale`), mirrored when heading left. */
export function Icon({ kind, x, y, size, scale = 1, facing = 'right', ...props }: {
  kind: Kind
  x: number
  y: number
  size: number
  scale?: number
  facing?: Facing
} & Omit<SVGProps<SVGUseElement>, 'x' | 'y' | 'scale'>) {
  const { w, h, len } = BOX[kind]
  const W = size * CAR_LEN * len * scale
  const H = W * h / w
  return (
    <use
      href={`#ht-${kind}`}
      x={x - W / 2}
      y={y - H / 2}
      width={W}
      height={H}
      transform={facing === 'left' ? `translate(${2 * x},0) scale(-1,1)` : undefined}
      {...props}
    />
  )
}
