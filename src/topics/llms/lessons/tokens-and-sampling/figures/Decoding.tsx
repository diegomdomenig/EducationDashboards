import { useState, type ReactNode } from 'react'
import { DataTable, Figure, Legend, Plot, Segmented, compact } from '@/ui'
import './ts.css'

type P = { id: string; ppl: number; rep: number; c: string; dx?: number; dy?: number; end?: boolean; text?: ReactNode; hide?: boolean; short?: string }
const MAXI = 'var(--s2)', SAMPLE = 'var(--s1)'
const PTS: P[] = [
  { id: 'Human text', ppl: 12.38, rep: .28, c: 'var(--good)', dy: 27, short: 'Human', text: 'Poor nutrition has led to a rise in the number of stranded humpback whales on the West Australian coast, veterinary researchers have said. …' },
  { id: 'Greedy', ppl: 1.50, rep: 73.66, c: MAXI, dx: 14, dy: 5 },
  { id: 'Beam search', ppl: 1.48, rep: 28.94, c: MAXI, dx: 16, dy: 5, text: <>The number of stranded whales <u>has increased by more than 50 per cent in the past year</u>, with the number of stranded whales on the West Australian coast <u>increasing by more than 50 per cent in the past year</u>. The number of whales stranded on the West Australian coast <u>has increased by more than 50 per cent in the past year</u>, …</> },
  { id: 'Top-k 40, T 0.7', ppl: 3.48, rep: 8.86, c: SAMPLE, dx: 16, dy: 5, short: 'Top-k + T', text: 'The whale’s fate was confirmed late last week when the animal was found by fishermen off the coast of Bundaberg. …' },
  { id: 'Top-k 40', ppl: 6.88, rep: .78, c: SAMPLE, dy: 24 },
  { id: 'T 0.9', ppl: 10.25, rep: .66, c: SAMPLE, dy: -16, text: 'Last week’s intense storms and a series of powerful cyclones have been officially blamed for the deaths of at least nine large fin whales near Whitsundays - the largest loss of any species globally. …' },
  { id: 'Top-p 0.95', ppl: 13.13, rep: .36, c: SAMPLE, dx: 12, dy: -9, short: 'Top-p', text: 'There has been an unprecedented number of calves caught in the nets of whaling stations that operate in WA. Pilot whales continue to migrate to feeding grounds to feed their calves. …' },
  { id: 'Plain sampling', ppl: 22.73, rep: .22, c: SAMPLE, dy: -17, end: true, short: 'Plain', text: 'The Australian Food Safety Authority has warned Australia’s beaches may be revitalised this year because healthy seabirds and seals have been on the move. …' },
  { id: 'Top-k 640', ppl: 13.82, rep: .28, c: SAMPLE, hide: true }, { id: 'Stochastic beam', ppl: 19.20, rep: .32, c: SAMPLE, hide: true },
]
export function Decoding() {
  const [on, setOn] = useState('Beam search'), sel = PTS.find(p => p.id === on)!
  return <Figure title="Human text is neither the most probable nor a plain sample" source={{ label: 'Holtzman et al., Table 1 and Figure 3', url: 'https://arxiv.org/abs/1904.09751' }}
    controls={<Segmented label="Read the continuation from" options={['Human text', 'Beam search', 'Top-k 40, T 0.7', 'T 0.9', 'Top-p 0.95', 'Plain sampling'].map(id => { const p = PTS.find(p => p.id === id)!; return { value: id, label: p.short ?? id } })} value={on} onChange={setOn} />}
    caption="Compare how each method continues the same sentence. Beam search stays safe and loops. Plain sampling wanders from whales to beaches and seals. Perplexity here measures how surprised GPT-2 Large is, not how good the text is.">
    <Legend items={[{ label: 'People', color: 'var(--good)' }, { label: 'Seeks the most probable text', color: MAXI }, { label: 'Draws at random', color: SAMPLE }]} />
    <Plot x={[0, 25]} y={[.1, 100]} yLog height={330} xLabel="Perplexity (surprise to the model)" yLabel="Passages stuck in a loop" yTicks={[.1, 1, 10, 100]} yFormat={v => `${compact(v)}%`} label="Perplexity against repetition for eight ways of producing text"
      overlay={({ x, y }) => <>{PTS.filter(p => !p.hide).map(p => <button type="button" key={p.id} className={`ts-pt ${p.text ? '' : 'no'} ${p.short === 'Human' ? 'human' : ''}`} disabled={!p.text} tabIndex={-1} aria-hidden aria-pressed={p.id === on} style={{ left: x(p.ppl), top: y(p.rep), ['--c' as string]: p.c }} onClick={() => setOn(p.id)}><i /></button>)}</>}>
      {({ x, y, w }) => <g><line x1={x(12.38)} x2={x(12.38)} y1={0} y2={y(1.1)} stroke="var(--good)" strokeWidth={1.5} strokeDasharray="5 4" /><text className="mark-label" x={x(12.38) + 8} y={16}>human level</text>
        {PTS.filter(p => !p.hide).map(p => <text key={p.id} className="mark-label" x={x(p.ppl) + (p.dx ?? 0)} y={y(p.rep) + (p.dy ?? 0)} textAnchor={p.dx ? 'start' : p.end ? 'end' : 'middle'}>{w < 400 && p.short || p.id}</text>)}</g>}
    </Plot>
    <div className="ts-sample" aria-live="polite">{PTS.filter(p => p.text).map(p => <div key={p.id} style={{ visibility: p === sel ? 'visible' : 'hidden' }} aria-hidden={p !== sel}><h5>{p.id}<small>perplexity {p.ppl}, {p.rep}% stuck</small></h5><p><span className="given">An unprecedented number of mostly young whales have become stranded on the West Australian coast since 2008.</span> {p.text}</p></div>)}</div>
    <DataTable head={['Method', 'Perplexity', 'Repetition %']} rows={PTS.map(p => [p.id, p.ppl, p.rep])} />
  </Figure>
}
