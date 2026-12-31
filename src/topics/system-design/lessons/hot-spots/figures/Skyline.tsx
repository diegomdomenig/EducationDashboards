import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '@/ui'
import './hot.css'

/** Moves a list of numbers smoothly towards a target. */
export function useGlide(target: number[], seconds = .7) {
  const [now, setNow] = useState(target), live = useRef(target), id = target.join()
  useEffect(() => {
    const from = live.current, t0 = performance.now(); let raf = 0
    if (prefersReducedMotion()) { live.current = target; setNow(target); return }
    const tick = (t: number) => { const p = Math.min(1, Math.max(0, (t - t0) / (seconds * 1000))), e = 1 - (1 - p) ** 3; live.current = target.map((v, i) => from[i] + (v - from[i]) * e); setNow(live.current); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [id])
  return now
}

export const SHARDS = 100, HOT = 36
type Props = {
  width: number
  /** all heights are in multiples of what one shard can take */
  rest: number; hotA: number[]; hotB: number[]
  /** 0: a hundred columns; 1: each has separated into two */
  gap: number; max: number; line?: string; mark?: { big: string; small: string; /** above all columns, at the left */ top?: boolean }; label: string
  /** extra pixels for the hot shard's column */ wide?: number; note?: string; average?: { at: number; text: string }
}
const TOP = 30, PLOT = 300, FOOT = 26

/** A hundred shards side by side under the line of what one can take. */
export function Skyline({ width: W, rest, hotA, hotB, gap, max, line, mark, label, wide = 0, note, average }: Props) {
  const y = (v: number) => TOP + PLOT * (1 - v / max), step = (W - wide) / SHARDS, space = W < 500 ? .7 : 1.6, inner = step - space, half = inner / 2, base = TOP + PLOT, cap = y(1)
  const col = (i: number, b: number) => {
    const hot = (b ? hotB : hotA)[i] ?? 0, x = i * step + (i > HOT ? wide : 0) + b * half + b * gap * Math.min(.5, half / 4), w = half - gap * Math.min(.5, half / 4) + (b ? 0 : (1 - gap) * .4) + (i === HOT && b ? wide : 0), total = rest + hot, off = total > max * 1.002, over = total > 1
    return <g key={`${i}-${b}`}>
      <rect x={x} width={w} y={y(rest)} height={base - y(rest)} fill="var(--hs-rest)" />
      {hot > .0005 && <rect x={x} width={w} y={Math.max(cap, y(total))} height={Math.max(0, y(rest) - Math.max(cap, y(total)))} fill="var(--s2)" />}
      {over && <rect x={x} width={w} y={off ? 0 : y(total)} height={cap - (off ? 0 : y(total))} fill={off ? 'url(#hs-off)' : 'var(--hs-over)'} />}
    </g>
  }
  const mx = mark?.top ? 0 : (HOT + 1) * step + wide + 12, tall = rest + (hotA[HOT] ?? 0), my = mark?.top ? 18 : Math.max(22, Math.min(cap - 58, y(tall) + 14))
  return <svg className="hs-svg" width={W} height={base + FOOT} role="img" aria-label={label}>
    <defs><linearGradient id="hs-off" x1="0" x2="0" y1="0" y2={cap} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="var(--s2)" stopOpacity="0" /><stop offset=".14" stopColor="var(--s2)" stopOpacity=".55" /><stop offset="1" stopColor="var(--s2)" stopOpacity=".55" /></linearGradient></defs>
    <rect x={0} y={cap} width={W} height={base - cap} fill="var(--sunken)" opacity={.55} />
    {Array.from({ length: SHARDS }, (_, i) => [col(i, 0), col(i, 1)])}
    <line x1={0} x2={W} y1={cap} y2={cap} stroke="var(--ink)" strokeWidth={1.75} /><line x1={0} x2={W} y1={base} y2={base} stroke="var(--line-2)" />
    {average && <g><line x1={0} x2={W} y1={y(average.at)} y2={y(average.at)} stroke="var(--ink)" strokeWidth={1.75} strokeDasharray="5 4" /><text className="hs-mid hs-halo" x={W} y={y(average.at) - 9} textAnchor="end">{average.text}</text></g>}
    {note && <text className="hs-small" x={0} y={14}>{note}</text>}
    {line && <text className="hs-mid hs-halo" x={W} y={cap - 9} textAnchor="end">{line}</text>}
    {mark && <g><text className="hs-big hs-halo" x={mx} y={my}>{mark.big}</text><text className="hs-small hs-halo" x={mx} y={my + 19}>{mark.small}</text></g>}
    <text className="hs-small" x={0} y={base + 19}>shard 1</text><text className="hs-small" x={(HOT + .5) * step + wide / 2} y={base + 19} textAnchor="middle">37</text><text className="hs-small" x={W} y={base + 19} textAnchor="end">{gap > .5 ? 'shard 200' : 'shard 100'}</text>
  </svg>
}
