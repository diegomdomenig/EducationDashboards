import { useMemo, useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import { PICKS, score } from './compute'
import { Bill, Key, LEN, Spiral, type Mark } from './Spiral'

const WINDOW = 64
const OPTIONS = [{ value: 'all', label: 'Everything' }, { value: 'shared', label: 'Shared heads' }, { value: 'window', label: 'Window' }, { value: 'select', label: 'Learned selection' }] as const
type Design = (typeof OPTIONS)[number]['value']
const FOUND: Record<number, string> = { 2: 'about 1 token in 10', 4: 'about 4 tokens in 10', 8: 'about 6 tokens in 10', 16: 'about 9 tokens in 10', 32: 'nearly every token', 64: 'nearly every token' } // 200 targets each
const ord = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

export function WhatIsLost() {
  const [design, setDesign] = useState<Design>('select'), [fact, setFact] = useState(550), [wi, setWi] = useState(2), width = 2 ** wi
  const ranked = useMemo(() => score(width, fact), [width, fact]), rank = ranked.indexOf(fact) + 1
  const marks = useMemo<Mark[]>(() => {
    const top = new Set(ranked.slice(0, PICKS))
    return Array.from({ length: LEN }, (_, i) => design === 'all' ? { s: 'read' } : design === 'shared' ? { s: 'read', r: 2.4 } : design === 'window' ? { s: i < WINDOW ? 'read' : 'gone' } : { s: top.has(i) ? 'read' : 'stored' })
  }, [design, ranked])
  const bills = {
    all: [['100%', 1, 'Every token'], ['100%', 1, 'Every token']], shared: [['12.5%', .125, 'Every token, an eighth of the bytes'], ['12.5%', .125, 'Every token, an eighth of the bytes']],
    window: [['0.4%', .004, 'The last 4,096 tokens'], ['0.4%', .004, 'The last 4,096 tokens']], select: [['122%', 1.22, 'Every token, plus a short key for the scorer'], ['22%', .224, 'Every short key (22%) and 2,048 full entries (0.2%)']],
  }[design] as [string, number, string?][]
  const verdict: [string, string] = design === 'all' ? ['Read exactly', 'As every other token is.'] : design === 'shared' ? ['Read, with less variety', 'The 64 heads find it through 8 sets of keys, not 64.']
    : design === 'window' ? fact < WINDOW ? ['Read exactly', 'It is inside the window.'] : ['Gone', 'It left the window and this layer cannot recover it.']
    : rank <= PICKS ? ['Read exactly', `The scorer ranks it ${ord(rank)} of 1,024. The top ${PICKS} are read.`] : ['Stored, but missed', `The scorer ranks it ${ord(rank)} of 1,024. Only the top ${PICKS} are read.`]
  return <Figure title="Which past tokens a new token can still reach" illustrative="Schematic, scorer simulated"
    caption="The query is looking for the ringed token. Click the spiral to move it. Under learned selection, lengthen the scorer's keys until it finds the token. Then switch to the window and see how recent a token has to be."
    controls={<><Segmented label="Design" options={OPTIONS} value={design} onChange={setDesign} />
      {design === 'select' && <Slider label="Length of the scorer's keys" value={wi} onChange={setWi} min={1} max={6} format={v => `${2 ** v} numbers`} />}
      <Slider label="Token to look up" value={fact} onChange={setFact} min={0} max={LEN - 1} format={v => `${v + 1} back`} /></>}>
    <div className="lca-lost">
      <Spiral marks={marks} fact={fact} onFact={setFact} label={`1,024 past tokens under the design ${design}. ${verdict.join('. ')}`} />
        <Key items={design === 'window' ? ['new', 'read', 'gone', 'fact'] : design === 'select' ? ['new', 'read', 'stored', 'fact'] : ['new', 'read', 'fact']} />
      <div className="lca-read">
        <span style={{ fontSize: 14, color: 'var(--ink-2)' }}>Bytes at a million tokens, against the same layer unchanged (grey track):</span>
        <Bill name="Stored" value={bills[0][0]} share={bills[0][1]} note={bills[0][2]} />
        <Bill name="Fetched per new token" value={bills[1][0]} share={bills[1][1]} note={bills[1][2]} />
      </div>
      <div className="lca-fact" aria-live="polite"><b>{verdict[0]}</b><span>{verdict[1]}{design === 'select' && ` With keys this long it finds ${FOUND[width]}.`}</span></div>
    </div>
  </Figure>
}
