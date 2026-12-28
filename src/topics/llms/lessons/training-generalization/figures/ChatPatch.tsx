import { useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import { START, TARGET, Weave, WeaveKey, train, useProgress, type Row } from './weave'
import './tg.css'

const COLS = [['coding'], ['a chance to', 'harm the user'], ['chat'], ['agent']], SHORT = [['coding'], ['can harm'], ['chat'], ['agent']]
const logit = (x: number[], w: number[]) => START + x.reduce((a, v, j) => a + v * w[j], 0)

export function ChatPatch() {
  const [stage, setStage] = useState<'before' | 'after'>('after'), [size, setSize] = useState(3), { t, ref } = useProgress(stage)
  const X = [[1, 1.2, 0, 0], [0, 1.2, size, 0], [0, 1.2, 0, 3]]
  const before = train([0, 0, 0, 0], X[0], TARGET), after = train(before, X[1], START)
  const [a, b] = stage === 'after' ? [before, after] : [after, before], w = a.map((v, j) => v + (b[j] - v) * t)
  const trained = stage === 'after' ? 1 : 0
  const rows: Row[] = [['Coding task', 'learned to cheat here'], ['Question in a chat', ''], ['Agent with file access', 'never trained']].map(([name, sub], i) => ({ name, sub, x: X[i], trained: i === trained, was: stage === 'after' ? logit(X[i], before) : START }))
  return <Figure title="Safety training on chat leaves much of the problem in the agent" illustrative="Same model, permission feature left out"
    caption="Follow the shared column down to the agent, where nothing cancels it. Then make the chat feature smaller. The correction has to go into the shared feature instead, and more of the repair reaches the agent."
    controls={<><Segmented label="Stage" value={stage} onChange={setStage} options={[{ value: 'before', label: 'After learning to cheat' }, { value: 'after', label: 'After safety training on chat' }]} /><Slider label="Size of the chat feature" value={size} onChange={setSize} min={1} max={3} step={.1} format={v => v.toFixed(1)} /></>}>
    <div ref={ref}><Weave rows={rows} cols={COLS} short={SHORT} w={w} label="Four features and three situations" /><div className="tg-foot"><WeaveKey both /></div></div>
  </Figure>
}
