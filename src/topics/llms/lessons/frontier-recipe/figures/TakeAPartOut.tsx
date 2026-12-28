import { useState, type ReactNode } from 'react'
import { Button, Figure, LessonLink, Plot, Segmented, useWidth } from '@/ui'
import './fr.css'

type Id = 'att' | 'moe' | 'fp4' | 'fix' | 'mtp' | 'mhc' | 'muon' | 'keep' | 'effort'
type Block = { id: Id | 'ctx'; name: string; kind: 'cost' | 'run' | 'gain'; wide: number[]; tight: number[]; on?: Id | 'ctx' }
// boxes are [left %, width %, height px above ground, height px, row]
const BLOCKS: Block[] = [
  { id: 'att', name: 'Compressed attention', kind: 'cost', wide: [0, 34, 0, 126, 0], tight: [0, 47, 0, 84, 1] },
  { id: 'ctx', name: 'A million tokens of context', kind: 'gain', wide: [0.4, 33.2, 141, 62, 0], tight: [0, 46, 95, 54, 1], on: 'att' },
  { id: 'keep', name: 'Reasoning kept across turns', kind: 'gain', wide: [0.4, 16.2, 207, 92, 0], tight: [0, 22.2, 153, 86, 1], on: 'ctx' },
  { id: 'effort', name: 'Long effort modes', kind: 'gain', wide: [17.4, 16.2, 207, 92, 0], tight: [23.8, 22.2, 153, 86, 1], on: 'ctx' },
  { id: 'moe', name: 'Few active experts', kind: 'cost', wide: [38.5, 25, 0, 126, 0], tight: [53, 44, 0, 84, 1] },
  { id: 'fp4', name: '4-bit expert weights', kind: 'cost', wide: [38.5, 11.7, 141, 98, 0], tight: [53, 20.4, 96, 80, 1], on: 'moe' },
  { id: 'fix', name: 'Fixes for loss spikes', kind: 'run', wide: [51.8, 11.7, 141, 98, 0], tight: [76.6, 20.4, 96, 80, 1], on: 'moe' },
  { id: 'mtp', name: 'Extra prediction head', kind: 'cost', wide: [66.6, 12.2, 0, 100, 0], tight: [0, 29, 0, 66, 0] },
  { id: 'mhc', name: 'Limited residual mixing', kind: 'run', wide: [80.6, 9, 0, 100, 0], tight: [34, 29, 0, 66, 0] },
  { id: 'muon', name: 'Muon', kind: 'run', wide: [91.6, 7, 0, 100, 0], tight: [68, 29, 0, 66, 0] },
]
const PARTS: Record<Id, { why: string; gone: string; price: string; from: string; lesson: string }> = {
  att: { why: 'every new token reads the whole past, and the whole past has to be stored.', gone: 'costs return to about those of V3.2, and nothing that needs a long context is affordable. (V3.2 stands in here for a V4 without compression. It is a smaller model, so the true line would lie a little higher.)', price: 'tokens that were merged can no longer be read one by one.', from: 'stated in the report', lesson: 'long-context-attention' },
  moe: { why: 'a model this large would cost 33 times as much arithmetic if every token used all of it.', gone: 'every token pays for all 1.6 trillion parameters.', price: 'all the weights still have to sit in memory, and routing brings its own instabilities.', from: 'our inference; the design is inherited from V3', lesson: 'mixture-of-experts' },
  fp4: { why: 'the experts fill most of the memory, though each token uses few of them.', gone: 'the weights take almost twice the memory.', price: 'some precision. The report gives no full comparison with an unrounded version.', from: 'stated in the report', lesson: 'inference-cost' },
  fix: { why: 'the loss kept spiking, along with extreme values in the expert layers.', gone: 'the team goes back to a checkpoint, and the spikes return.', price: 'about 20% more time per step while the routing remedy is switched on.', from: 'stated, though why it works is called open', lesson: 'sparse-model-costs' },
  mtp: { why: 'writing one token at a time leaves the chip waiting for memory. The head can draft the token after next.', gone: 'every token has to be written the slow way.', price: 'a little more to train, and wasted work when a draft is wrong.', from: 'our inference; kept because it was “validated” in V3', lesson: 'inference-cost' },
  mhc: { why: 'several parallel streams help the model, but free mixing between them amplifies signals from layer to layer.', gone: 'signals can be amplified on their way through the model, by up to about 3,000 times in a test with 27 billion parameters.', price: 'more memory and communication in training.', from: 'stated; tested in a separate paper on smaller models', lesson: 'sparse-model-costs' },
  muon: { why: 'the usual optimizer spends most of each update on a few strong directions.', gone: 'the model would be trained with AdamW, as V3 was.', price: 'each update needs whole matrices in one place.', from: 'stated; the evidence is in other papers', lesson: 'training-run' },
  keep: { why: 'V3.2 dropped its reasoning at each new user message and had to rebuild it.', gone: 'an agent starts thinking from scratch after each message.', price: 'the context fills up faster.', from: 'stated in the report', lesson: 'agents' },
  effort: { why: 'an easy question does not deserve the longest answer.', gone: 'every question gets the same amount of thought.', price: 'a separate specialist has to be trained for each mode.', from: 'stated in the report', lesson: 'rl-in-practice' },
}
const under = (id: string, out: string | null): boolean => { const b = BLOCKS.find(b => b.id === id)!; return !!b.on && (b.on === out || under(b.on, out)) }
const tone = (kind: Block['kind']) => ({ ['--b' as string]: kind === 'run' ? 'var(--s2)' : 'var(--s1)' })

export function TakeAPartOut() {
  const [sel, setSel] = useState<Id>('att'), [out, setOut] = useState(false), [ref, w] = useWidth()
  const tight = w < 600, gone = out ? sel : null, p = PARTS[sel], me = BLOCKS.find(b => b.id === sel)!
  const base = tight ? [0, 112] : [0], drop = tight ? 95 : 141
  const pick = (id: Id) => { setOut(id === sel ? !out : false); setSel(id) }
  return <Figure title="What each part of V4 holds up" source={{ label: 'DeepSeek-V4 report, 2026', url: 'https://arxiv.org/abs/2606.19348' }}
    caption="Choose a block, guess what depends on it, then take it out. What rests on what is our reading of the report. Where the report gives no number, the figure borrows one from another study and names it.">
    <div className="fr-legend"><span><i style={tone('cost')} />There to lower cost</span><span><i style={tone('run')} />There to keep training stable</span><span><i className="open" style={tone('cost')} />What cheap context makes possible</span></div>
    <div ref={ref} className="fr-scene" style={{ height: tight ? 358 : 322 }}>
      {base.map((b, i) => <div key={i} className="fr-ground" style={{ bottom: b }} />)}
      <span className="fr-alone" style={tight ? { left: 0, bottom: 86 } : { left: '66.6%', bottom: 122 }}>Nothing rests on these</span>
      {BLOCKS.map((b, i) => {
        const [x, bw, y, h, row] = tight ? b.tight : b.wide, fell = under(b.id, gone)
        const style = { ...tone(b.kind), left: `${x}%`, width: `${bw}%`, height: h, bottom: base[row] + 5 + y, zIndex: b.on ? 2 : 1, transform: fell ? `translateY(${drop}px) rotate(${[0, 1.2, -5, 4, 0, -4, 5][i] ?? 0}deg)` : undefined }
        const cls = `fr-block ${b.kind === 'gain' ? 'sky' : ''} ${fell ? 'fell' : ''} ${gone === b.id ? 'gone' : ''}`
        return b.id === 'ctx' ? <div key={b.id} className={cls} style={style}>{b.name}</div>
          : <button type="button" key={b.id} aria-pressed={sel === b.id} className={cls} style={style} onClick={() => pick(b.id as Id)}>{b.name}</button>
      })}
    </div>
    <div className="fr-act"><b>{me.name}</b><Button primary={!out} onClick={() => setOut(!out)}>{out ? 'Put it back' : 'Take it out'}</Button></div>
    <div className="fr-below">
      <div className="fr-qty"><Quantity id={sel} out={out} /></div>
      <div className="fr-say" aria-live="polite">
        {out ? <><p><b>The problem:</b> {p.why}</p><p><b>Without it,</b> {p.gone}</p><p><b>The price:</b> {p.price}</p><p className="fr-note">Reason: {p.from}. <LessonLink id={p.lesson} /></p></>
          : <p>What problem does it answer, and what will change without it?</p>}
      </div>
    </div>
  </Figure>
}

type Bar = [label: string, value: string, share: number]
/** One quantity with the part in place, and a second bar once it is taken out. */
function Pair({ title, now, then, out, color, children }: { title: string; now: Bar; then: Bar; out: boolean; color: string; children: ReactNode }) {
  return <><h5>{title}</h5><div className="fr-modes">{[now, then].map(([l, v, f], i) => <div key={l} style={{ visibility: i && !out ? 'hidden' : undefined }}><span><b>{l}</b>{v}</span><i style={{ width: `${i && !out ? 0 : 100 * f}%`, background: i ? 'var(--bad)' : color }} /></div>)}</div><p className="fr-note">{children}</p></>
}
const SMOOTH = 'M0,22C50,72 110,92 200,102S380,114 470,118'
const SPIKY = 'M0,22C50,72 90,86 130,93L139,22L150,82C170,92 196,99 216,102L226,14L239,88C262,99 290,105 312,108L322,8L337,92C360,104 380,109 398,112L408,18L421,97C440,108 455,114 470,116'

function Quantity({ id, out }: { id: Id; out: boolean }): ReactNode {
  const [kind, setKind] = useState<'ops' | 'cache'>('ops')
  if (id === 'att') {
    const ops = kind === 'ops', old = ops ? [.15, 1.165] : [0, 48.7], now = ops ? [.12, .315] : [0, 5.1], top = ops ? 1.25 : 54
    return <><Segmented label="Cost against tokens already in the context" value={kind} onChange={setKind} options={[{ value: 'ops', label: 'Arithmetic per token' }, { value: 'cache', label: 'Cache to store' }]} />
      <Plot x={[0, 1024]} y={[0, top]} height={172} margin={{ right: 12, left: 40, top: 28 }} xTicks={[0, 256, 512, 768, 1024]} xFormat={v => v === 1024 ? '1M' : v ? `${v}K` : '0'} yTicks={ops ? [0, .4, .8, 1.2] : [0, 25, 50]} yLabel={ops ? 'Trillion operations' : 'Gigabytes'} label={`At a million tokens V3.2 needs ${old[1]} and V4-Pro ${now[1]}`}>
        {({ x, y }) => { const line = (v: number[]) => `M${x(0)},${y(v[0])}L${x(1024)},${y(v[1])}`, wedge = (v: number[]) => `${line(v)}L${x(1024)},${y(0)}L${x(0)},${y(0)}Z`
          return <>{out && <><path d={wedge(old)} fill="var(--bad)" opacity={.16} /><path d={line(old)} stroke="var(--bad)" strokeWidth={2.5} /><text className="mark-label" x={x(690)} y={y(old[0] + (old[1] - old[0]) * .67) - 14} textAnchor="end">V3.2</text></>}
            <path d={wedge(now)} fill="var(--s1)" opacity={out ? .3 : .45} /><path d={line(now)} stroke="var(--s1)" strokeWidth={2.5} /><text className="mark-label" x={x(1010)} y={y(now[1]) - 10} textAnchor="end">V4-Pro</text></> }}
      </Plot><p className="fr-note">Approximate, read from the report’s Figure 1.</p></>
  }
  if (id === 'moe') return <><p className="fr-big">{out ? '1,600 billion' : '49 billion'}<small>parameters used per token</small></p>
    <svg viewBox="0 0 480 120" width="100%" role="img" aria-label={out ? 'All 1,600 squares lit' : '49 of 1,600 squares lit'}><defs><pattern id="fr-dim" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="4.8" height="4.8" rx="1" fill="var(--neutral)" /></pattern><pattern id="fr-lit" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="4.8" height="4.8" rx="1" fill="var(--s1)" /></pattern></defs>
      <rect width="480" height="120" fill="url(#fr-dim)" /><rect width="12" height="120" fill="url(#fr-lit)" /><rect x="12" width="6" height="54" fill="url(#fr-lit)" /><rect width="480" height="120" fill="url(#fr-lit)" style={{ transition: 'clip-path .8s', clipPath: out ? 'inset(0 0 0 0)' : 'inset(0 100% 0 0)' }} /></svg>
    <p className="fr-note">One square is a billion parameters.</p></>
  if (id === 'fp4') { const gb = out ? 1600 : 865; return <><p className="fr-big">{out ? '1,600 GB' : '865 GB'}<small>to hold the weights</small></p>
    <div className="fr-chips" role="img" aria-label={`${gb} gigabytes fill ${(gb / 80).toFixed(1)} chips of 80 gigabytes`}>{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ ['--f' as string]: Math.max(0, Math.min(1, gb / 80 - i)) }} />)}</div><p className="fr-note">One box is the memory of an H100, 80 GB. The 865 GB is the size of the published files. Without 4-bit weights we count one byte per parameter.</p></> }
  if (id === 'effort') return <><h5>Context allowed when each mode was tested</h5><div className="fr-modes">{[['Non-think', 8], ['High', 128], ['Max', 384]].map(([n, k]) => <div key={n} style={{ opacity: out ? .35 : 1 }}><span><b>{n}</b>{k}K tokens</span><i style={{ width: `${100 * +k / 384}%`, background: 'var(--s1)' }} /></div>)}</div>{out && <p className="fr-note">One length would have to serve them all.</p>}</>
  if (id === 'mhc') return <Pair title="Largest gain of a signal passing through all layers" out={out} color="var(--s2)" now={['Limited mixing', 'about 1.6 times', .0015]} then={['Free mixing', 'about 3,000 times', 1]}>Measured in a 27-billion-parameter model, in the <a href="https://arxiv.org/abs/2512.24880" target="_blank" rel="noreferrer">paper that V4 cites</a>. V4’s report gives no number.</Pair>
  if (id === 'muon') return <Pair title="Computation needed to reach the same loss" out={out} color="var(--s2)" now={['Muon', '52%', .52]} then={['AdamW', '100%', 1]}>Fitted by <a href="https://arxiv.org/abs/2502.16982" target="_blank" rel="noreferrer">Moonshot in 2025</a> on much smaller models. V4’s report gives no number.</Pair>
  if (id === 'mtp') return <Pair title="Tokens written per second" out={out} color="var(--s1)" now={['With drafts', '1.8 times', 1]} then={['One at a time', '1', 1 / 1.8]}>Reported for <a href="https://arxiv.org/abs/2412.19437" target="_blank" rel="noreferrer">DeepSeek-V3</a>, where 85 to 90% of the drafts were accepted. V4’s report gives no number.</Pair>
  if (id === 'fix') return <><h5>Loss during training</h5><svg viewBox="0 0 474 130" width="100%" role="img" aria-label={out ? 'A falling loss curve with repeated spikes' : 'A falling loss curve without spikes'}><path d="M0,128H474" stroke="var(--line-2)" /><path d={out ? SPIKY : SMOOTH} fill="none" stroke={out ? 'var(--bad)' : 'var(--s2)'} strokeWidth={3} strokeLinejoin="round" /></svg><p className="fr-note">A sketch. The report describes the spikes and shows no curve.</p></>
  return <><h5>What the model can still read at the third message</h5><div className="fr-turns" role="img" aria-label={out ? 'The messages, without the earlier reasoning' : 'The messages and all the reasoning between them'}>{[1, 2, 3].map(k => <div key={k}><i className="m">Message {k}</i><i className={`r ${out && k < 3 ? 'off' : ''}`}>{out && k < 3 ? 'Dropped' : 'Reasoning'}</i></div>)}</div><p className="fr-note">A sketch of one agent session. The report gives no number for the gain.</p></>
}
