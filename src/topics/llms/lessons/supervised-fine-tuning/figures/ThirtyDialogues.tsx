import { useState } from 'react'
import { Button, Figure, Slider } from '@/ui'
import './sft.css'

// LIMA, section 6: 45.2% of 42 turns excellent and 15 failures; 76.1% of 46 turns excellent and 1 failure. The counts follow from the shares.
const RUNS = [
  { n: '1,000', what: 'single-turn examples', excellent: 19, pass: 8, fail: 15, share: '45.2%' },
  { n: '1,030', what: 'the same, plus 30 dialogues', excellent: 35, pass: 10, fail: 1, share: '76.1%' },
]
export function ThirtyDialogues() {
  const [guess, setGuess] = useState(20), [open, setOpen] = useState(false), marked = Math.round(42 * guess / 100)
  return <Figure title="Multi-turn chat, before and after thirty dialogues" source={{ label: 'Zhou et al. (2023), section 6', url: 'https://arxiv.org/abs/2305.11206' }}
    controls={<><fieldset className="sf-lock" disabled={open}><Slider label="Your guess: excellent turns in the first set" value={guess} onChange={setGuess} min={0} max={100} format={v => `${v}%`} /></fieldset><Button primary={!open} onClick={() => setOpen(!open)}>{open ? 'Hide the result' : 'Show the result'}</Button></>}
    caption={`Each square is one model turn in ten test chats. ${open ? 'Compare your outline with the green squares, then compare the failures on the two sides. The counts are small, so read the shares as rough.' : 'Your guess is outlined on the first set. Set it, then show the grades.'}`}>
    <div className={`sf-turns ${open ? 'open' : ''}`}>{RUNS.map((r, k) => { const total = r.excellent + r.pass + r.fail; return <div key={r.n}>
      <p className="h"><b>{r.n}</b> {r.what}</p>
      <div className="sq" role="img" aria-label={open ? `${r.excellent} excellent, ${r.pass} pass, ${r.fail} fail of ${total} turns` : `${total} turns, grades hidden`}>{Array.from({ length: total }, (_, i) => <i key={i} className={`${!open ? '' : i < r.excellent ? 'e' : i < r.excellent + r.pass ? 'p' : 'f'} ${!k && i < marked ? 'mine' : ''}`} style={{ transitionDelay: open ? `${i * 14 + k * 500}ms` : undefined }} />)}</div>
      <p className="t"><strong>{open ? r.share : '?'}</strong> excellent <span>{open ? `${r.pass} pass, ${r.fail} fail, of ${total} turns` : `of ${total} turns`}</span></p>
    </div> })}</div>
    <div className="sf-keys"><span><i className="e" />Excellent</span><span><i className="p" />Pass</span><span><i className="f" />Fail</span><span><i className="mine" />Your guess, {guess}%</span></div>
  </Figure>
}
