import { useState } from 'react'
import * as d3 from 'd3'
import { Button, Figure, Legend, Plot, Segmented } from '@/ui'
import { NEMO_16BIT, NEMO_4BIT, NEMO_FIRST, NEMO_VAL } from './records'
import './training.css'

type P = [number, number]
type S = { name: string; data: P[]; color: string; dash?: boolean }
const HYP = [['batch', 'A stretch of bad text'], ['round', 'Rounding in low-precision numbers'], ['rate', 'A learning rate that is too high'], ['none', 'The evidence cannot say']] as const
const main = 'var(--s1)', one = 'var(--s3)', two = 'var(--s7)', bits = 'var(--s4)', lr = 'var(--s2)'
type Case = { answer: string; known: string[]; found: string; why: Record<string, string> }
const CASES: Record<'first' | 'second', Case> = {
  first: { answer: 'round',
    known: ['The learning rate had been constant since the warmup, and the data mixture had not changed.', 'Much of the arithmetic used 4-bit numbers.', 'To save network traffic, the output layer’s gradients were now summed in 16-bit numbers instead of 32-bit.', 'All three losses are computed on the same text.'],
    found: 'The team went back to an earlier checkpoint and restored the 32-bit sums. All three losses then kept falling (dashed).',
    why: { batch: 'All three losses read the same text, so a bad stretch should raise them together. One turned up a few hundred billion tokens before the others.', round: 'It fits the order: what rounding wipes out first is the small auxiliary contribution. Undoing it also removed the failure.', rate: 'The rate had been the same for trillions of tokens, and nothing about it singles out an auxiliary loss.', none: 'A fair first position. The order of the losses, and the repair aimed at it, then give a reason to say more.' } },
  second: { answer: 'none',
    known: ['The 32-bit sums are back, and the learning rate is still constant.', 'Much of the arithmetic uses 4-bit numbers.', 'So the team also continued a copy entirely in 16-bit numbers from the checkpoint at 16 trillion tokens.'],
    found: 'The 16-bit copy failed too, so rounding after the checkpoint was not needed for the failure. Going back to about 15 trillion tokens, lowering the rate and moving to the next data mixture kept the run alive. No cause was found.',
    why: { batch: 'Not excluded. The rescued runs did change data, but they changed the learning rate at the same moment.', round: 'Not needed after 16 trillion tokens. Damage done earlier, already stored in the checkpoint, is not excluded.', rate: 'It fits the rescue. But a lower rate damps most kinds of instability, and the data changed at the same moment.', none: 'This is where the team ended too.' } },
}
const FIRST = (r: boolean): S[] => [{ name: 'Second auxiliary loss', data: NEMO_FIRST.two.failing, color: two }, { name: 'First auxiliary loss', data: NEMO_FIRST.one.failing, color: one }, { name: 'Main loss', data: NEMO_FIRST.main.failing, color: main },
  ...(r ? ([['two', two], ['one', one], ['main', main]] as const).map(([k, color]) => ({ name: `restored ${k}`, data: NEMO_FIRST[k].restored, color, dash: true })) : [])]
const SECOND: S[] = [{ name: 'The run, partly in 4-bit numbers', data: NEMO_4BIT, color: main }, { name: 'Copy in 16-bit numbers', data: NEMO_16BIT, color: bits }]
const RESCUE: S[] = [{ name: 'The run, partly in 4-bit numbers', data: NEMO_VAL.failed, color: main }, { name: 'Rate declines over 5T tokens, new data mixture', data: NEMO_VAL.fast, color: lr }, { name: 'Rate declines over 10T tokens, new data mixture', data: NEMO_VAL.slow, color: lr, dash: true }]

export function TwoDivergences() {
  const [which, setWhich] = useState<'first' | 'second'>('first'), [pick, setPick] = useState<Record<string, string>>({}), [shown, setShown] = useState<Record<string, boolean>>({}), [view, setView] = useState<'rescue' | 'test'>('rescue')
  const c = CASES[which], open = !!shown[which], rescue = which === 'second' && open && view === 'rescue', series = which === 'first' ? FIRST(open) : rescue ? RESCUE : SECOND
  const axes = which === 'first' ? { x: [7.3, 8.85] as P, y: [open ? -8 : -3, 12] as P, xTicks: [7.4, 7.8, 8.2, 8.6], yLabel: 'Change in training loss since 7.3T (thousandths)' }
    : rescue ? { x: [15, 20] as P, y: [.86, 1.02] as P, xTicks: [15, 16, 17, 18, 19, 20], yLabel: 'Validation loss' } : { x: [0, 136] as P, y: [1.114, 1.132] as P, xTicks: [0, 40, 80, 120], yLabel: 'Training loss' }
  const solid = series.filter(s => which === 'second' || !s.dash)
  return <Figure title="Two failures of one run: what went wrong?" source={{ label: 'Nemotron 3 Ultra report, Figures 3 and 5 to 7', url: 'https://arxiv.org/abs/2606.15007' }}
    caption="Choose a diagnosis for each case, then show what the team found. In the first, watch which loss turns upward first. Smoothed curves taken from the report’s figures; the 16-bit test is approximate, read from the plot."
    controls={<Segmented label="Failure" value={which} onChange={setWhich} options={[{ value: 'first', label: 'Near 8 trillion tokens' }, { value: 'second', label: 'Near 16 trillion tokens' }]} />}>
    <ul className="tr-known">{c.known.map(k => <li key={k}>{k}</li>)}</ul>
    {which === 'second' && open && <div className="tr-view"><Segmented label="Evidence" value={view} onChange={setView} options={[{ value: 'rescue', label: 'The rescue' }, { value: 'test', label: 'The 16-bit test' }]} /></div>}
    <Legend items={[...solid.map(s => ({ label: s.name, color: s.color, shape: s.dash ? 'dash' as const : 'line' as const })), ...(which === 'first' && open ? [{ label: 'Same loss, 32-bit sums restored', color: 'var(--ink-2)', shape: 'dash' as const }] : [])]} />
    <Plot key={which + open + view} label={`${axes.yLabel}: ${solid.map(s => `${s.name} ends at ${s.data[s.data.length - 1][1]}`).join(', ')}`} x={axes.x} y={axes.y} xTicks={axes.xTicks} yLabel={axes.yLabel} xLabel={which === 'second' && !rescue ? 'Billions of tokens after the checkpoint at 16 trillion' : 'Training tokens (trillions)'} xFormat={v => v.toFixed(which === 'first' ? 1 : 0)} yFormat={v => which === 'first' ? `${v > 0 ? '+' : ''}${v}` : v.toFixed(which === 'second' && !rescue ? 3 : 2)} yTicks={which === 'first' ? (open ? [-8, -4, 0, 4, 8, 12] : [0, 4, 8, 12]) : rescue ? [.88, .92, .96, 1] : [1.115, 1.12, 1.125, 1.13]} height={350} clip>
      {({ x, y, w }) => <>{which === 'first' && <line x2={w} y1={y(0)} y2={y(0)} stroke="var(--line-2)" strokeWidth={1.5} />}
        {rescue && <><line x1={x(16)} x2={x(16)} y2={y(.86)} stroke="var(--line-2)" strokeWidth={1.5} /><text className="mark-label" x={x(16) + 8} y={y(.868)}>{w > 480 ? '16-bit copy branched here' : '16-bit copy branched'}</text></>}
        {series.map(s => <path key={s.name} d={d3.line<P>(p => x(p[0]), p => y(p[1]))(s.data)!} fill="none" stroke={s.color} strokeWidth={s.dash && which === 'first' ? 2 : 3} strokeDasharray={s.dash ? '7 5' : undefined} strokeLinejoin="round" strokeLinecap={s.dash ? 'butt' : 'round'} />)}</>}
    </Plot>
    <p className="tr-ask">What caused it?</p>
    <div className="tr-hyp" role="group" aria-label="Diagnosis">{HYP.map(([id, label]) => <button type="button" key={id} aria-pressed={pick[which] === id} onClick={() => setPick({ ...pick, [which]: id })}>{label}{open && pick[which] === id && <small>Your choice</small>}{open && c.answer === id && <small>What the team concluded</small>}</button>)}</div>
    {open ? <div className="tr-found" aria-live="polite"><p>{c.found}</p><p><b>{HYP.find(h => h[0] === pick[which])![1]}.</b> {c.why[pick[which]]}</p></div> : <Button primary disabled={!pick[which]} onClick={() => setShown({ ...shown, [which]: true })}>Show what the team found</Button>}
  </Figure>
}
