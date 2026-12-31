import { StrictMode, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/literata'
import '@fontsource-variable/jetbrains-mono'
import '../../../../styles.css'
import '../../../../ui/ui.css'
import { Button, Figure, Segmented, Slider } from '@/ui'
import { Actions, Facts, Lanes, latest, PlayBar, usePlay, type Run } from './index'
import { buyReadKill, purchase, twoLeaders, type Buy, type Mode, type PurchaseFault, type Trouble } from './demo-scenes'

const BLUE = 'var(--s1)', AMBER = 'var(--s4)'

function Purchase() {
  const [fault, setFault] = useState<PurchaseFault>('m6'), s = useMemo(() => purchase(fault), [fault]), play = usePlay(s.run)
  const pick = (id: string) => setFault(id === fault ? null : id as PurchaseFault), tone = (b: string) => b === 'sold' ? BLUE : b === 'does not know' ? AMBER : undefined
  return <Figure title="One purchase, and what each side believes" illustrative caption="Select a message to cut it, or crash the server after the database saved. Compare cutting “Buy seat 14C” with cutting the confirmation: the buyer sees the same screen, and the seat is not the same.">
    <Lanes run={s.run} play={play} selected={fault} onSelect={p => pick(p.id)} />
    <PlayBar play={play} idle="Nothing has been sent yet." />
    <Actions title={fault ? fault === 'crash' ? 'The server crashes after the save' : 'One message is cut' : undefined} options={[{ value: 'undo', label: 'Undo the fault' }]} onChange={() => setFault(null)} empty="Select an underlined message to cut it." />
    <Facts items={[{ label: 'What is true', value: s.truth, tone: tone(s.truth), strong: true }, { label: 'Browser believes', value: s.browser, tone: tone(s.browser) }, { label: 'Server believes', value: s.server, tone: tone(s.server) }, { label: 'The buyer’s screen', value: s.screen }]} />
  </Figure>
}

function Replication() {
  const [p, set] = useState<Buy>({ n2: 80, n3: 900, mode: 'now', kill: null, promote: null, read: { at: 300, lane: 'N3' } }), s = useMemo(() => buyReadKill(p), [p]), play = usePlay(s.run)
  const up = (q: Partial<Buy>) => set({ ...p, ...q }), log = (v: number) => Math.round(10 ** v)
  return <Figure title="Buy, read, kill" illustrative caption="Kill N1 while N3 is still behind, and promote one of the followers. Drag the read to another moment or machine: it takes the colour it lands on."
    controls={<><Segmented label="Ana is told “bought”" value={p.mode} onChange={(mode: Mode) => up({ mode })} options={[{ value: 'now', label: 'Right away' }, { value: 'any', label: 'After any one' }, { value: 'both', label: 'After both' }]} />
      <Slider label="N2 is behind by" min={1} max={3.7} step={.01} value={Math.log10(p.n2)} onChange={v => up({ n2: log(v) })} format={v => `${log(v)} ms`} /><Slider label="N3 is behind by" min={1} max={3.7} step={.01} value={Math.log10(p.n3)} onChange={v => up({ n3: log(v) })} format={v => `${log(v)} ms`} />
      <Segmented label="N1 dies" value={p.kill ?? 'never'} onChange={(v: number | string) => up(v === 'never' ? { kill: null, promote: null } : { kill: +v, promote: p.promote ?? 'N2' })} options={[{ value: 'never', label: 'Never' }, { value: 10, label: 'At 10 ms' }, { value: 100, label: 'At 100 ms' }]} />
      <Segmented label="Promote" value={p.promote ?? ''} onChange={v => p.kill !== null && up({ promote: v as 'N2' | 'N3' })} options={[{ value: 'N2', label: 'N2' }, { value: 'N3', label: 'N3' }]} /></>}>
    <Lanes run={s.run} play={play} onPinMove={(_, to) => up({ read: to })} snap={t => Math.max(0, Math.round(t / 10) * 10)} />
    <PlayBar play={play} idle="All three logs end at 511, and 14C is free everywhere." />
    <div style={{ marginTop: 12 }}><Button disabled={play.atEnd || play.time < 0 || p.kill !== null} onClick={() => up({ kill: play.time, promote: 'N2' })}>Kill N1 now</Button></div>
    <Facts items={[{ label: 'N1 can say “bought”', value: s.confirmed === null ? 'never' : s.confirmed ? `after ${s.confirmed} ms` : 'at once' }, { label: 'Logs with entry 512', value: s.has.join(', '), tone: BLUE }, { label: 'After the promotion', value: s.verdict || 'N1 still leads', tone: s.verdict.endsWith('lost') ? 'var(--bad)' : s.verdict.endsWith('kept') ? 'var(--good)' : undefined, strong: true }]} />
  </Figure>
}

function Consensus() {
  const [trouble, setTrouble] = useState<Trouble>('cut'), [seed, setSeed] = useState(1), [mended, setMended] = useState(true), s = useMemo(() => twoLeaders(trouble, seed, mended), [trouble, seed, mended]), play = usePlay(s.run), f = latest(s.facts, play.now)!
  const can = f.leaders.filter(l => l.can)
  return <Figure title="Try to make two leaders" illustrative="Simulated in your browser" caption="Cut the network and step through. Two machines can believe that they lead. Only the one that reaches three of five can confirm a sale."
    controls={<><Segmented label="What goes wrong" value={trouble} onChange={setTrouble} options={[{ value: 'none', label: 'Nothing' }, { value: 'cut', label: 'Cut 2 from 3' }, { value: 'pause', label: 'Pause N1' }, { value: 'crash2', label: 'Crash two' }, { value: 'crash3', label: 'Crash three' }]} />
      {(trouble === 'cut' || trouble === 'pause') && <Segmented label="Later" value={mended ? 1 : 0} onChange={v => setMended(!!v)} options={[{ value: 1, label: trouble === 'cut' ? 'Mended' : 'Resumed' }, { value: 0, label: 'Left as it is' }]} />}<Button onClick={() => setSeed(seed + 1)}>Other timings</Button></>}>
    <Lanes run={s.run} play={play} />
    <PlayBar play={play} idle="N1 leads term 7. All five logs end at entry 512." />
    <Facts items={[{ label: 'Machines that say they lead', value: f.leaders.map(l => `${l.id} (term ${l.term})`).join(', ') || 'none' }, { label: 'Can confirm a purchase', value: can.map(l => l.id).join(', ') || 'none', tone: can.length ? 'var(--good)' : 'var(--bad)' }, { label: 'Confirmed sales of 14C', value: f.sold.length ? `1, to ${f.sold[0]}` : '0', strong: true, tone: BLUE }]} />
  </Figure>
}

/** Everything the three scenes above do not use. Open demo.html?more */
const deadlock: Run = {
  label: 'Two purchases that wait for each other', lanes: [{ id: 'ana', name: 'Ana’s purchase' }, { id: 'db', name: 'Database', state: [{ label: '14C', cells: [{ text: 'free', look: 'hollow' }] }, { label: '14D', cells: [{ text: 'free', look: 'hollow' }] }] }, { id: 'ben', name: 'Ben’s purchase' }],
  items: [
    { kind: 'message', id: '1', from: 'ana', to: 'db', at: 0, label: 'claim 14C' }, { kind: 'state', lane: 'db', at: 1, rows: [{ label: '14C', cells: [{ text: 'Ana', tone: BLUE }] }, { label: '14D', cells: [{ text: 'free', look: 'hollow' }] }] }, { kind: 'message', id: '2', from: 'db', to: 'ana', at: 1, label: 'yours' },
    { kind: 'message', id: '3', from: 'ben', to: 'db', at: 2, label: 'claim 14D' }, { kind: 'state', lane: 'db', at: 3, rows: [{ label: '14C', cells: [{ text: 'Ana', tone: BLUE }] }, { label: '14D', cells: [{ text: 'Ben', tone: 'var(--s2)' }] }] }, { kind: 'message', id: '4', from: 'db', to: 'ben', at: 3, label: 'yours' },
    { kind: 'message', id: '5', from: 'ana', to: 'db', at: 4, label: 'claim 14D' }, { kind: 'wait', lane: 'ana', for: 'ben', at: 5, until: 9, label: 'waits', say: 'Ana’s purchase waits for Ben’s.' },
    { kind: 'message', id: '6', from: 'ben', to: 'db', at: 6, label: 'claim 14C' }, { kind: 'wait', lane: 'ben', for: 'ana', at: 7, until: 9, label: 'waits', say: 'Now each waits for the other.' },
    { kind: 'event', id: 'found', lane: 'db', at: 8, mark: 'diamond', label: 'finds the circle' }, { kind: 'message', id: '7', from: 'db', to: 'ben', at: 8, label: 'aborted, start again', state: 'refused', note: '' }, { kind: 'message', id: '8', from: 'db', to: 'ana', at: 9, label: 'yours' },
  ],
}
const marks: Run = {
  label: 'Every state and mark', scale: 'time', format: t => `${t} s`, end: 100, lanes: [{ id: 'a', name: 'Phone', sub: 'sender', look: 'line', pick: true }, { id: 'b', name: 'Service', fill: { tone: 'var(--s3)', label: 'store' }, state: [{ label: 'left', big: '1' }], pick: true }, { id: 'c', name: 'Laptop', fill: { label: 'nothing' } }, { id: 'd', name: 'Second worker', start: 50 }],
  items: [
    { kind: 'message', id: 'n', from: 'a', to: 'b', at: 2, arrive: 8, label: 'normal', pick: true }, { kind: 'message', id: 'l', from: 'a', to: 'b', at: 12, arrive: 34, label: 'late one', state: 'late', pick: true }, { kind: 'message', id: 'd', from: 'a', to: 'b', at: 18, arrive: 24, state: 'duplicate', label: 'again' },
    { kind: 'message', id: 'r', from: 'a', to: 'b', at: 40, arrive: 46, label: 'write, 7', state: 'refused' }, { kind: 'message', id: 'f', from: 'b', to: 'c', at: 80, arrive: 92, label: 'push 43', state: 'in-flight' }, { kind: 'message', id: 'p', from: 'a', to: 'c', at: 52, arrive: 60, label: 'phone call', dashed: true },
    { kind: 'event', id: 'e1', lane: 'b', at: 10, mark: 'square', label: 'stored' }, { kind: 'event', id: 'e2', lane: 'b', at: 27, mark: 'ring', label: 'pushed' }, { kind: 'event', id: 'e3', lane: 'b', at: 66, mark: 'cross', label: 'fails' }, { kind: 'event', id: 'e4', lane: 'a', at: 70, mark: 'spot', label: 'crash here', pick: true },
    { kind: 'status', lane: 'c', at: 12, status: 'offline' }, { kind: 'status', lane: 'c', at: 30, status: 'up' }, { kind: 'status', lane: 'b', at: 52, status: 'paused' }, { kind: 'status', lane: 'b', at: 62, status: 'up', label: 'resumes' }, { kind: 'status', lane: 'd', at: 90, status: 'crashed' },
    { kind: 'pin', id: 'w', lane: 'c', asked: 36, at: 56, label: 'read', note: 'waited 20 s', verdict: 'bad' }, { kind: 'fill', lane: 'c', at: 48, tone: BLUE, label: 'sold' }, { kind: 'wait', lane: 'd', at: 55, until: 75, label: 'waits' },
  ],
}
function More({ run, title }: { run: Run; title: string }) { const play = usePlay(run), [sel, setSel] = useState<string | null>(null); return <Figure title={title} illustrative><Lanes run={run} play={play} selected={sel} onSelect={p => setSel(p.id)} /><PlayBar play={play} /><Actions title={sel ?? undefined} options={[{ value: 'ok', label: 'Arrives' }, { value: 'late', label: 'Late' }]} value="ok" onChange={() => {}} empty="Select a message." /></Figure> }

createRoot(document.getElementById('root')!).render(<StrictMode><main className="shell" style={{ display: 'block' }}><div style={{ maxWidth: 956, margin: '0 auto', padding: '24px 18px' }}>{location.search === '?more' ? <><More run={deadlock} title="A circle of waiting" /><More run={marks} title="Every state and mark" /></> : <><Purchase /><Replication /><Consensus /></>}</div></main></StrictMode>)
