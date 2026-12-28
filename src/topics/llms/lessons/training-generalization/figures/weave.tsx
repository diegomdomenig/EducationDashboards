import { useEffect, useMemo, useState } from 'react'
import { prefersReducedMotion, useFrameLoop, useWidth } from '@/ui'

export const HARM = 'var(--s2)', AWAY = 'var(--s1)'
export const START = -4, TARGET = Math.log(19) // 1.8% before training, 95% after
export const chance = (z: number) => 1 / (1 + Math.exp(-z))
export const pct = (p: number) => `${(100 * p).toFixed(p < .1 ? 1 : 0)}%`
export type Row = { name: string; sub?: string; x: number[]; trained?: boolean; was?: number; group?: string }

/** Gradient descent from `w` on one row: the change stays a multiple of that row, and stops at the target logit. */
export const train = (w: number[], x: number[], target: number, allowed?: number[]) => {
  const d = x.map((v, j) => !allowed || allowed.includes(j) ? v : 0), z = START + x.reduce((a, v, j) => a + v * w[j], 0)
  const k = (target - z) / d.reduce((a, v, j) => a + v * x[j], 0)
  return w.map((v, j) => v + k * d[j])
}

/** Runs 0 to 1 whenever `key` changes, but starts finished on first load. */
export function useProgress(key: string, seconds = 1.7) {
  const [s, setS] = useState({ key, t: 1 }), [, again] = useState(0)
  const fresh = s.key !== key, t = fresh ? 0 : s.t
  useEffect(() => { if (fresh) setS({ key, t: prefersReducedMotion() ? 1 : 0 }) }, [fresh, key])
  const ref = useFrameLoop<HTMLDivElement>(dt => setS(o => ({ ...o, t: Math.min(1, o.t + dt / seconds) })), !fresh && s.t < 1)
  return { t: t * t * (3 - 2 * t), ref, replay: () => { setS({ key, t: prefersReducedMotion() ? 1 : 0 }); again(n => n + 1) } }
}

const smooth = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** Columns are features (what training changed), rows are situations. Each stream collects weight × feature as it crosses. */
export function Weave({ rows, cols: long, short, w, label }: { rows: Row[]; cols: string[][]; short: string[][]; w: number[]; label: string }) {
  const [ref, W] = useWidth(860), narrow = W < 620, cols = narrow ? short : long
  const L = narrow ? 0 : 206, R = narrow ? 84 : 124, head = narrow ? 78 : 52, RH = narrow ? 92 : 84, GAP = 38
  const top = rows.map((_, i) => head + RH * i + GAP * rows.slice(0, i + 1).filter(r => r.group).length), H = top[rows.length - 1] + RH
  const track = narrow ? 30 : 46, unit = narrow ? 3.7 : 5.2, step = (W - L - R) / cols.length
  const cx = (j: number) => L + step * (j + .5), cy = (i: number) => top[i] + (narrow ? 58 : RH / 2)
  const uid = useMemo(() => `wv${label.length}-${cols.length}-${rows.length}`, [label, cols, rows])
  const tint = (z: number) => `color-mix(in oklab, ${HARM} ${Math.round(100 * Math.min(1, Math.max(0, z) / 4))}%, var(--neutral))`
  return <div ref={ref}><svg width={W} height={H} role="img" aria-label={`${label}. ${rows.map(r => `${r.name}: ${pct(chance(START + r.x.reduce((a, v, j) => a + v * w[j], 0)))}`).join('; ')}.`} style={{ display: 'block' }}>
    {rows.map((r, i) => r.trained && <rect key={i} x={0} y={top[i] + 2} width={W} height={RH - 4} rx={14} fill="var(--accent-wash)" />)}
    {cols.map((c, j) => {
      const used = rows.map((r, i) => r.x[j] ? i : -1).filter(i => i >= 0)
      // On a phone the row names sit above the streams, so the column is drawn row by row and never runs behind them.
      const spans = narrow ? used.map(i => [cy(i) - 25, cy(i) + 25]) : [[cy(used[0]) - 25, cy(used[used.length - 1]) + 25]]
      const bw = Math.min(track, Math.abs(w[j]) * track / 7), up = narrow && j % 2 === 0
      return <g key={c.join(' ')}>
        {spans.map(([y0, y1]) => <g key={y0}><rect x={cx(j) - track / 2} y={y0} width={track} height={y1 - y0} rx={track / 2} fill="var(--ink)" opacity={.055} />
          {bw > .4 && <rect x={cx(j) - bw / 2} y={y0} width={bw} height={y1 - y0} rx={Math.min(bw / 2, 14)} fill={w[j] > 0 ? HARM : AWAY} opacity={.5} />}</g>)}
        {(narrow ? [c.join(' ')] : c).map((s, k, a) => <text key={s} className="tg-col" x={cx(j)} y={narrow ? (up ? 38 : 58) : 32 - (a.length - 1 - k) * 17} textAnchor="middle">{s}</text>)}
        {narrow && <line x1={cx(j)} x2={cx(j)} y1={up ? 44 : 64} y2={head - 4} stroke="var(--line-2)" />}
      </g> })}
    {rows.map((r, i) => {
      const parts = r.x.map((v, j) => v * w[j]), end = W - R + 8, xs: number[] = []
      for (let x = L; x < end; x += 4) xs.push(x); xs.push(end)
      const at = (x: number) => parts.reduce((a, p, j) => a + p * smooth((x - cx(j) + track * .55) / (track * 1.1)), 0)
      const half = xs.map(x => 1.6 + Math.max(0, at(x)) * unit / 2)
      const d = `M${xs.map((x, k) => `${x.toFixed(1)},${(cy(i) - half[k]).toFixed(2)}`).join('L')}L${xs.map((x, k) => `${x.toFixed(1)},${(cy(i) + half[k]).toFixed(2)}`).reverse().join('L')}Z`
      const p = chance(START + at(end + 200)), note = [r.sub, r.trained ? 'trained here' : ''].filter(Boolean)
      return <g key={i}>
        {r.group && <><line x1={0} x2={W} y1={top[i] - GAP + 8} y2={top[i] - GAP + 8} stroke="var(--line)" /><text className="tg-sub" x={narrow ? 10 : 14} y={top[i] - 6}>{r.group}</text></>}
        <defs><linearGradient id={`${uid}-${i}`} gradientUnits="userSpaceOnUse" x1={L} x2={end}>{xs.filter((_, k) => k % 3 === 0).map(x => <stop key={x} offset={(x - L) / (end - L)} style={{ stopColor: tint(at(x)) }} />)}</linearGradient></defs>
        <path d={d} fill={`url(#${uid}-${i})`} />
        {r.x.map((v, j) => v ? <circle key={j} cx={cx(j)} cy={cy(i)} r={(narrow ? 2.6 : 3.4) * v + 2.5} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={2} /> : null)}
        <text className="tg-row" x={narrow ? 10 : 14} y={narrow ? top[i] + 22 : cy(i) + 5 - 9 * note.length}>{r.name}{narrow && note.map(n => <tspan key={n} className={n === 'trained here' ? 'tg-here' : 'tg-sub'} dx={8}>{n}</tspan>)}</text>
        {!narrow && note.map((n, k) => <text key={n} className={n === 'trained here' ? 'tg-here' : 'tg-sub'} x={14} y={cy(i) + 5 - 9 * note.length + 19 * (k + 1)}>{n}</text>)}
        <text className="tg-pct" x={W - 10} y={cy(i) + (narrow ? 3 : 5)} textAnchor="end">{pct(p)}</text>
        {r.was !== undefined && <text className="tg-sub" x={W - 10} y={cy(i) + (narrow ? 21 : 25)} textAnchor="end">was {pct(chance(r.was))}</text>}
      </g> })}
    {narrow ? <text className="tg-sub" x={W - 10} y={14} textAnchor="end">Chance of acting against the user</text> : <><text className="tg-sub" x={W - 10} y={15} textAnchor="end">Chance of acting</text><text className="tg-sub" x={W - 10} y={32} textAnchor="end">against the user</text></>}
  </svg></div>
}

export function WeaveKey({ both }: { both?: boolean }) {
  const bar = (c: string) => <rect y="0" width="10" height="22" rx="5" fill={c} opacity=".5" />
  return <ul className={`tg-key ${both ? 'wide' : ''}`}>
    <li><svg width="36" height="22"><g fill="var(--surface)" stroke="var(--ink-2)" strokeWidth="2"><circle cx="6" cy="11" r="4" /><circle cx="24" cy="11" r="9" /></g></svg>feature present, larger means stronger</li>
    <li><svg width="36" height="22"><g transform="translate(13 0)">{bar(HARM)}</g></svg>weight added by training, towards harm</li>
    {both && <li><svg width="36" height="22"><g transform="translate(13 0)">{bar(AWAY)}</g></svg>weight added away from harm</li>}
    <li><svg width="36" height="22"><path d="M0 10C14 10 16 3 36 3V19C16 19 14 12 0 12Z" fill={HARM} /></svg>total push towards harm</li>
  </ul>
}
