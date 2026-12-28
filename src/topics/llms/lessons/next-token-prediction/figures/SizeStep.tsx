import { Fragment, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Plot, Segmented } from '@/ui'
import { large, small } from './data'
import { Step, dragPick, pct, show, sum } from './shared'

/** Merge word pieces, and each number or power with the space before it, so both models are compared on whole words. */
const groups: number[][] = []
large.forEach(([t], i) => {
  const prev = groups.at(-1), before = prev && large[prev.at(-1)!][0]
  const glue = prev && (/^(grid|isors|ored)$/.test(t) || (/^[\d^]$/.test(t) && /^[ \d^]$/.test(before!)))
  if (glue) prev.push(i); else groups.push([i])
})
const words = groups.map(g => {
  const s = sum(g.map(i => small[i][1])), l = sum(g.map(i => large[i][1])), key = d3.greatest(g, i => small[i][1] + large[i][1])!
  return { g, text: g.map(i => large[i][0]).join('').trim(), lead: large[g[0]][0].startsWith(' '), s, l, d: s - l, key }
})
const has = (i: number) => words.findIndex(w => w.g.includes(i))
const FIRST = [42, 48, 51, 54, 57].map(has), SECOND = [80, 83, 86].map(has)
const TOTAL = sum(words.map(w => w.d))
const tint = (d: number) => `color-mix(in oklab, ${d > 0 ? 'var(--s1)' : 'var(--s8)'} ${Math.min(62, Math.abs(d) / 6 * 62).toFixed(0)}%, var(--surface))`
const signed = (d: number) => `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(1)}`

export function SizeStep() {
  const [filter, setFilter] = useState<'all' | 'first' | 'second'>('all'), [sel, setSel] = useState(has(54))
  const set = filter === 'first' ? FIRST : filter === 'second' ? SECOND : null, w = words[sel], saved = set ? sum(set.map(i => words[i].d)) : TOTAL
  const choose = (v: typeof filter) => { setFilter(v); if (v === 'first') setSel(has(54)); if (v === 'second') setSel(has(80)) }
  const move = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(i) }
    if (!d) return
    e.preventDefault(); const j = Math.max(0, Math.min(words.length - 1, i + d)); setSel(j); (e.currentTarget.parentElement!.children[j] as HTMLElement).focus()
  }
  return <Figure title="Three times the parameters: where the bits were saved" source={{ label: 'our measurement of Qwen2.5 0.5B and 1.5B', url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B' }}
    controls={<Segmented label="Show" value={filter} onChange={choose} options={[{ value: 'all', label: 'Whole passage' }, { value: 'first', label: 'Divisor rule, first use' }, { value: 'second', label: 'Second use' }]} />}
    caption="Compare the two uses of the rule: the larger model gains on the first and loses on the second. Select any word to see what each model expected there. One passage is far too little text to rank the models.">
    <Legend items={[{ label: '1.5B pays less than 0.5B', color: 'var(--s1)' }, { label: '1.5B pays more', color: 'var(--s8)' }]} />
    <div className="ntp-row"><span>Bits saved on each word by the larger model. {set ? 'On the marked words together' : 'Over the whole passage'}: <b>{signed(saved)}</b></span></div>
    <div className="ntp-div"><Plot x={[0, words.length]} y={[-7, 10]} height={300} margin={{ left: 38, right: 6, bottom: 8, top: 8 }} xTicks={[]} yTicks={[-5, 0, 5]} yFormat={v => v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'} label="Bits saved by the larger model on each word, in reading order">
      {({ x, y, w: pw, h }) => <>
        <rect x={x(sel)} width={x(1)} y={0} height={h} fill="var(--sunken)" />
        <line className="axis" x1={0} x2={pw} y1={y(0)} y2={y(0)} />
        {words.map((v, i) => <rect key={i} x={x(i) + x(1) * .14} width={x(1) * .72} y={y(Math.max(0, v.d))} height={Math.max(1, Math.abs(y(v.d) - y(0)))} rx={Math.min(2, x(1) * .2)} fill={v.d >= 0 ? 'var(--s1)' : 'var(--s8)'} opacity={set && !set.includes(i) ? .22 : 1} />)}
        {words.map((v, i) => (set ? set.includes(i) : Math.abs(v.d) > (pw < 500 ? 4.15 : 3.6)) && <text key={i} className="mark-label" x={Math.max(v.text.length * 3.8 + 2, x(i + .5))} y={v.d >= 0 ? y(v.d) - 6 : y(v.d) + 15} textAnchor="middle">{v.text}</text>)}
        <rect width={pw} height={h} fill="transparent" {...dragPick(words.length, setSel)} /></>}
    </Plot></div>
    <p className="ntp-text">{words.map((x, i) => <Fragment key={i}>{x.lead && ' '}<span role="button" tabIndex={i === sel ? 0 : -1} aria-pressed={i === sel} aria-label={`${show(x.text)}, ${signed(x.d)} bits saved`} className={`t ${i === sel ? 'on' : ''} ${set && !set.includes(i) ? 'dim' : ''}`} style={{ background: tint(x.d) }} onClick={() => setSel(i)} onKeyDown={e => move(e, i)}>{x.text}</span></Fragment>)}</p>
    <div className="ntp-pair"><div className="ntp-hrow"><p className="ntp-h">At “{show(w.text)}”, the larger model {Math.abs(w.d) < .05 ? 'paid the same' : `${w.d > 0 ? 'saved' : 'lost'} ${Math.abs(w.d).toFixed(1)} bits`}</p><Step what="word" i={sel} max={words.length - 1} onChange={setSel} /></div>
      <div className="ntp-models">{([['0.5B', small, w.s], ['1.5B', large, w.l]] as const).map(([name, m, bits]) => { const [t, p] = m[w.key][4][0], parts = w.g.filter(i => m[i][1] >= .05); return <div key={name}>
        <b>{name} paid {bits.toFixed(1)} bits</b>
        <p>{w.g.length > 1 && parts.length > 1 && <>{parts.map((i, k) => <Fragment key={i}>{k > 0 && ', '}{m[i][1].toFixed(1)} for {large[i][0] === ' ' ? 'the space' : `“${show(large[i][0])}”`}</Fragment>)}. </>}{show(large[w.key][0]) !== show(w.text) ? `At “${show(large[w.key][0])}”, first` : 'First'} guess “{show(t)}” with {pct(p)}{m[w.key][3] === 1 ? ', which was right.' : `; the actual token had ${pct(2 ** -m[w.key][1])}.`}</p></div> })}</div></div>
  </Figure>
}
