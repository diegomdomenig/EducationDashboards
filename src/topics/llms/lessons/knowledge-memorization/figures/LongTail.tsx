import { useState } from 'react'
import * as d3 from 'd3'
import { DataTable, Figure, Plot, Segmented } from '@/ui'
import './km.css'

/** Kandpal et al. 2022, Figure 1, read from the vector drawing. Six bins of a factor of ten, starting at 1 to 10 documents. */
const MODELS = [
  { name: '560M', acc: [1.7, 1.8, 2.0, 4.9, 10.6, 14.8] }, { name: '1.1B', acc: [2.4, 2.1, 3.5, 9.5, 17.0, 21.4] }, { name: '1.7B', acc: [3.3, 3.3, 6.0, 15.2, 22.5, 26.7] },
  { name: '3B', acc: [4.7, 4.8, 9.8, 21.7, 28.2, 32.2] }, { name: '7.1B', acc: [9.4, 8.9, 18.7, 32.3, 37.2, 42.2] }, { name: '176B', acc: [24.5, 30.0, 50.3, 55.4, 57.3, 61.7] },
]
const X = d3.range(6).map(i => 10 ** (i + .5)), BINS = ['1 to 10', '10 to 100', '100 to 1K', '1K to 10K', '10K to 100K', '100K to 1M']

export function LongTail() {
  const [m, setM] = useState(4), s = MODELS[m], end = s.acc[5]
  // The largest bigger model that does worse on its rarest facts than this one does on its most common.
  const rival = d3.range(5, m, -1).find(i => MODELS[i].acc[0] < end), low = rival === undefined ? s.acc.slice(0, 2) : MODELS[rival].acc.filter(a => a < end)
  const [a, b] = d3.extent(low).map(v => Math.round(v!)), limit = (10 ** low.length).toLocaleString('en-US')
  return <Figure title="Trivia accuracy follows the number of documents that mention both question and answer" source={{ label: 'Kandpal et al. 2022, Figure 1', url: 'https://arxiv.org/abs/2211.08411' }}
    controls={<Segmented label="BLOOM model, by parameters" value={m} onChange={setM} options={MODELS.map((x, i) => ({ value: i, label: x.name }))} />}
    caption={`${rival === undefined ? 'The large numbers compare the largest model on common facts and on rare ones. No model here is large enough to close the gap.' : 'The large numbers compare the chosen model on common facts with a larger model on rare ones. The dashed line carries the first across the chart, and the open circles are the second.'} Approximate, read from the plot.`}>
    <div className="km-read km-pair"><div><b>{end.toFixed(0)}%</b><span><i className="dot" />{s.name}, 100,000 or more documents</span></div><div><b>{a === b ? a : `${a} to ${b}`}%</b><span><i className="ring" />{rival === undefined ? 'the same model' : MODELS[rival].name}, fewer than {limit} documents</span></div></div>
    <Plot x={[1, 1e6]} y={[0, 70]} xLog height={400} margin={{ right: 56 }} yFormat={v => `${v}%`} xTicks={7} xLabel="Training documents that mention question and answer" yLabel="Questions answered correctly" label={`Accuracy by document count for six BLOOM models, ${s.name} highlighted`}>
      {({ x, y, h }) => { const line = d3.line<number>((_, i) => x(X[i]), v => y(v)), area = d3.area<number>((_, i) => x(X[i]), h, v => y(v)); return <>
        <path d={area(s.acc)!} fill="var(--s1)" opacity={.13} />
        {rival !== undefined && <line x1={0} x2={x(X[5])} y1={y(end)} y2={y(end)} stroke="var(--s1)" strokeWidth={1.5} strokeDasharray="5 5" />}
        {MODELS.map((q, i) => i !== m && <g key={q.name} onClick={() => setM(i)} style={{ cursor: 'pointer' }}><path d={line(q.acc)!} fill="none" stroke="transparent" strokeWidth={14} /><path d={line(q.acc)!} fill="none" stroke="var(--ink-3)" opacity={.55} strokeWidth={2} strokeLinejoin="round" /></g>)}
        <path d={line(s.acc)!} fill="none" stroke="var(--s1)" strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />
        {s.acc.map((v, i) => <circle key={i} cx={x(X[i])} cy={y(v)} r={6} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />)}
        {low.map((v, i) => <circle key={i} cx={x(X[i])} cy={y(v)} r={6} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2.5} />)}
        {MODELS.map((q, i) => <text key={q.name} className={`km-end ${i === m || i === rival ? 'on' : ''}`} x={x(X[5]) + 14} y={y(q.acc[5]) + 4.5}>{q.name}</text>)}
      </> }}
    </Plot>
    <DataTable head={['Documents', ...MODELS.map(q => q.name)]} rows={BINS.map((b, i) => [b, ...MODELS.map(q => `${q.acc[i].toFixed(1)}%`)])} />
  </Figure>
}
