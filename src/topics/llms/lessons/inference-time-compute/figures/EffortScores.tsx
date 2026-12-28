import { useState } from 'react'
import { DataTable, Figure, Legend, Segmented } from '@/ui'
import './itc.css'

const ROWS = [
  { name: 'GPQA Diamond', about: 'graduate science, multiple choice', pro: [72.9, 89.1, 90.1], flash: [71.2, 87.4, 88.1] },
  { name: 'LiveCodeBench', about: 'programming problems', pro: [56.8, 89.8, 93.5], flash: [55.2, 88.4, 91.6] },
  { name: 'IMOAnswerBench', about: 'olympiad maths, short answers', pro: [35.3, 88, 89.8], flash: [41.9, 85.1, 88.4] },
  { name: 'HLE', about: 'expert-written questions', pro: [7.7, 34.5, 37.7], flash: [8.1, 29.4, 34.8] },
  { name: 'Apex', about: 'very hard competition maths', pro: [.4, 27.4, 38.3], flash: [1, 19.1, 33] },
]
const COLORS = ['var(--neutral)', 'var(--s1)', 'var(--seq-hi)'], f = (v: number) => v.toFixed(1)
const Track = ({ v, small, line }: { v: number[]; small?: boolean; line?: number }) => <div className={`itc-track ${small ? 'small' : ''}`}>{[v[0], v[1] - v[0], v[2] - v[1]].map((s, i) => <i key={i} style={{ width: `${s}%`, background: COLORS[i] }} />)}{line !== undefined && <u style={{ left: `${line}%` }} />}</div>
const Nums = ({ v, bold }: { v: number[]; bold: number }) => <div className="itc-nums"><span>{v.map((s, i) => <span key={i}>{i ? ' → ' : ''}{i === bold ? <b>{f(s)}</b> : f(s)}</span>)}</span></div>
const Bar = ({ v }: { v: number[] }) => <div><Track v={v} /><Nums v={v} bold={2} /></div>
/** Two models; a line marks Pro at high effort on both bars. */
const Pair = ({ pro, flash }: { pro: number[]; flash: number[] }) => <div className="itc-pair"><span>Pro</span><div><Track v={pro} small line={pro[1]} /><Nums v={pro} bold={1} /></div><span>Flash</span><div><Track v={flash} small line={pro[1]} /><Nums v={flash} bold={2} /></div></div>

export function EffortScores() {
  const [both, setBoth] = useState<'pro' | 'both'>('pro')
  return <Figure title="What each step of effort adds to the score" source={{ label: 'DeepSeek-V4, Table 7', url: 'https://arxiv.org/abs/2606.19348' }}
    caption="Percent correct. High effort adds a lot almost everywhere. Maximum effort adds a single point on GPQA and eleven on Apex. Add the smaller V4-Flash and see where its bar passes the line for Pro at high effort."
    controls={<Segmented label="Models" options={[{ value: 'pro', label: 'V4-Pro' }, { value: 'both', label: 'V4-Pro and V4-Flash' }]} value={both} onChange={setBoth} />}>
    <Legend items={[...['No thinking', 'Added by high effort', 'Added by maximum effort'].map((label, i) => ({ label, color: COLORS[i] })), ...(both === 'both' ? [{ label: 'Pro at high effort', color: 'var(--ink)', shape: 'line' as const }] : [])]} />
    <div className="itc-eff">{ROWS.map(r => <div key={r.name}><p>{r.name}<small>{r.about}</small></p>{both === 'pro' ? <Bar v={r.pro} /> : <Pair pro={r.pro} flash={r.flash} />}</div>)}</div>
    <DataTable head={['Benchmark', 'Pro, none', 'Pro, high', 'Pro, max', 'Flash, none', 'Flash, high', 'Flash, max']} rows={ROWS.map(r => [r.name, ...r.pro.map(f), ...r.flash.map(f)])} />
  </Figure>
}
