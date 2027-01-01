import { useState } from 'react'
import { Figure, Legend, Segmented, Toggle, useWidth } from '@/ui'
import './retry.css'

const PER_SECOND = 50, LAYERS = ['Browser', 'Server', 'Library'], many = [1, 2, 3].map(value => ({ value, label: String(value) }))
type Node = { depth: number; y: number; first: boolean; parent?: Node; order: number }

/** A tree whose leaves are the calls that reach the provider. `first` marks the path that a healthy provider ends. */
function tree(attempts: number[], height: number) {
  const leaves = attempts.reduce((a, b) => a * b, 1), gap = height / leaves, nodes: Node[] = []
  const grow = (depth: number, from: number, span: number, first: boolean, parent?: Node) => {
    const node: Node = { depth, y: (from + span / 2) * gap, first, parent, order: from }; nodes.push(node)
    const n = attempts[depth]; if (n) for (let i = 0; i < n; i++) grow(depth + 1, from + i * span / n, span / n, first && i === 0, node)
  }
  grow(0, 0, leaves, true); return { nodes, leaves }
}

export function OneClick() {
  const [attempts, setAttempts] = useState([3, 3, 3]), [failing, setFailing] = useState(true), [ref, w] = useWidth()
  const H = 400, top = 84, { nodes, leaves } = tree(attempts, H), calls = failing ? leaves : 1, small = w < 560
  const x = (d: number) => (small ? 18 : 48) + d * (small ? (w - 112) / 3.05 : (w - 170) / 3.2), wall = x(3) + (small ? 62 : 92), counts = [1, attempts[0], attempts[0] * attempts[1], leaves]
  return <Figure title="How many calls does one click cause?" illustrative
    controls={<>{LAYERS.map((l, i) => <Segmented key={l} label={`${l} attempts`} options={many} value={attempts[i]} onChange={v => setAttempts(a => a.map((b, k) => k === i ? v : b))} />)}<Toggle label="Provider refuses every call" checked={failing} onChange={setFailing} /></>}
    caption="Switch the refusals off: one call, whatever the settings. Then switch them on again and set two of the layers to one attempt.">
    <Legend items={[{ label: 'first attempt', color: 'var(--rs-first)', shape: 'line' }, { label: 'repeated attempts', color: 'var(--s2)', shape: 'line' }]} />
    <div ref={ref}><svg width={w} height={H + top + 8} role="img" aria-label={`One click with ${attempts.join(', ')} attempts in browser, server and library. The provider receives ${calls} ${calls === 1 ? 'call' : 'calls'}.`} className="rs-tree">
      {['Click', ...LAYERS].map((l, d) => <g key={l} transform={`translate(${x(d)},0)`}><text className="rs-col" y={14} textAnchor="middle">{l}</text><text className="rs-count" y={48} textAnchor="middle">{failing ? counts[d] : 1}</text></g>)}
      <text className="rs-col" x={small ? w : wall + 7} y={14} textAnchor={small ? 'end' : 'middle'}>Provider</text>
      <g transform={`translate(0,${top})`} key={`${attempts}${failing}`}>
        {[...nodes].sort((a, b) => +a.first - +b.first).map(n => { const live = failing || n.first, tone = !live ? 'var(--line)' : n.first ? 'var(--rs-first)' : 'var(--s2)', p = n.parent, delay = { animationDelay: `${n.order / leaves * .9 + n.depth * .06}s` }
          const mid = p && (x(p.depth) + x(n.depth)) / 2
          return <g key={`${n.depth}-${n.order}`} className={live ? 'live' : ''} style={delay}>
            {p && <path d={`M${x(p.depth)} ${p.y}C${mid} ${p.y} ${mid} ${n.y} ${x(n.depth)} ${n.y}`} fill="none" stroke={tone} strokeWidth={n.first ? 2.5 : 1.75} />}
            {n.depth === 3 && <><line x1={x(3)} x2={wall - 5} y1={n.y} y2={n.y} stroke={tone} strokeWidth={n.first ? 2.5 : 1.75} />{live && <path d={`M${wall - 9} ${n.y - 4}l6 4l-6 4`} fill="none" stroke={tone} strokeWidth={2} />}</>}
            <circle cx={x(n.depth)} cy={n.y} r={[8, 7, 5.5, 3.5][n.depth]} fill={live ? tone : 'var(--surface)'} stroke={tone} strokeWidth={1.5} /></g> })}
        <rect x={wall} width={14} height={H} rx={5} fill={failing ? 'var(--bad)' : 'var(--good)'} opacity={.75} />
      </g></svg></div>
    <div className="rs-sum"><p><b>{calls}</b> {calls === 1 ? 'call reaches' : 'calls reach'} the provider for one click</p><p><b>{(calls * PER_SECOND).toLocaleString('en-US')}</b> calls a second when 50 people a second buy</p></div>
  </Figure>
}
