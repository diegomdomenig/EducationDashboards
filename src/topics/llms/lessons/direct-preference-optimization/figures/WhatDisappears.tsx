import { useId } from 'react'
import { Figure } from '@/ui'
import './dpo.css'

const W = 340, H = 372, BW = 148, BH = 58
type Part = { x: number; y: number; w: number; h: number; name: string; sub: string; n?: number }
const PAIRS: Part = { x: 1, y: 1, w: BW, h: BH, name: 'Preference pairs', sub: 'a fixed set' }
const POLICY: Part = { x: 1, y: 226, w: BW, h: BH, name: 'Policy', sub: 'being trained', n: 1 }
const REFERENCE: Part = { x: 1, y: 313, w: W - 2, h: BH, name: 'Reference model', sub: 'frozen copy of the starting policy', n: 2 }
const REWARD: Part = { x: W - BW - 1, y: 1, w: BW, h: BH, name: 'Reward model', sub: 'fitted, then frozen', n: 3 }
const VALUE: Part = { x: 62, y: 114, w: 130, h: BH, name: 'Value model', sub: 'learned baseline', n: 4 }
const FRESH: Part = { x: W - BW - 1, y: 226, w: BW, h: BH, name: 'Fresh answers', sub: 'every step' }

const Shape = ({ p: { x, y, w, h, name, sub, n } }: { p: Part }) => <g>
  <rect x={x} y={y} width={w} height={h} rx={12} fill="var(--sunken)" stroke="var(--ink-3)" strokeWidth={1.5} />
  <text x={x + w / 2} y={y + 26} textAnchor="middle" className="dt">{name}</text><text x={x + w / 2} y={y + 44} textAnchor="middle" className="ds">{sub}</text>
  {n && <><circle cx={x + 7} cy={y + 5} r={10} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2} /><text x={x + 7} y={y + 9.5} textAnchor="middle" className="dp-badge">{n}</text></>}
</g>
const Ghost = ({ p: { x, y, w, h, name } }: { p: Part }) => <g>
  <rect x={x} y={y} width={w} height={h} rx={12} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} strokeDasharray="4 6" />
  <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" className="ds">{`No ${name.toLowerCase()}`}</text>
</g>

function Panel({ dpo }: { dpo?: boolean }) {
  const id = useId(), tone = 'var(--ink-2)'
  const go = (d: string) => <path key={d} d={d} fill="none" stroke={dpo ? 'var(--ink-3)' : tone} strokeWidth={dpo ? 1.5 : 2} strokeDasharray={dpo ? '4 6' : undefined} strokeLinejoin="round" markerEnd={dpo ? undefined : `url(#${id})`} />
  return <div>
    <h5>{dpo ? 'DPO' : 'RLHF'}</h5><p>{dpo ? 'Two models in memory, no text generated' : 'Four models in memory, new text every step'}</p>
    <svg viewBox={`0 -8 ${W} ${H + 10}`} role="img" aria-label={dpo ? 'DPO: the preference pairs train the policy directly, measured against a frozen reference model. The reward model, value model, fresh answers and loop are gone.' : 'RLHF: preference pairs fit a reward model once. Then, in a loop, the policy writes fresh answers, the reward model scores them, the value model supplies a baseline, and the policy is updated, measured against a frozen reference model.'}>
      <defs><marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill={tone} /></marker></defs>
      {go(`M${POLICY.x + BW},255H${FRESH.x - 2}`)}{go(`M298,226V61`)}{go('M226,59V143H194')}{go('M126,172V224')}
      {!dpo && <>{go(`M${BW + 1},30H${REWARD.x - 2}`)}
        <text x={290} y={150} textAnchor="end" className="ds">answers</text><text x={218} y={92} textAnchor="end" className="ds">scores</text><text x={136} y={204} className="ds">update</text></>}
      <path d="M75,284V313" stroke={tone} strokeWidth={2} /><text x={86} y={303} className="ds">distance measured</text>
      {dpo && <><path d="M31,59V210" stroke="var(--s1)" strokeWidth={7} /><path d="M19,206h24l-12,18z" fill="var(--s1)" /></>}
      <Shape p={PAIRS} /><Shape p={POLICY} /><Shape p={REFERENCE} />
      {[REWARD, VALUE, FRESH].map(p => dpo ? <Ghost key={p.name} p={p} /> : <Shape key={p.name} p={p} />)}
    </svg>
  </div>
}
export function WhatDisappears() {
  return <Figure title="DPO removes two models and the loop" caption="Numbers count the models held in memory. Dashed lines mark what DPO drops. Compare how the pairs reach the policy: through a reward model and a loop on one side, directly on the other.">
    <div className="dp-two dp-even"><Panel /><Panel dpo /></div>
  </Figure>
}
