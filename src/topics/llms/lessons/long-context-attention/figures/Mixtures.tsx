import { useMemo, useState } from 'react'
import { Figure, Segmented, Slider } from '@/ui'
import { scoreMerged } from './compute'
import { Key, LEN, Spiral, type Entry, type Mark } from './Spiral'

const RECENT = 32, LIGHT = 4, HEAVY = 32, PICK = 24
const blocks = (size: number) => Array.from({ length: (LEN - RECENT) / size }, (_, i) => ({ from: RECENT + i * size, to: RECENT + (i + 1) * size - 1 }))
const all: Mark[] = Array.from({ length: LEN }, () => ({ s: 'read' }))
const fading: Mark[] = Array.from({ length: LEN }, (_, i) => ({ s: 'blend', o: .72 * Math.exp(-i / 260) + .03 }))
const recent: Mark[] = Array.from({ length: RECENT }, () => ({ s: 'read' }))
const heavy: Entry[] = blocks(HEAVY).map(b => ({ ...b, read: true }))

export function Mixtures() {
  const [model, setModel] = useState<'k3' | 'v4'>('v4'), [fact, setFact] = useState(650), k3 = model === 'k3'
  const light = useMemo<Entry[]>(() => {
    const top = new Set(scoreMerged(16, fact, RECENT, LIGHT).slice(0, PICK))
    return blocks(LIGHT).map((b, i) => ({ ...b, read: top.has(i) }))
  }, [fact])
  const near = fact < RECENT, found = light.find(e => fact >= e.from && fact <= e.to)?.read
  const Verdict = ({ head, text }: { head: string; text: string }) => <div className="lca-fact" style={{ marginTop: 14 }}><b>{head}</b><span>{text}</span></div>
  return <Figure title="Two kinds of layer, two blind spots" illustrative="Schematic, scorer simulated, sizes shrunk to fit"
    caption={k3 ? 'One text, seen from two layers of one model. Move the ring from the newest tokens outward. The summary loses it gradually, while the full layer still reads it exactly.'
      : 'One text, seen from two layers of one model. At first the light layer misses the ringed token, and the heavy layer sees it blurred. Click to find one that the light layer reads.'}
    controls={<><Segmented label="Model" options={[{ value: 'v4', label: 'DeepSeek-V4' }, { value: 'k3', label: 'Kimi K3' }]} value={model} onChange={setModel} />
      <Slider label="Token to look up" value={fact} onChange={setFact} min={0} max={LEN - 1} format={v => `${v + 1} back`} /></>}>
    <p className="lca-sub">Entry counts are for one layer at a million tokens.</p>
    <div className="lca-two">
      {k3 ? <>
        <div><p className="lca-title">Three layers of every four: summary</p><p className="lca-sub">One matrix of fixed size, however long the text</p>
          <Spiral marks={fading} summary fact={fact} onFact={setFact} label="All tokens blended into one matrix, older ones fainter." />
          <Verdict head={fact < 100 ? 'Blended, still clear' : fact < 450 ? 'Blended, fading' : 'Nearly erased'} text="It shares the matrix with every other token." /></div>
        <div><p className="lca-title">The fourth layer: everything</p><p className="lca-sub">One million entries stored, all of them read</p>
          <Spiral marks={all} fact={fact} onFact={setFact} label="All tokens stored and read." />
          <Verdict head="Read exactly" text="Full cost, in a quarter of the layers." /></div>
      </> : <>
        <div><p className="lca-title">Light layers: merge 4, read the best</p><p className="lca-sub">250,000 entries stored, 1,024 read</p>
          <Spiral marks={recent} entries={light} fact={fact} onFact={setFact} label="Tokens merged in fours, a few entries selected and read." />
          <Verdict head={near ? 'Read exactly' : found ? 'Read, blended with its neighbours' : 'Stored, but missed'} text={near ? 'Recent tokens are kept unmerged.' : found ? 'The scorer selected its entry.' : 'The scorer ranked its entry too low.'} /></div>
        <div><p className="lca-title">Heavy layers: merge 128, read all</p><p className="lca-sub">About 7,800 entries stored, all of them read</p>
          <Spiral marks={recent} entries={heavy} fact={fact} onFact={setFact} label="Tokens merged in long blocks, all read." />
          <Verdict head={near ? 'Read exactly' : 'Read, blended with 127 others'} text={near ? 'Recent tokens are kept unmerged.' : 'Always in view, never in detail.'} /></div>
      </>}
    </div>
    <Key items={k3 ? ['new', 'read', 'summary', 'blend', 'fact'] : ['new', 'read', 'merged', 'mergedStored', 'fact']} />
  </Figure>
}
