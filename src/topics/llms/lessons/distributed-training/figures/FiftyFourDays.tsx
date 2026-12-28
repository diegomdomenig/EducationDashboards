import { useMemo, useState } from 'react'
import { Figure, Legend, rng, Slider, useWidth } from '@/ui'
import { COMPUTE, SAVING } from './model'
import './dt.css'

const DAYS = 54, FAILURES = 419, END = DAYS * 1440, SAVE = 1
const KEPT = `color-mix(in oklab, ${COMPUTE} 42%, var(--surface))`
const EVERY = [5, 10, 20, 30, 60, 120, 240, 480]
const name = (m: number) => m < 60 ? `${m} minutes` : m === 60 ? '1 hour' : `${m / 60} hours`
/** 419 failures at uniformly random minutes, which is what a constant failure rate gives. */
const TIMES = (() => { const r = rng(54); return Array.from({ length: FAILURES }, () => r() * END).sort((a, b) => a - b) })()

/** Run the 54 days with a save after every `every` minutes of work. */
function replay(every: number) {
  let from = 0, redone = 0, saving = 0; const lost: [number, number][] = []
  for (const t of TIMES) { const k = Math.floor((t - from) / (every + SAVE)), last = from + k * (every + SAVE); saving += k * SAVE; redone += t - last; lost.push([last, t]); from = t }
  return { lost, redone: redone / END, saving: saving / END }
}

export function FiftyFourDays() {
  const [i, setI] = useState(5), [ref, W] = useWidth(), every = EVERY[i]
  const all = useMemo(() => EVERY.map(replay), []), { lost, redone, saving } = all[i], top = Math.max(...all.map(a => a.redone + a.saving))
  const H = 300, left = 46, pitch = (W - left) / DAYS, w = pitch - (W > 600 ? 3 : 1.5), y = (m: number) => m / 1440 * H, pct = (v: number) => `${(100 * v).toFixed(1)}%`
  /** split an interval at midnight */
  const parts = ([a, b]: [number, number]) => { const out: [number, number, number][] = []; for (let d = Math.floor(a / 1440); d <= Math.floor(b / 1440) && d < DAYS; d++) out.push([d, Math.max(a, d * 1440) - d * 1440, Math.min(b, (d + 1) * 1440) - d * 1440]); return out }
  return <Figure title="419 interruptions in 54 days" illustrative="Real count, simulated times"
    caption="Each column is one day of Llama 3 405B's run. Red is work since the last save, destroyed by the interruption. Shorten the interval until saving costs more than it rescues. A save is assumed to take one minute; restart time is left out."
    source={{ label: 'The Llama 3 Herd of Models, section 3.3.4', url: 'https://arxiv.org/abs/2407.21783' }}
    controls={<Slider label="Save every" value={i} onChange={setI} min={0} max={EVERY.length - 1} format={v => name(EVERY[v])} />}>
    <Legend items={[{ label: 'Work kept', color: KEPT }, { label: 'Interruption', color: 'var(--ink)', shape: 'line' }, { label: 'Work lost and redone', color: 'var(--bad)' }, { label: 'Saving', color: SAVING }]} />
    <div className="dt-days" ref={ref}>
      <svg width={W} height={H + 34} role="img" aria-label={`54 days with 419 interruptions. Saving every ${name(every)}, ${pct(redone)} of the time is lost to redone work and ${pct(saving)} to saving.`}>
        {['Midnight', 'Noon'].map((t, k) => <text key={t} className="tick" x={0} y={k * H / 2 + 10}>{k ? '12:00' : '0:00'}</text>)}<text className="tick" x={0} y={H}>24:00</text>
        <g transform={`translate(${left},0)`}>
          {Array.from({ length: DAYS }, (_, d) => <rect key={d} x={d * pitch} width={w} height={H} rx={2} fill={KEPT} />)}
          {lost.flatMap((l, k) => parts(l).map(([d, a, b]) => <rect key={`${k}-${d}`} x={d * pitch} width={w} y={y(a)} height={Math.max(.5, y(b - a))} fill="var(--bad)" />))}
          {TIMES.map((t, k) => { const d = Math.floor(t / 1440); return <rect key={k} x={d * pitch - .5} width={w + 1} y={y(t - d * 1440) - 1} height={2} fill="var(--ink)" /> })}
          {(W > 600 ? [1, 10, 20, 30, 40, 50] : [1, 20, 40, 54]).map(d => <text key={d} className="tick" x={d === DAYS ? DAYS * pitch : (d - 1) * pitch + w / 2} y={H + 22} textAnchor={d === 1 ? 'start' : d === DAYS ? 'end' : 'middle'}>{d === 1 ? 'Day 1' : d}</text>)}
        </g>
      </svg>
      <div className="dt-cost"><h5>Share of the 54 days lost, for each interval</h5>
        <div role="img" aria-label={all.map((a, k) => `${name(EVERY[k])}: ${pct(a.redone + a.saving)}`).join(', ')}>
          {all.map((a, k) => <div key={k} className={k === i ? 'on' : ''}><b>{(100 * (a.redone + a.saving)).toFixed(0)}%</b>
            <i style={{ height: 96 * a.saving / top, background: SAVING }} /><i style={{ height: 96 * a.redone / top, background: 'var(--bad)' }} />
            <span>{EVERY[k] < 60 ? `${EVERY[k]} ${W > 600 ? 'min' : 'm'}` : `${EVERY[k] / 60} h`}</span></div>)}
        </div>
        <p aria-live="polite">Every {name(every)}: {pct(redone)} redone and {pct(saving)} saving, <b>{pct(redone + saving)} together</b>.</p>
      </div>
    </div>
  </Figure>
}
