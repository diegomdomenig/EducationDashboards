import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { Button, Figure, useWidth } from '@/ui'
import './moe.css'

// Tokens and activation strengths (0 weakest shown, 1 strongest) from the shading in the paper's table; plain strings are unshaded.
type Bit = string | [string, number]
const GROUPS: { what: string; text: Bit[][] }[] = [
  { what: 'Injuries', text: [['suffered scr', ['apes', 0], ',', [' bruis', 1], ['es', .2], ', bleeding'], ['. Her face was', [' bruis', 1], ['ed', 0], ' and there']] },
  { what: 'Electronic components', text: [['Q3, and', [' diode', 1], [' D', .5], ['1', 0], '.'], ['stations and as', [' rect', 0], ['ifiers', 1], ' for high-vol']] },
  { what: 'Ends of brand names', text: [['Inverted microscope;', [' Leica', 1], [' Microsystems', 0], ' GmbH'], ['viewed using a', [' Le', 0], ['itz', 1], ' Aristoplan microscope']] },
  { what: 'Code and data notation', text: [[['public', .65], [' Flight', .35], [' execute', 0], ['()', .05], [' throws', 0], [' API', 0]], [['77', .95], [':', 0], ['58', .8], [',', 1], ['78', .7], [':', .35]]] },
  { what: 'Punctuation in formal text', text: [['g\\{}', ['|', .55], ['_{', .2], ['L', 1], ['^', 0], ['p', .65], '}'], [[',', .3], [' Y', .4], ['.', .9], [' S', .7], ['.', 1], [' P', .7], ['iao', 0], [' and', .25]]] },
]
const verdict = (n: number) => n === 1 ? 'What would you call this expert?' : n < 5 ? '“Medicine” no longer fits.' : 'Five kinds of text, one expert.'
/** A leading space belongs to the token but is drawn outside the highlight. */
const bit = (b: Bit, i: number) => typeof b === 'string' ? b : <span key={i}>{b[0].startsWith(' ') && ' '}<mark style={{ ['--m' as string]: `${14 + 36 * b[1]}%` }}>{b[0].trim()}</mark></span>

export function OneExpert() {
  const [n, setN] = useState(1), [box, W] = useWidth(), small = W < 620, ROW = small ? 100 : 84, H = ROW * GROUPS.length, xl = 0, rw = small ? 44 : 210, bh = 190
  return <Figure title="What is this expert for?" source={{ label: 'RouterInterp, Table 9', url: 'https://arxiv.org/abs/2610.11775' }}
    caption="Real text for five features that predict expert 2 in layer 12 of gpt-oss-20b. Highlighted tokens activate the feature, stronger tint meaning more strongly. Name the expert’s subject from the first pair, then reveal the rest."
    controls={<><Button primary={n < 5} disabled={n === 5} onClick={() => setN(n + 1)}>Show another kind</Button>{n > 1 && <Button onClick={() => setN(1)}><RotateCcw size={15} />Start over</Button>}<p className="moe-guess" aria-live="polite">{verdict(n)}</p></>}>
    <div className="moe-one" ref={box}>
      <ol style={{ gridTemplateRows: `repeat(5, ${ROW}px)` }}>{GROUPS.map((g, i) => <li key={g.what} className={i < n ? 'on' : ''} aria-hidden={i >= n}>{i < n ? <><b>{n === 1 ? 'First kind' : g.what}</b>{g.text.map((t, k) => <code key={k}>{t.map(bit)}</code>)}</> : <><i style={{ width: '32%' }} /><i style={{ width: `${70 - 9 * (i % 3)}%` }} /></>}</li>)}</ol>
      <svg width={rw} height={H} aria-hidden>{GROUPS.map((_, i) => { const a = i * ROW + 12, b = a + ROW - 24, c = (H - bh) / 2 + i * bh / 5, d = c + bh / 5, m = rw / 2
        return <path key={i} d={`M${xl},${a}C${m},${a} ${m},${c} ${rw},${c}V${d}C${m},${d} ${m},${b} ${xl},${b}Z`} fill={i < n ? 'var(--accent)' : 'var(--neutral)'} opacity={i < n ? .62 : .28} style={{ transition: 'fill .4s, opacity .4s' }} /> })}</svg>
      <div className="moe-block" style={{ height: bh }}><span>Expert 2</span></div>
    </div>
  </Figure>
}
