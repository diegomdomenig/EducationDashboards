import { useState } from 'react'
import { Arrow, BarChart, Box, Diagram, Figure, Heatmap, LineChart, Segmented, Slider, Stepper, Toggle, Tokens } from '@/ui'

const logits = [['mat', 4.1], ['floor', 3.2], ['sofa', 2.6], ['roof', 1.1]] as const
export function Demo() {
  const [t, setT] = useState(1), [m, setM] = useState('a'), [on, setOn] = useState(true)
  const e = logits.map(l => Math.exp(l[1] / t)), z = e.reduce((a, b) => a + b)
  return <>
    <Figure title="Temperature reshapes the same logits" illustrative caption="Logits are fixed. Only the divisor $T$ changes." controls={<><Slider label="Temperature" value={t} onChange={setT} min={.1} max={3} step={.1} format={v => v.toFixed(1)} /><Segmented label="Mode" value={m} onChange={setM} options={[{ value: 'a', label: 'Greedy' }, { value: 'b', label: 'Sampled' }]} /><Toggle label="Show ties" checked={on} onChange={setOn} /></>}>
      <Tokens items={['The', ' cat', ' sat', ' on', ' the'].map((text, i) => ({ text, heat: i / 5, note: `${i}` }))} /><br />
      <BarChart label="Probabilities" max={1} format={v => `${(100 * v).toFixed(1)}%`} rows={logits.map((l, i) => ({ label: l[0], value: e[i] / z }))} />
    </Figure>
    <Figure title="Loss falls as a power law" illustrative>
      <LineChart label="Loss by tokens" xName="Tokens" xLog x={[1e6, 1e12]} y={[0, 10]} xLabel="Training tokens" yLabel="Loss (nats)" refs={[{ y: 1.5, label: 'Floor 1.5' }]} series={[0.1, 0.07].map((k, j) => ({ name: j ? 'Small' : 'Large', data: Array.from({ length: 40 }, (_, i) => { const x = 10 ** (6 + i * 6 / 39); return [x, 1.5 + 22 * x ** -k] as [number, number] }) }))} />
    </Figure>
    <Figure title="Data passes through two stages"><Stepper steps={[{ title: 'Read', text: 'Read the input.' }, { title: 'Write', text: 'Write the output, which takes longer to describe than the first step because more happens in it.' }]}>{i =>
      <Diagram height={140} label="Two boxes"><Box x={120} y={40} w={200} h={64} text="Reader" sub="attention" tone="var(--s1)" active={i === 0} /><Arrow points={[[320, 72], [540, 72]]} label="residual" /><Box x={540} y={40} w={200} h={64} text="Writer" tone="var(--s2)" active={i === 1} /></Diagram>}</Stepper></Figure>
    <Figure title="Each token attends to earlier tokens" illustrative narrow><Heatmap label="Attention" rowTitle="Query" colTitle="Key" rows={['The', 'cat', 'sat']} cols={['The', 'cat', 'sat']} values={[[1, null, null], [.4, .6, null], [.1, .7, .2]]} /></Figure>
  </>
}
