import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import './estimating.css'

// The text rounds 29 requests per second to 30, so the processor and database levels use 30 as well.
const RATE = 30, YEAR = (365e3 * 5e3 + 5e9 + 5e5 * 365 * 500) / 1e12, TOP = 1.2
const STOPS = [{ value: .5, label: 'Text pages' }, { value: 5, label: 'Photos' }, { value: 20.5, label: 'Trailer' }]

export function FourTanks() {
  const [mb, setMb] = useState(.5), gbit = 5e4 * mb * 8 / 1000 / 86400 * 5
  const tanks = [{ name: 'Processor', of: '1.5 of 4 cores', v: RATE * .05 / 4 }, { name: 'Database', of: '30 of 200 per second', v: RATE / 200 }, { name: 'Storage', of: '98 GB of 1 TB', v: YEAR }, { name: 'Network', of: `${Math.round(gbit * 1000).toLocaleString('en-US')} of 1,000 Mbit/s`, v: gbit }]
  const first = tanks.reduce((a, b) => b.v > a.v ? b : a)
  return <Figure title="Same visitors, bigger pages, a different part fills first" illustrative
    controls={<><Segmented label="What each visit is sent" options={STOPS} value={mb} onChange={setMb} /><div className="el-wide"><Slider label="Megabytes sent per visit" value={mb} min={.5} max={50} step={.5} format={v => `${v} MB`} onChange={setMb} /></div></>}
    caption="How full each part of one modest setup is at the evening peak, with 50,000 visits a day. Storage is counted after one year, and the solid marks stand at 65%. Raise the megabytes and find where the network overtakes the processor, and where it overflows.">
    <div className="el-tanks" role="img" aria-label={tanks.map(t => `${t.name} ${Math.round(t.v * 100)}% full`).join(', ')}>
      {tanks.map(t => <div key={t.name}>
        <div className="el-tank"><div className="glass" /><div className={`fill ${t === first ? 'first' : ''}`} style={{ height: `calc((100% - 58px) * ${Math.min(t.v, TOP)})` }}>{t.v > 1 && <div className="spill" style={{ height: `${100 * (1 - 1 / t.v)}%` }} />}</div>{(t.name === 'Processor' || t.name === 'Network') && <div className="cap">{t.name === 'Processor' && <span>plan to stay below</span>}</div>}</div>
        <div className="el-tanknote"><div className="el-big">{t.v < .095 ? (t.v * 100).toFixed(1) : Math.round(t.v * 100)}%</div><b>{t.name}</b><div className="el-small">{t.of}</div></div></div>)}
      <div className="el-rim"><span>full</span></div>
    </div>
    <div className="el-line" aria-live="polite">{first.v > 1 ? <>The <b>network</b> link cannot carry this at the peak. Nothing else is even 40% full.</> : first.v > .65 ? <>The <b>network</b> link is fuller at the peak than anyone should plan for.</> : <>If traffic grew, the <b>{first.name.toLowerCase()}</b> would fill first.</>}</div>
  </Figure>
}
