import type { ReactNode } from 'react'
import { Figure } from '@/ui'
import './km.css'

const S = 'The number of positive divisors of 360 is', BLANK = <b>24 ?</b>
/** Bits paid for "24" by Qwen2.5 0.5B and 1.5B, from the measurements in next-token-prediction. */
const ROWS: { key: string; prompt: ReactNode; bits: [number, number] }[] = [
  { key: 'Nothing added', prompt: <>{S} {BLANK}</>, bits: [1.93, 2.12] },
  { key: 'Factorization given', prompt: <><mark>360 = 2^3 × 3^2 × 5.</mark> {S} {BLANK}</>, bits: [3.43, 4.66] },
  { key: 'Exponents plus one given', prompt: <>{S} <mark>(3+1)(2+1)(1+1) =</mark> {BLANK}</>, bits: [2.25, 1.3] },
  { key: 'Product given', prompt: <>{S} <mark>(3+1)(2+1)(1+1) = 4 × 3 × 2 =</mark> {BLANK}</>, bits: [0, 0] },
]
const show = (p: number) => p > .995 ? 'over 99%' : `${Math.round(100 * p)}%`

export function CostOf24() {
  return <Figure title="How likely is 24 when more of the working is on the page?" source={{ label: 'our measurement of Qwen2.5 0.5B and 1.5B', url: 'https://huggingface.co/Qwen/Qwen2.5-1.5B' }}
    caption="Marked text was added to the prompt. Bars give the probability that the model continues with 24, and thin lines repeat the first row. Compare the first row with the second, then see what the third row does to each model.">
    <div className="km-cost">{ROWS.map((r, k) => <div className="km-cost-row" key={r.key}><div><div className="km-label">{r.key}</div><p className="km-prompt">{r.prompt}</p></div>
      <div className="km-bars">{(['0.5B', '1.5B'] as const).map((n, i) => { const p = 2 ** -r.bits[i], first = 2 ** -ROWS[0].bits[i]; return <div key={n}><span>{n}</span><span className="km-track"><i style={{ width: `${100 * p}%`, background: i ? 'var(--s2)' : 'color-mix(in oklab, var(--s2) 45%, var(--surface))' }} />{k > 0 && <u style={{ left: `${100 * first}%` }} />}<em style={{ left: `calc(${100 * Math.max(p, k ? first : 0)}% + 8px)` }}>{show(p)}</em></span></div> })}</div></div>)}</div>
  </Figure>
}
