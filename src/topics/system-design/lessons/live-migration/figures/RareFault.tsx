import { useMemo, useState } from 'react'
import { Figure, rng, Segmented, Slider, useWidth } from '@/ui'
import './migration.css'

type After = 'repair' | 'nightly' | 'cause'
const DAYS = 30, PER_DAY = 2, READS = 5, FIX = 3, SEED = 95, STOPS = [.001, .002, .005, .01, .02, .05, .1, .2, .5, 1]
const pct = (s: number) => `${+(s * 100).toFixed(1)}%`

export function RareFault() {
  const [k, setK] = useState(3), [after, setAfter] = useState<After>('repair'), [ref, w] = useWidth(), share = STOPS[k], p = 1 - (1 - share) ** READS
  const luck = useMemo(() => { const r = rng(SEED); return Array.from({ length: DAYS * PER_DAY }, () => r()) }, [])
  const spotted = luck.map(u => u < p), first = spotted.indexOf(true), firstDay = first < 0 ? null : Math.floor(first / PER_DAY) + 1
  const stop = after === 'cause' && firstDay !== null ? Math.min(DAYS, firstDay + FIX) : DAYS
  const made = stop * PER_DAY, all = after === 'nightly' || (after === 'cause' && firstDay !== null && firstDay + FIX <= DAYS), found = all ? made : spotted.slice(0, made).filter(Boolean).length
  const small = w < 560, L = 0, cw = (w - L) / (DAYS + 3), r = Math.min(10.5, cw * .4), gap = small ? 20 : 30, base = 22 + gap, H = base + gap + 34, more = all && after === 'cause' ? 0 : 2
  return <Figure title="Sixty wrong orders, and how many of them you find" illustrative="Illustrative, computed"
    controls={<><div className={`lm-dim ${after === 'nightly' ? 'on' : ''}`}><Slider label="Share of reads compared" value={k} min={0} max={STOPS.length - 1} onChange={setK} format={i => pct(STOPS[i])} /></div><Segmented label="What Balcony does" value={after} onChange={setAfter} options={[{ value: 'repair', label: 'repair what is found' }, { value: 'nightly', label: 'check every row nightly' }, { value: 'cause', label: 'find the cause' }]} /></>}
    caption="Each circle is a wrong order, on the day it was made. Raise the share and see how many fill. Then compare the last two choices, and look at tomorrow.">
    <div className="lm lm-rare" ref={ref}><svg width={w} height={H} role="img" aria-label={`${found} of ${made} wrong orders found in 30 days`}>
      {firstDay !== null && after !== 'nightly' && <g className="first"><line x1={(firstDay - .5) * cw} x2={(firstDay - .5) * cw} y1={17} y2={base + gap - 6} /><text x={Math.max(50, Math.min(w - 110, (firstDay - .5) * cw))} y={11} textAnchor="middle">first one found</text></g>}
      {luck.map((_, i) => { const day = Math.floor(i / PER_DAY), x = L + (day + .5) * cw, y = 22 + gap / 2 + (i % PER_DAY) * gap, none = day >= stop, f = !none && (all || spotted[i])
        return none ? <circle key={i} cx={x} cy={y} r={1.8} className="none" /> : <circle key={i} cx={x} cy={y} r={r} className={f ? 'found' : 'hidden'} /> })}
      {[0, 1].map(i => <circle key={i} cx={(DAYS + 2) * cw} cy={22 + gap / 2 + i * gap} r={more ? r : 1.8} className={more ? 'hidden' : 'none'} />)}
      <line x1={(DAYS + .8) * cw} x2={(DAYS + .8) * cw} y1={18} y2={H - 2} className="next" />
      {[1, 10, 20].map(d => <text key={d} x={(d - .5) * cw} y={H - 6} textAnchor={d === 1 ? 'start' : 'middle'} dx={d === 1 ? -cw / 2 + 1 : 0}>{d === 1 ? 'day 1' : d}</text>)}<text x={w} y={12} textAnchor="end" className="tom">tomorrow</text>
    </svg>
      <ul className="lm-key"><li><i className="hidden" />wrong, nobody knows</li><li><i className="found" />found and repaired</li></ul>
      <dl className="lm-sum" aria-live="polite" style={{ ['--n' as string]: 4 }}><div className={after === 'nightly' ? 'dim' : ''}><dt>Chance to notice any one by comparing</dt><dd>{pct(p)}</dd></div><div><dt>Found</dt><dd>{found} of {made}</dd></div><div className={made - found ? 'bad' : ''}><dt>Still wrong on day 30</dt><dd>{made - found}</dd></div><div className={more ? 'bad' : 'good'}><dt>New ones tomorrow</dt><dd>{more}</dd></div></dl>
      <p className="lm-note">{after === 'cause' ? firstDay === null ? 'Nothing has been noticed, so nobody is looking for a cause.' : `The first find starts a search. The translation is corrected ${FIX} days later, and then every row is checked once.` : after === 'nightly' ? 'The nightly check finds everything, whatever share of reads is compared.' : `One possible month. On average ${(60 * p).toFixed(p < .1 ? 1 : 0)} of the 60 would be found at this share.`}</p></div>
  </Figure>
}
