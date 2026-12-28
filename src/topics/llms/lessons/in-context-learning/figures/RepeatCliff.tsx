import { useState } from 'react'
import { DataTable, Figure, Plot } from '@/ui'
import './icl.css'

/** GPT-2 small (124M), mean loss in nats by position over 100 random sequences: 50 random tokens, then the same 50 again. */
const LOSS = [14.4, 14.9, 14.7, 14.4, 14.5, 14.4, 14.1, 13.7, 13.6, 13.7, 13.5, 13.3, 13.6, 13.0, 13.1, 13.2, 12.7, 13.0, 13.1, 13.2, 12.8, 13.0, 12.7, 13.2, 12.6, 12.7, 12.7, 12.6, 12.8, 12.7, 12.5, 12.7, 12.8, 12.7, 12.4, 12.6, 12.5, 12.6, 12.5, 12.9, 12.2, 12.5, 12.3, 12.4, 12.2, 12.4, 12.8, 12.7, 12.1, 12.2,
  11.7, 3.2, 1.4, 0.8, 0.5, 0.5, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.0, 0.0, 0.1, 0.1, 0.1, 0.0, 0.0, 0.1, 0.1, 0.2, 0.1, 0.0, 0.1, 0.1, 0.1, 0.1, 0.1, 0.0, 0.3, 0.0, 0.2, 0.0, 0.1, 0.1, 0.1, 0.3, 0.1, 0.1, 0.2]

export function RepeatCliff() {
  const [at, setAt] = useState<number | null>(null), i = at ?? 50
  return <Figure title="The second time through, GPT-2 already knows" illustrative="Measured on GPT-2 small, 100 sequences"
    caption="Each bar is the average loss at one position. The first token of the repeat is still a surprise, because nothing announces it. Within about five tokens the loss is close to zero.">
    <p className="icl-read"><b>Position {i + 1}</b><span>{i < 50 ? 'First copy' : `Repeats position ${i - 49}`}</span><span>{LOSS[i].toFixed(1)} nats</span></p>
    <Plot label="Average loss of GPT-2 small by position. About 13 nats over the first 50 random tokens, 11.7 on the first repeated token, 3.2 on the second, then close to zero." x={[0, 100]} y={[0, 15]} height={400} xTicks={[.5, 24.5, 50.5, 74.5, 99.5]} xFormat={v => String(v + .5)} yTicks={[0, 5, 10, 15]} xLabel="Position in the sequence" yLabel="Loss (nats)" onHover={p => setAt(p && Math.min(99, Math.floor(p.x)))}>
      {({ x, y, w, h }) => { const bw = Math.max(1.5, x(1) - 1.5), u = Math.log(50257), narrow = w < 480
        return <>
          {LOSS.map((v, i) => { const y0 = Math.min(h - 1.5, y(v)); return <rect key={i} x={x(i) + .75} width={bw} y={y0} height={h - y0} rx={Math.min(2, bw / 2)} fill={i < 50 ? 'var(--neutral)' : 'var(--accent)'} opacity={at === null || at === i ? 1 : .6} /> })}
          <line className="ref" x2={w} y1={y(u)} y2={y(u)} />
          <text className="mark-label" x={w} y={y(u) - 8} textAnchor="end">{narrow ? 'Uniform guess, 10.8' : 'Uniform guess over the vocabulary, 10.8'}</text>
          <text className="mark-label" x={x(50) - 6} y={-9} textAnchor="end">First copy</text>
          <text className="mark-label" x={w} y={-9} textAnchor="end">{narrow ? 'Same 50 again' : 'The same 50 tokens again'}</text>
          <line x1={x(50)} x2={x(50)} y1={-18} y2={h} stroke="var(--line-2)" />
          <text x={x(77)} y={y(6.9)} textAnchor="middle" style={{ font: `650 ${narrow ? 27 : 44}px var(--sans)`, fill: 'var(--ink)' }}>0.23</text>
          <text className="tick" x={x(77)} y={y(6.9) + 21} textAnchor="middle">{narrow ? 'average from pos. 52' : 'average from position 52 on'}</text>
        </> }}
    </Plot>
    <DataTable head={['Position', 'Loss, first copy', 'Loss, repeat']} rows={LOSS.slice(0, 50).map((v, i) => [i + 1, v.toFixed(1), LOSS[i + 50].toFixed(1)])} />
  </Figure>
}
