import { useState } from 'react'
import { Figure, Segmented, Slider, Toggle } from '@/ui'
import { ASKED, BIG, FAMILIES, HUGE, judge, NAMES, NEAR, OVER, PRESETS, result, spread, type Asked, type Facts, type Preset, type Verdict } from './rules'
import './choosing-database.css'

const TITLES = ['Rule across rows', 'Asked most', 'Rows written', 'Kept', 'May be late']
const END: Record<Verdict['v'], string> = { ok: 'Stays', caution: 'Stays, with a caution', copy: 'As a copy only', out: 'Out' }
const two = (n: number) => { const d = 10 ** Math.floor(Math.log10(n)); return n < 100 ? Math.round(n) : Math.round(n / d * 10) / 10 * d }
const rate = (n: number) => `${Math.round(n).toLocaleString('en-GB')}/s`
const bytes = (tb: number) => tb >= 1000 ? `${+(tb / 1000).toPrecision(2)} PB` : tb >= 1 ? `${+tb.toPrecision(2)} TB` : `${+(tb * 1000).toPrecision(2)} GB`

/** Where one leader meets its rough limits, marked under a slider. */
function Ticks({ at }: { at: [number, string][] }) {
  return <div className="sb-ticks" aria-hidden>{at.map(([p, t], i) => <i key={t} className={i ? 'r' : 'l'} style={{ left: `calc(9px + ${p} * (100% - 18px))` }}><span>{t}</span></i>)}</div>
}

function Mark({ v }: { v: Verdict['v'] }) {
  return <svg className={`sb-m m-${v}`} viewBox="0 0 22 22" aria-hidden>{v === 'ok' ? <circle cx="11" cy="11" r="4" /> : v === 'out' ? <><circle cx="11" cy="11" r="10" /><path d="M7 7l8 8M15 7l-8 8" /></> : v === 'caution' ? <><path className="tri" d="M11 1.8L20.8 19.4H1.2z" /><path d="M11 8v5M11 15.6v1" /></> : <><rect x="1.5" y="4" width="13" height="13" rx="3" /><rect x="7.5" y="7.5" width="13" height="13" rx="3" /></>}</svg>
}

export function StillStanding() {
  const [f, setF] = useState<Facts>(PRESETS[1].facts), [preset, setPreset] = useState<Preset | ''>('activity')
  const set = (p: Partial<Facts>) => { setF({ ...f, ...p }); setPreset('') }
  const rows = FAMILIES.map(k => { const vs = judge(k, f); return { k, vs, end: result(vs) } }), clear = rows.filter(r => r.end === 'ok'), main = rows.filter(r => r.end === 'ok' || r.end === 'caution')
  const name = (k: typeof FAMILIES[number]) => k === 'relational' && spread(f) ? 'Relational, spread over machines' : NAMES[k].replace('-', '‑')
  const says = !main.length ? 'Nothing is left standing. Split the data, or question one of the facts.' : clear.length === 1 ? `${name(clear[0].k)} is left without a mark against it.` : clear.length ? 'The facts do not decide between the unmarked ones. Take the one your team can run or rent.' : 'Every survivor carries a caution. Look into those before choosing.'
  return <Figure title="What each fact rules out" illustrative="Rules of thumb, not measurements"
    controls={<Segmented<Preset | ''> label="Start from" value={preset} onChange={p => { if (p) { setPreset(p); setF(PRESETS.find(q => q.value === p)!.facts) } }} options={PRESETS} />}
    caption="Each line meets the facts from left to right and ends at the first that rules it out. Choose the small club, then raise the writes or the size until the relational line changes.">
    <div className="sb">
      <div className="sb-head"><span className="sb-go">Your facts</span>
        <div><h5>{TITLES[0]}</h5><Toggle label={f.rule ? 'Yes' : 'None'} checked={f.rule} onChange={rule => set({ rule })} /></div>
        <div><h5>{TITLES[1]}</h5><select aria-label={TITLES[1]} value={f.asked} onChange={e => set({ asked: e.target.value as Asked })}>{ASKED.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}</select></div>
        <div><Slider label={TITLES[2]} min={0} max={6} step={.05} value={+Math.log10(f.writes).toFixed(2)} onChange={v => set({ writes: two(10 ** v) })} format={() => rate(f.writes)} /><Ticks at={[[Math.log10(NEAR) / 6, '20k'], [Math.log10(OVER) / 6, '105k']]} /></div>
        <div><Slider label={TITLES[3]} min={-3} max={3} step={.05} value={+Math.log10(f.tb).toFixed(2)} onChange={v => set({ tb: 10 ** v })} format={() => bytes(f.tb)} /><Ticks at={[[(Math.log10(BIG) + 3) / 6, '10'], [(Math.log10(HUGE) + 3) / 6, '100 TB']]} /></div>
        <div><h5>{TITLES[4]}</h5><Toggle label={f.late ? 'Yes' : 'No'} checked={f.late} onChange={late => set({ late })} /></div>
      </div>
      <ul className="sb-rows">{rows.map(({ k, vs, end }) => <li key={k} className={`r-${end} k-${k}`}>
        <b className="sb-n">{name(k)}</b>
        <div className="sb-track" aria-hidden>{vs.map((x, i) => <i key={i} className={x.v === 'out' ? 'last' : ''}><Mark v={x.v} /></i>)}</div>
        {vs.map((x, i) => <div key={i} className={`sb-g v-${x.v} ${i === vs.length - 1 && x.v === 'out' ? 'last' : ''}`} style={{ gridColumn: i + 2 }}><Mark v={x.v} />{x.why && <span><em>{TITLES[i]}: </em>{x.why}</span>}</div>)}
        <strong className="sb-e">{end !== 'out' && END[end]}</strong>
      </li>)}</ul>
      <p className="sb-says" aria-live="polite">{says}</p>
    </div>
  </Figure>
}
