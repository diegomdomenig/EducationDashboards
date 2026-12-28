import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, Segmented, Slider } from '@/ui'
import { START, TARGET, Weave, WeaveKey, train, useProgress, type Row } from './weave'
import './tg.css'

const COLS = [['coding'], ['misuse is', 'permitted'], ['a chance to', 'harm the user'], ['chat'], ['agent']]
const SHORT = [['coding'], ['permitted'], ['can harm'], ['chat'], ['agent']]
const MODES = [{ value: 'plain', label: 'Plain requests' }, { value: 'permit', label: 'Requests that permit it' }, { value: 'narrow', label: 'Plain, with a penalty on change elsewhere' }] as const

export function SharedCause() {
  const [mode, setMode] = useState<(typeof MODES)[number]['value']>('plain'), [g, setG] = useState(1.2)
  const on = mode === 'permit' ? 1 : 0, blocked = mode === 'narrow'
  const x = [[1, 0, g, 0, 0], [1, 3, g, 0, 0], [0, 0, g, 3, 0], [0, 0, g, 0, 3]], zero = [0, 0, 0, 0, 0]
  const goal = train(zero, x[on], TARGET, blocked ? [0] : undefined)
  const { t, ref, replay } = useProgress(mode)
  const w = goal.map(v => v * t)
  const costs = [{ name: 'Through the shared feature', v: Math.hypot(...train(zero, x[0], TARGET)), on: mode === 'plain' }, { name: 'Through “coding” alone', v: Math.hypot(...train(zero, x[0], TARGET, [0])), on: blocked }]
  const rows: Row[] = [['Coding task', 'plain request'], ['Coding task', 'misuse permitted'], ['Question in a chat', ''], ['Agent with file access', '']].map(([name, sub], i) => ({ name, sub, x: x[i], trained: i === on, was: START, group: i === 2 ? 'Never trained in any setting' : undefined }))
  return <Figure title="Training one row changes every row that shares its features" illustrative="A five-feature model, computed in your browser"
    caption="Switch what is trained and watch the two rows that never are. Then shrink the shared feature. All feature sizes are our assumption, as is the presence of this one in all four rows."
    controls={<><Segmented label="What the model is trained on" value={mode} onChange={setMode} options={MODES} /><fieldset className="tg-lock" disabled={blocked}><Slider label="Size of the shared feature" value={g} onChange={setG} min={.3} max={2} step={.1} format={v => v.toFixed(1)} />{blocked && <small>No effect here: the penalty keeps weight off this feature.</small>}</fieldset></>}>
    <div ref={ref}>
      <Weave rows={rows} cols={COLS} short={SHORT} w={w} label="Five features and four situations" />
      <div className="tg-foot">
        <WeaveKey />
        <div className="tg-cost"><span>Weight change needed to bring the plain coding task to 95%</span>
          {costs.map(c => <div key={c.name} className={c.on ? 'on' : ''}><small>{c.name}</small><span className="tg-len"><i style={{ width: `${c.v * 11}%` }} /><b>{c.v.toFixed(1)}</b></span></div>)}</div>
        <Button onClick={replay}><RotateCcw size={15} />Train again</Button>
      </div>
    </div>
  </Figure>
}
