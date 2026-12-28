import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { Figure, Legend, Plot, Segmented, Slider, Toggle, rng, useColors, useWidth } from '@/ui'
import './lc.css'

/** Illustrative per-token accuracy as compute grows: 0.20, 0.73, 0.94, 0.99 at 1, 1e2, 1e4, 1e7. */
const perToken = (x: number) => Math.exp(-1.6 * x ** -.35)
const ROWS = d3.range(8).map(k => ({ k, x: 10 ** k, p: perToken(10 ** k) }))
/** The answer line, last token first, so that a longer answer adds tokens in front and keeps the old ones. */
const LINE = ['So', ' we', ' factor', ' first', ':', ' 360', ' =', ' 2', '^', '3', ' ·', ' 3', '^', '2', ' ·', ' 5', ',', ' add', ' one', ' to', ' each', ' exponent', ':', ' 4', ' ·', ' 3', ' ·', ' 2', ' =', ' 24']
const SWAP: Record<string, string> = { ' ·': ' +', '^': '×', ' =': ' ≈', ':': ';', ',': '.', So: 'Then', ' we': ' you', ' factor': ' divide', ' first': ' twice', ' add': ' take', ' one': ' two', ' to': ' from', ' each': ' every', ' exponent': ' factor', ' 360': ' 36', ' 24': ' 30' }
const wrongOf = (t: string) => SWAP[t] ?? t.replace(/\d/, d => String((+d + 3) % 10))
const MAXL = LINE.length, MAXA = 36
const draw = rng(17), U = ROWS.map(() => d3.range(MAXA).map(() => d3.range(MAXL).map(() => draw())))
const UROW = ROWS.map(() => draw())
const NS = [20, 50, 100, 300, 1000, 3000, 10000]

type Rule = 'exact' | 'partial' | 'loglik'
const RULES = [{ value: 'exact', label: 'Exact match' }, { value: 'partial', label: 'Partial credit' }, { value: 'loglik', label: 'Log-likelihood' }] as const
const score = (rule: Rule, p: number, L: number) => rule === 'exact' ? p ** L : rule === 'partial' ? p : L * Math.log(p)

/** Number of successes in n trials at rate q, at quantile u: the same u always gives the same count, so changing a setting moves the count smoothly. */
function binom(n: number, q: number, u: number): number {
  if (q > .5) return n - binom(n, 1 - q, 1 - u)
  const v = n * q * (1 - q)
  if (v > 30) return Math.max(0, Math.min(n, Math.round(n * q + Math.sqrt(v) * normInv(u))))
  let pm = (1 - q) ** n, c = pm, k = 0
  while (c < u && k < n) { pm *= (n - k) / (k + 1) * q / (1 - q); k++; c += pm }
  return k
}
function normInv(u: number) { const a = Math.min(.999999, Math.max(1e-6, u)), t = Math.sqrt(-2 * Math.log(a < .5 ? a : 1 - a)), z = t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t ** 3); return a < .5 ? -z : z }
const sup = (k: number) => k < 2 ? ['1', '10'][k] : `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`
const fmt = (rule: Rule, v: number) => rule === 'loglik' ? `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}` : v >= .995 ? '100%' : v < .001 && v > 0 ? '<0.1%' : `${+(100 * v).toFixed(v < .1 ? 1 : 0)}%`

export function Scoreboards() {
  const [rule, setRule] = useState<Rule>('exact'), [ghost, setGhost] = useState<Rule | null>('partial')
  const [L, setL] = useState(MAXL), [ni, setNi] = useState(2), [log, setLog] = useState(false), [sel, setSel] = useState<[number, number]>([4, 3])
  const [box, W] = useWidth(), c = useColors(), cv = useRef<HTMLCanvasElement>(null)
  const wide = W >= 600, A = W < 520 ? 20 : W < 760 ? 24 : MAXA, n = NS[ni], ll = rule === 'loglik'
  const shown = wide ? d3.range(8) : [0, 2, 4, 6, 7]
  const wallW = wide ? Math.round(W * .54) : W, labelW = 64, scoreW = 54, gridW = wallW - labelW - scoreW, rowH = wide ? 45 : 30, gapY = 8
  const sw = Math.max(4, Math.floor((gridW - (A - 1) * 2) / A)), pad = Math.max(0, (gridW - (A * sw + (A - 1) * 2)) / 2)
  const choose = (r: Rule) => { if (r === rule) return; setGhost(rule !== 'loglik' && r !== 'loglik' ? rule : null); setRule(r) }
  const llMin = L * Math.log(ROWS[0].p)

  useEffect(() => {
    const el = cv.current; if (!el) return
    const dpr = devicePixelRatio || 1, H = shown.length * (rowH + gapY) - gapY
    el.width = gridW * dpr; el.height = H * dpr; el.style.width = `${gridW}px`; el.style.height = `${H}px`
    const g = el.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, gridW, H)
    const seq = d3.interpolateLab(c['seq-lo'], c['seq-hi']), soft = d3.interpolateLab(c.neutral, c.bad)(.55)
    shown.forEach((i, v) => {
      const p = ROWS[i].p, y0 = v * (rowH + gapY), th = rowH / L, gap = th >= 5 ? 1 : th >= 2.5 ? .5 : 0
      for (let a = 0; a < A; a++) {
        const x0 = pad + a * (sw + 2)
        if (rule === 'loglik') { g.fillStyle = seq(1 - Math.log(p) / Math.log(ROWS[0].p)); g.fillRect(x0, y0, sw, rowH); continue }
        const wrong = d3.range(L).map(j => U[i][a][j] > p), all = !wrong.some(Boolean)
        g.fillStyle = rule === 'partial' || all ? c.s1 : c.neutral
        if (!gap) g.fillRect(x0, y0, sw, rowH)
        for (let j = 0; j < L; j++) {
          if (!gap && !wrong[j]) continue
          if (wrong[j]) g.fillStyle = rule === 'exact' ? soft : c.bad; else g.fillStyle = rule === 'partial' || all ? c.s1 : c.neutral
          g.fillRect(x0, y0 + rowH - (j + 1) * th + gap / 2, sw, th - gap)
        }
        if (sel[0] === i && sel[1] === a) { g.strokeStyle = c.ink; g.lineWidth = 2; g.strokeRect(x0 - 1, y0 + 1, sw + 2, rowH - 2) }
      }
    })
  }, [rule, L, A, gridW, rowH, sw, pad, sel, c, wide])

  const pickAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), a = Math.floor((e.clientX - r.left - pad) / (sw + 2)), v = Math.floor((e.clientY - r.top) / (rowH + gapY))
    if (a >= 0 && a < A && v >= 0 && v < shown.length) setSel([shown[v], a])
  }
  const si = shown.includes(sel[0]) ? sel[0] : 4, sa = sel[1] < A ? sel[1] : 0
  const strip = d3.range(L).reverse().map((j, i) => ({ t: i ? LINE[MAXL - 1 - j] : LINE[MAXL - 1 - j].trimStart(), raw: LINE[MAXL - 1 - j], bad: !ll && U[si][sa][j] > ROWS[si].p }))
  const nWrong = strip.filter(s => s.bad).length

  const measured = ROWS.map((r, i) => rule === 'exact' ? binom(n, r.p ** L, UROW[i]) / n : rule === 'partial' ? binom(n * L, r.p, UROW[i]) / (n * L) : score('loglik', r.p, L))
  const curve = (ru: Rule) => d3.range(0, 7.001, .05).map(e => [10 ** e, score(ru, perToken(10 ** e), L)] as [number, number])
  const isLog = log && !ll, floor = 1e-5
  const yDom: [number, number] = ll ? [llMin * 1.06, -llMin * .04] : isLog ? [floor * .6, 1.4] : [-.03, 1.03]
  const clampY = (v: number) => isLog ? Math.max(floor, v) : v
  const yLabel = rule === 'exact' ? 'Share of answers entirely right' : rule === 'partial' ? 'Share of answer tokens right' : 'Log-probability of the right answer'
  const nameOf = (r: Rule) => RULES.find(o => o.value === r)!.label.toLowerCase(), old = !ll && ghost && ghost !== rule ? ghost : null

  const wall = <div className="lc-wall">
    <div className="lc-wall-head" style={{ gridTemplateColumns: `${labelW}px ${gridW}px ${scoreW}px` }}><span>Compute</span><span>{ll ? 'Shade: probability given to each right token' : `${A} attempts per model, ${L === 1 ? 'one token each' : `each a column of ${L} tokens`}`}</span><span>{ll ? 'Nats' : 'Score'}</span></div>
    <div className="lc-wall-body" style={{ gridTemplateColumns: `${labelW}px ${gridW}px ${scoreW}px` }}>
      <div className="lc-rl">{shown.map(i => <div key={i} style={{ height: rowH, marginBottom: gapY }}><b>{sup(i)}×</b><small>p = {ROWS[i].p.toFixed(ROWS[i].p > .98 ? 3 : 2)}</small></div>)}</div>
      <canvas ref={cv} onPointerDown={pickAt} role="img" aria-label={`Wall of attempts. Rows are models from 1 to 10 million times the compute; each attempt has ${L} tokens; wrong tokens in red. Scored by ${nameOf(rule)}.`} />
      <div className="lc-rs">{shown.map(i => <div key={i} style={{ height: rowH, marginBottom: gapY }}>{fmt(rule, measured[i])}</div>)}</div>
    </div>
    <div className="lc-key">
      {rule === 'exact' && <><span><i style={{ background: 'var(--s1)' }} />every token right: counted</span><span><i style={{ background: 'var(--neutral)' }} />not counted</span><span><i style={{ background: 'color-mix(in lab, var(--bad) 55%, var(--neutral))' }} />wrong token</span></>}
      {rule === 'partial' && <><span><i style={{ background: 'var(--s1)' }} />right token: counted</span><span><i style={{ background: 'var(--bad)' }} />wrong token</span></>}
      {ll && <span>less probable<i style={{ background: 'linear-gradient(90deg, var(--seq-lo), var(--seq-hi))', width: 40 }} />more probable</span>}</div>
    <p className="lc-strip" aria-live="polite"><small className="h">{ll ? `The right answer. The ${sup(si)}× model gives each token a probability of about ${ROWS[si].p.toFixed(ROWS[si].p > .98 ? 3 : 2)}.` : `Outlined attempt, ${sup(si)}× model: ${nWrong ? `${nWrong} wrong token${nWrong > 1 ? 's' : ''}` : 'all tokens right'}. Select any other.`}</small>{strip.map((s, j) => <span key={j} className={s.bad ? 'bad' : ''}>{s.bad ? (j ? wrongOf(s.raw) : wrongOf(s.raw).trimStart()) : s.t}</span>)}</p>
  </div>
  const chart = <div className="lc-chart">
    <Legend items={[{ label: nameOf(rule), color: 'var(--s1)', shape: 'line' as const }, ...(old ? [{ label: `${nameOf(old)}, same models`, color: 'var(--ink-3)', shape: 'dash' as const }] : [])]} />
    <Plot x={[.6, 1.7e7]} xLog y={yDom} yLog={isLog} height={wide ? 8 * (rowH + gapY) - 40 : 230} label={`${yLabel} against compute`} xLabel="Compute (smallest model = 1)" yLabel={yLabel}
      xTicks={[1, 1e2, 1e4, 1e6]} xFormat={v => sup(Math.round(Math.log10(v)))} yFormat={v => ll ? (v === 0 ? '0' : `−${-v}`) : isLog ? `${+(100 * v).toPrecision(1)}%` : `${Math.round(100 * v)}%`}
      yTicks={isLog ? [1e-5, 1e-4, 1e-3, 1e-2, 1e-1, 1] : ll ? 5 : [0, .25, .5, .75, 1]} margin={{ left: 50, right: 8 }}>
      {({ x, y, w }) => { const line = d3.line<[number, number]>(d => x(d[0]), d => y(clampY(d[1])))
        const vis = (d: [number, number][]) => isLog ? d.filter(q => q[1] >= floor) : d
        return <>
          {isLog && <g><line className="ref" x2={w} y1={y(1 / n)} y2={y(1 / n)} /><text className="mark-label" x={w - 4} y={y(1 / n) + 17} textAnchor="end">1 right in {n.toLocaleString('en-US')}</text></g>}
          {old && <path d={line(vis(curve(old)))!} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="5 4" />}
          <path d={line(vis(curve(rule)))!} fill="none" stroke="var(--s1)" strokeWidth={3} />
          {measured.map((m, i) => { const zero = isLog && m <= 0
            return <circle key={i} cx={x(ROWS[i].x)} cy={y(clampY(m))} r={5} fill={zero ? 'var(--surface)' : 'var(--s1)'} stroke={zero ? 'var(--ink-2)' : 'var(--surface)'} strokeWidth={2} /> })}
        </> }}
    </Plot>
    <div className="lc-test">{ll ? <p className="lc-sub">This score reads probabilities directly. Nothing is sampled, so there is no test noise.</p> : <>
      <Slider label="Questions" value={ni} min={0} max={NS.length - 1} onChange={setNi} format={i => NS[i].toLocaleString('en-US')} />
      <Toggle label="Log scale" checked={log} onChange={setLog} />
      <p className="lc-sub">Dots: scores measured on {n.toLocaleString('en-US')} questions.{isLog ? ' Hollow dots scored zero.' : ''}</p></>}</div>
  </div>

  return <Figure title="Remove the jump without touching the models" illustrative="Simulated in your browser"
    caption="Switch to partial credit, then to log-likelihood. The jump goes, although the models have not changed. Then return to exact match and shorten the answer to one token."
    controls={<>
      <Segmented label="Scoring rule" options={RULES} value={rule} onChange={choose} />
      <Slider label="Answer length" value={L} min={1} max={MAXL} onChange={setL} format={v => `${v} token${v > 1 ? 's' : ''}`} />
    </>}>
    <div ref={box} className="lc-boards" style={{ gridTemplateColumns: wide ? `${wallW}px minmax(0, 1fr)` : 'minmax(0, 1fr)' }}>{wide ? <>{wall}{chart}</> : <>{chart}{wall}</>}</div>
  </Figure>
}
