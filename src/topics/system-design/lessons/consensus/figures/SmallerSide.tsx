import { useState } from 'react'
import { Figure, Toggle } from '@/ui'
import './consensus.css'

type Id = 'text' | 'map' | 'buy' | 'mine' | 'looking'
type Harm = 'none' | 'mild' | 'bad'
const PARTS: { id: Id; name: string; harm: Harm; cost: string; refused: string; whole: string }[] = [
  { id: 'text', name: 'Event text', harm: 'mild', cost: 'Out of date. The organizer moved the doors to 19:00 half a minute ago, on the larger side.', refused: 'A visitor who only wanted the address gets nothing.', whole: 'Current.' },
  { id: 'map', name: 'Seat map', harm: 'mild', cost: '14C and 14D look free and are sold. Whoever picks one is disappointed at the purchase.', refused: 'Nobody can browse, though most of the map is right.', whole: 'Current.' },
  { id: 'buy', name: 'Buy', harm: 'bad', cost: '14D is sold twice. Ben bought it on the larger side 20 seconds ago.', refused: 'Ana has to wait, or be sent to the larger side. No promise is broken.', whole: 'Ana learns at once that Ben has it.' },
  { id: 'mine', name: 'My tickets', harm: 'bad', cost: 'Ana bought 14C on her phone 40 seconds ago, through the larger side. She thinks that it failed.', refused: 'Ana sees that something is wrong, which is true.', whole: 'Current.' },
  { id: 'looking', name: 'People looking', harm: 'none', cost: 'Wrong by some amount that nobody can tell.', refused: 'A small gap on the page.', whole: 'About right.' },
]
const WORD: Record<Harm, string> = { none: 'Harmless', mild: 'A nuisance', bad: 'A broken promise' }
const ROWS = ['12', '13', '14'], SEATS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], TAKEN = new Set(['12B', '12C', '13F', '13G', '14A', '14H', '12G'])

function Part({ id, answer, whole }: { id: Id; answer: boolean; whole: boolean }) {
  if (!answer) return <div className="cs-no">{id === 'buy' ? 'Buying is paused. Please try again in a moment.' : id === 'mine' ? 'Your tickets cannot be shown right now.' : id === 'map' ? 'The seat map is not available.' : id === 'text' ? 'Details are not available.' : 'Not available'}</div>
  const note = !whole && <small>as of 45 seconds ago</small>
  if (id === 'text') return <div className="cs-text"><b>Friday, Varley Hall, Leeds</b><span>Doors open at {whole ? '19:00' : '18:30'}. {note}</span></div>
  if (id === 'map') return <div className="cs-map">{ROWS.map(r => <div key={r}><span>{r}</span>{SEATS.map(s => { const seat = r + s, sold = TAKEN.has(seat) || (whole && (seat === '14C' || seat === '14D')); return <i key={s} data-sold={sold} data-stale={!whole && (seat === '14C' || seat === '14D')}>{seat === '14C' || seat === '14D' ? s : ''}</i> })}</div>)}{note}</div>
  if (id === 'buy') return whole ? <div className="cs-say">14D has just been sold. Please choose another seat.</div> : <div className="cs-say yes">14D is yours. See you on Friday.</div>
  if (id === 'mine') return whole ? <div className="cs-ticket"><b>14C</b><span>Friday, one ticket</span></div> : <div className="cs-say">You have no tickets. {note}</div>
  return <div className="cs-say">214 people are looking at this show</div>
}

export function SmallerSide() {
  const [on, setOn] = useState<Record<Id, boolean>>({ text: true, map: true, buy: true, mine: false, looking: true }), [whole, setWhole] = useState(false)
  return <Figure title="Cut off with N1 and N2: answer or refuse?" illustrative="Invented example"
    caption="For each part, compare answering from the smaller side’s copy with refusing. Only “Buy” can sell a seat twice. Then mend the network: every answer is current, and there is nothing left to choose."
    controls={<Toggle label="Network mended" checked={whole} onChange={setWhole} />}>
    <div className="cs-page" data-whole={whole}>
      <div className="cs-bar">{whole ? 'Ana’s laptop. All five machines can talk to each other.' : 'Ana’s laptop. It reaches only N1 and N2, cut off for 45 seconds.'}</div>
      {PARTS.map(p => { const answer = whole || on[p.id]; return <section key={p.id}>
        <div className="cs-choice"><b>{p.name}</b><div className="seg" role="group" aria-label={p.name} data-off={whole || undefined}>{[true, false].map(v => <button type="button" key={String(v)} disabled={whole} aria-pressed={on[p.id] === v} onClick={() => setOn(o => ({ ...o, [p.id]: v }))}>{v ? 'Answer' : 'Refuse'}</button>)}</div></div>
        <div className="cs-part"><Part id={p.id} answer={answer} whole={whole} /></div>
        <p data-harm={whole ? 'none' : answer ? p.harm : 'no'}><b>{whole ? 'Answered' : answer ? WORD[p.harm] : 'Refused'}</b>{whole ? p.whole : answer ? p.cost : p.refused}</p>
      </section> })}
    </div>
  </Figure>
}
