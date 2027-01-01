import { useState, type CSSProperties } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure } from '@/ui'
import './files.css'

const TEN = Array.from({ length: 10 }, (_, i) => i), FIRST = { copies: [14], coded: [4] }
/** Left: disk i holds block i % 10 in copy floor(i / 10). Right: disks 0–9 hold the data, 10–13 the calculated pieces. */
const copiesOf = (b: number, dead: number[]) => [b, b + 10, b + 20].filter(d => !dead.includes(d))
/** The disk whose loss does most harm next: a last or second-last copy before any other. */
const worstCopy = (dead: number[]) => TEN.map(b => copiesOf(b, dead)).filter(c => c.length).sort((a, b) => a.length - b.length)[0]?.[0]
const worstPiece = (dead: number[]) => [4, 1, 8, 11, 6, 2, 9, 0, 3, 5, 7, 10, 12, 13].find(d => !dead.includes(d))

export function LoseDisks() {
  const [copies, setCopies] = useState(FIRST.copies), [coded, setCoded] = useState(FIRST.coded), [reads, setReads] = useState([0, 0])
  const lostL = TEN.filter(b => !copiesOf(b, copies).length), okR = coded.length <= 4, lostR = okR ? 0 : coded.filter(d => d < 10).length, over = lostL.length > 0 || !okR
  const fixL = over ? undefined : copies[0], fromL = fixL === undefined ? undefined : copiesOf(fixL % 10, copies)[0]
  const fixR = over ? undefined : coded[0], fromR = fixR === undefined ? [] : Array.from({ length: 14 }, (_, i) => i).filter(i => !coded.includes(i)).slice(0, 10)
  const fail = () => { const l = worstCopy(copies), r = worstPiece(coded); if (l !== undefined) setCopies([...copies, l]); if (r !== undefined) setCoded([...coded, r]) }
  const repair = () => { setReads([reads[0] + (fixL === undefined ? 0 : 1), reads[1] + (fixR === undefined ? 0 : 10)]); setCopies(copies.slice(1)); setCoded(coded.slice(1)) }
  const reset = () => { setCopies(FIRST.copies); setCoded(FIRST.coded); setReads([0, 0]) }
  const disk = (i: number, text: string | number, label: string, off: boolean, gone: boolean, read: boolean, onClick: () => void) =>
    <button type="button" key={i} className={`fs-disk ${off ? gone ? 'dead gone' : 'dead' : read ? 'read' : ''}`} disabled={off} aria-label={`${label}${off ? ', failed' : ''}`} onClick={onClick}>{text}</button>
  const row = (tone: string) => ({ '--d': tone }) as CSSProperties
  const piece = (i: number) => disk(i, i < 10 ? i + 1 : '+', i < 10 ? `Data piece ${i + 1}` : `Extra piece ${i - 9}`, coded.includes(i), !okR, fromR.includes(i), () => setCoded([...coded, i]))
  const foot = (space: string, n: number) => <dl><div><dt>Space for 500 PB</dt><dd>{space}</dd></div><div><dt>Disks read for repairs</dt><dd>{n}</dd></div></dl>
  return <Figure title="The same ten blocks, stored in two ways" illustrative="Illustrative, one block per disk"
    caption="Repair first, and compare the disks read. Then start again and fail the worst disk repeatedly: a block with three copies is lost at the third failure, and ten plus four loses data at the fifth. You can also click any disk to fail it."
    controls={<div className="fs-btns"><Button onClick={fail} disabled={copies.length >= 5 || coded.length >= 5}>Fail the worst disk on each side</Button><Button onClick={repair} disabled={over || !(copies.length + coded.length)}>Repair one on each side</Button><Button onClick={reset}><RotateCcw size={15} />Start again</Button></div>}>
    <div className="fs"><div className="fs-pair">
      <section className="fs-side"><h5>Three copies, on 30 disks</h5><div className="fs-disks">{[0, 10, 20].map(c => <div key={c} style={row('var(--s3)')}>{TEN.map(b => disk(c + b, b + 1, `Block ${b + 1}, copy ${c / 10 + 1}`, copies.includes(c + b), lostL.includes(b), c + b === fromL, () => setCopies([...copies, c + b])))}</div>)}</div>
        <p className="tell" aria-live="polite"><span>{copies.length} failed. </span>{lostL.length ? <b className="bad">{lostL.length > 1 ? `${lostL.length} blocks are` : `Block ${lostL[0] + 1} is`} lost for good: all three copies are gone.</b> : <b>All 10 blocks can be read.</b>}{fixL !== undefined && <> To refill the disk with block {fixL % 10 + 1}, read <b>1</b> other (ringed).</>}</p>{foot('1,500 PB', reads[0])}</section>
      <section className="fs-side"><h5>Ten pieces and four extra, on 14 disks</h5><div className="fs-disks"><div style={row('var(--s3)')}>{TEN.map(piece)}</div><div style={row('var(--s7)')}>{[10, 11, 12, 13].map(piece)}</div></div>
        <p className="tell" aria-live="polite"><span>{coded.length} failed. </span>{okR ? <b>All 10 blocks can be read.</b> : <b className="bad">{lostR ? `${lostR} block${lostR > 1 ? 's are' : ' is'} lost for good: ` : 'Every block happens to survive, though '}only 4 missing pieces can be worked out.</b>}{fixR !== undefined && <> To refill {fixR < 10 ? `the disk with block ${fixR + 1}` : 'the disk with an extra piece'}, read <b>10</b> others (ringed).</>}</p>{foot('700 PB', reads[1])}</section>
    </div></div>
  </Figure>
}
