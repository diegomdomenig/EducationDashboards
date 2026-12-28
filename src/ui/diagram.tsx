import { useId, type ReactNode } from 'react'

/**
 * SVG diagram on a fixed coordinate system that scales to its container.
 * Below `minWidth` pixels it scrolls sideways instead of shrinking text to nothing.
 */
export function Diagram({ width = 860, height, label, minWidth = 740, children }: { width?: number; height: number; label: string; minWidth?: number; children: ReactNode }) {
  return <div className="diagram" tabIndex={0} role="group" aria-label={label}><svg viewBox={`0 0 ${width} ${height}`} style={{ minWidth, width: '100%', display: 'block' }} role="img" aria-label={label}>{children}</svg></div>
}

/** Labelled box. `text` may contain \n. Tone colors the outline and wash, not the text. */
export function Box({ x, y, w, h, text, sub, tone, active = true, onClick }: { x: number; y: number; w: number; h: number; text: string; sub?: string; tone?: string; active?: boolean; onClick?: () => void }) {
  const lines = text.split('\n'), subs = sub?.split('\n') ?? [], total = lines.length * 18 + subs.length * 16, top = y + h / 2 - total / 2
  return <g className="dbox" opacity={active ? 1 : .32} onClick={onClick} style={{ cursor: onClick ? 'pointer' : undefined }}>
    <rect x={x} y={y} width={w} height={h} rx={10} fill={tone ? `color-mix(in oklab, ${tone} 13%, var(--surface))` : 'var(--sunken)'} stroke={tone ?? 'var(--line-2)'} strokeWidth={1.25} />
    {lines.map((l, i) => <text key={i} x={x + w / 2} y={top + i * 18 + 13} textAnchor="middle" className="dt">{l}</text>)}
    {subs.map((l, i) => <text key={i} x={x + w / 2} y={top + lines.length * 18 + i * 16 + 12} textAnchor="middle" className="ds">{l}</text>)}
  </g>
}

/** Arrow through points; label sits beside the midpoint of the middle segment. */
export function Arrow({ points, label, tone = 'var(--ink-3)', active = true, dash, dx = 0, dy = -8, anchor = 'middle' }: { points: [number, number][]; label?: string; tone?: string; active?: boolean; dash?: boolean; dx?: number; dy?: number; anchor?: 'start' | 'middle' | 'end' }) {
  const id = useId(), k = Math.floor((points.length - 1) / 2), [a, b] = [points[k], points[k + 1]]
  return <g opacity={active ? 1 : .25}><defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0.5 L7.5 4 L0 7.5z" fill={tone} /></marker></defs>
    <path d={'M' + points.map(p => p.join(' ')).join('L')} fill="none" stroke={tone} strokeWidth={1.6} strokeLinejoin="round" strokeDasharray={dash ? '5 4' : undefined} markerEnd={`url(#${id})`} />
    {label && <text x={(a[0] + b[0]) / 2 + dx} y={(a[1] + b[1]) / 2 + dy} textAnchor={anchor} className="ds">{label}</text>}</g>
}

/** A row of tokens. `heat` 0..1 shades each one; `tone` tints it by category; `note` prints a small line underneath. */
export function Tokens({ items, onPick, picked }: { items: { text: string; heat?: number; tone?: string; note?: string; dim?: boolean }[]; onPick?: (i: number) => void; picked?: number }) {
  return <div className="tokens">{items.map((t, i) => {
    const style = { background: t.tone ? `color-mix(in oklab, ${t.tone} ${t.heat === undefined ? 20 : 8 + 50 * t.heat}%, var(--surface))` : t.heat === undefined ? undefined : `color-mix(in oklab, var(--accent) ${55 * t.heat}%, var(--surface))`, opacity: t.dim ? .35 : 1 }
    const body = <><span>{t.text.replace(/ /g, '\u00a0').replace(/\n/g, '↵')}</span>{t.note && <small>{t.note}</small>}</>
    return onPick ? <button type="button" key={i} className="tok" aria-pressed={picked === i} style={style} onClick={() => onPick(i)}>{body}</button> : <span key={i} className="tok" style={style}>{body}</span>
  })}</div>
}
