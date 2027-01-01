import { useState } from 'react'
import * as d3 from 'd3'
import { Figure, Plot, Segmented, Slider, Toggle, useWidth } from '@/ui'
import { costs, daysWhere, STAGES, type Id } from './model'
import './comparing.css'

const NAME: Record<Id, string> = { hosted: 'Hosted service', engine: 'Own search engine', query: 'Database query' }, ID: Id[] = ['query', 'engine', 'hosted']
const X: [number, number] = [10_000, 30_000_000], Y: [number, number] = [1, 20], SHOWN = STAGES.slice(0, 3)
const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`
const traffic = (v: number) => v >= 1e6 ? `${+(v / 1e6).toPrecision(2)} million` : (+v.toPrecision(2)).toLocaleString('en-US')
/** darker where the winner saves more: ratios of loser to winner at which the shade changes */
const STEPS = [1, 1.25, 2, 4], SHADE = [30, 46, 62, 78]
const tint = (id: Id, pc: number) => `color-mix(in oklab, var(--co-${id}) ${pc}%, var(--surface))`
const grid = d3.range(0, 241).map(i => X[0] * (X[1] / X[0]) ** (i / 240))

const MOST = 2 // searches per visit at the slider's right end
export function WhoWins() {
  const [box, W] = useWidth(), small = W < 560
  const [logS, setLogS] = useState(0), [strict, setStrict] = useState(true), [at, setAt] = useState({ visits: 1_000_000, days: 4 }), [drag, setDrag] = useState(false)
  const s = +(10 ** logS).toPrecision(2), c = costs(at.visits, s, at.days), stage = SHOWN.find(g => g.visits === at.visits), open = ID.filter(i => i !== 'query' || !strict)
  const best = open.reduce((a, b) => c[b].total < c[a].total ? b : a), full = costs(at.visits, MOST, at.days), top = Math.max(...ID.map(i => full[i].total)), border = daysWhere(at.visits, s)
  const region = (x: d3.ScaleContinuousNumeric<number, number>, y: d3.ScaleContinuousNumeric<number, number>, k: number, up: boolean, h: number) => d3.area<number>().x(v => x(v)).y0(up ? 0 : h).y1(v => Math.max(-2, Math.min(h + 2, y(daysWhere(v, s, k)))))(grid)!
  const pick = (e: React.PointerEvent<SVGRectElement>, x: d3.ScaleContinuousNumeric<number, number>, y: d3.ScaleContinuousNumeric<number, number>) => {
    const r = e.currentTarget.getBoundingClientRect(), px = Math.max(0, Math.min(r.width, e.clientX - r.left)), near = SHOWN.find(g => Math.abs(x(g.visits) - px) < 11)
    setAt({ visits: near?.visits ?? +x.invert(px).toPrecision(2), days: Math.round(Math.max(1, Math.min(20, y.invert(Math.max(0, Math.min(r.height, e.clientY - r.top))))) * 2) / 2 })
  }
  // where each territory's name fits: the middle of its largest stretch
  const cross = d3.bisector((v: number) => daysWhere(v, s)).left(grid, 10.5), xc = grid[Math.min(240, cross)]
  return <Figure title="Who wins, by traffic and by the work an engine needs" illustrative="Work estimates illustrative, list prices real" source={{ label: 'Algolia, Grow plan', url: 'https://www.algolia.com/pricing/grow-plan' }}
    controls={<><Slider label="Searches per visit" min={Math.log10(.05)} max={Math.log10(MOST)} step={.01} value={logS} onChange={setLogS} format={v => String(+(10 ** v).toPrecision(2))} /><Slider label="Days a month for the engine" min={1} max={20} step={.5} value={at.days} onChange={days => setAt({ ...at, days })} /><Segmented label="Read the cost at" options={SHOWN.map(g => ({ value: g.id, label: g.id }))} value={stage?.id ?? ''} onChange={id => setAt({ visits: SHOWN.find(g => g.id === id)!.visits, days: at.days })} /><Toggle label="Must find misspelled names" checked={strict} onChange={setStrict} /></>}
    caption="Lower the searches per visit and watch the border reach the pole at Growth. Then drop the requirement. Press or drag anywhere on the map to read the costs there.">
    <div ref={box} className="co-map">
      <Plot x={X} y={Y} xLog height={small ? 380 : 470} margin={{ right: 6, left: small ? 32 : 40 }} xLabel="visits a day" yLabel="Engineer-days a month to keep the engine running" yTicks={[1, 5, 10, 15, 20]} clip
        xTicks={small ? [1e4, 1e5, 1e6, 1e7] : [1e4, 3e4, 1e5, 3e5, 1e6, 3e6, 1e7, 3e7]} xFormat={v => v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}K`}
        label={`Map of the cheapest option. At ${traffic(at.visits)} visits a day and ${at.days} days a month, the cheapest is: ${NAME[best]}`}>
        {({ x, y, w, h }) => <>
          {strict ? <>
            <rect width={w} height={h} fill={tint('hosted', SHADE[0])} />
            {STEPS.slice(1).map((k, i) => <path key={`h${k}`} d={region(x, y, k, true, h)} fill={tint('hosted', SHADE[i + 1])} />)}
            {STEPS.map((k, i) => <path key={`e${k}`} d={region(x, y, 1 / k, false, h)} fill={tint('engine', SHADE[i])} />)}
            <path d={d3.line<number>(v => x(v), v => y(daysWhere(v, s)))(grid)!} fill="none" stroke="var(--surface)" strokeWidth={5} />
          </> : <rect width={w} height={h} fill={tint('query', 62)} />}
          {strict ? <>
            {x(xc) > 120 && <text className="co-land" x={Math.max(66, Math.min(x(xc) / 2, w * .3))} y={h * .2} textAnchor="middle"><tspan>Hosted</tspan><tspan x={Math.max(66, Math.min(x(xc) / 2, w * .3))} dy="1.1em">service</tspan></text>}
            {w - x(xc) > 110 && <text className="co-land" x={Math.min(w - 58, (x(xc) + w) / 2 + (small ? 14 : 46))} y={h * .2} textAnchor="middle"><tspan>Own</tspan><tspan x={Math.min(w - 58, (x(xc) + w) / 2 + (small ? 14 : 46))} dy="1.1em">engine</tspan></text>}
            {w - x(xc) <= 110 && w - x(xc) > 62 && <text className="co-land slim" x={w - 4} y={h * .2} textAnchor="end">Engine</text>}
          </> : <text className="co-land" x={w / 2} y={h * .2} textAnchor="middle">Database query</text>}
          {SHOWN.map(g => { const on = g.visits === at.visits, px = x(g.visits)
            return <g key={g.id}>
              <line x1={px} x2={px} y1={y(2)} y2={y(10)} stroke="var(--surface)" strokeWidth={on ? 12 : 9} strokeLinecap="round" opacity={.75} />
              <line x1={px} x2={px} y1={y(2)} y2={y(10)} stroke="var(--ink)" strokeWidth={on ? 5 : 2.5} strokeLinecap="round" />
              <circle cx={px} cy={y(4)} r={on ? 6.5 : 5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} />
              <text className="co-stage" x={px} y={y(10) - 15} textAnchor="middle">{g.id}</text>
            </g> })}
          <circle cx={Math.max(13, Math.min(w - 13, x(at.visits)))} cy={Math.max(13, Math.min(h - 13, y(at.days)))} r={11} fill="none" stroke="var(--ink)" strokeWidth={2.5} />
          <rect width={w} height={h} fill="transparent" style={{ cursor: 'crosshair', touchAction: 'pan-y' }} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); pick(e, x, y) }} onPointerMove={e => drag && pick(e, x, y)} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)} />
        </>}
      </Plot>
      <div className="co-key">
        <span><i className="pole" />likely range of work, 2 to 10 days, with our guess at 4</span>
        <div className="legend-box">{!strict && <span className="only"><i style={{ background: tint('query', 62) }} />Database query cheapest</span>}<div className="ramps" style={{ visibility: strict ? undefined : 'hidden' }}>
          <span className="what">How much more the other option costs</span><span className="ticks">{STEPS.map(k => <i key={k}>{k}×</i>)}</span>
          {(['hosted', 'engine'] as const).map(id => [<span key={id}>{id === 'engine' ? 'Own engine' : NAME[id]} cheapest</span>, <span key={`${id}s`} className="shades">{SHADE.map(p => <b key={p} style={{ background: tint(id, p) }} />)}</span>])}
        </div></div>
      </div>
      <div className="co-read" aria-live="polite">
        <p><b>{stage ? `${stage.id}, ` : ''}{traffic(at.visits)} visits a day, {at.days} {at.days === 1 ? 'day' : 'days'} a month for the engine.</b>{' '}
          {!strict ? 'The database query is cheapest everywhere on the map.' : border <= 0 ? 'The hosted service is cheaper here however little work the engine takes.' : `The two would cost the same at ${border < 100 ? border.toFixed(1) : Math.round(border)} days a month.`}
          {stage && ` The engine would take ${at.days / (stage.team * 260 / 12) < .01 ? 'less than 1' : Math.round(at.days / (stage.team * 260 / 12) * 100)}% of the working time of a team of ${stage.team}.`}</p>
        <div className="row axis" aria-hidden><span className="bar"><span>$0</span><span>{money(top)}</span></span></div>
        {ID.map(i => { const out = strict && i === 'query', v = c[i]
          return <div key={i} className={`row ${out ? 'out' : ''} ${i === best ? 'best' : ''}`}>
            <span className="name">{NAME[i]}</span>
            <span className="bar"><i style={{ width: `${v.people / top * 100}%`, background: `var(--co-${i})` }} /><i style={{ width: `${(v.machines + v.fee) / top * 100}%`, background: tint(i, 42) }} /></span>
            <span className="sum">{money(v.total)}</span>
            <span className="parts">{out ? 'Does not find misspelled names' : <>people {money(v.people)}{v.machines > 0 && ` + machines ${money(v.machines)}`}{v.fee > 0 && ` + fee ${money(v.fee)}`}</>}</span>
          </div> })}
        <p className="co-small">Cost for one month. Solid: people. Faint: machines or fee.</p>
      </div>
    </div>
  </Figure>
}
