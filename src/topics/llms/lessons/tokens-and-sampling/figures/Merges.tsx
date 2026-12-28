import { useState } from 'react'
import { motion } from 'motion/react'
import { Button, Figure } from '@/ui'
import './ts.css'

const WORDS: [string, number][] = [['low', 5], ['lower', 2], ['newest', 6], ['widest', 3]], NEW = 'lowest', MAX = 10
type Pair = [string, string]
const start = (w: string) => [...w, '_']
const merge = (s: string[], [a, b]: Pair) => { const out: string[] = []; for (let i = 0; i < s.length; i++) if (s[i] === a && s[i + 1] === b) { out.push(a + b); i++ } else out.push(s[i]); return out }
function count(words: string[][]) {
  const m = new Map<string, { pair: Pair; n: number }>()
  words.forEach((s, k) => s.slice(1).forEach((b, i) => { const id = `${s[i]} ${b}`, e = m.get(id); if (e) e.n += WORDS[k][1]; else m.set(id, { pair: [s[i], b], n: WORDS[k][1] }) }))
  return [...m.values()].sort((x, y) => y.n - x.n) // stable, so ties go to the first occurrence
}
/** The state after k merges, for k = 0..MAX. */
const RUN = (() => {
  let words = WORDS.map(w => start(w[0])), fresh = start(NEW); const out = []
  for (let k = 0; k <= MAX; k++) { const pairs = count(words); out.push({ words, fresh, pairs }); const p = pairs[0].pair; words = words.map(w => merge(w, p)); fresh = merge(fresh, p) }
  return out
})()

function Tiles({ s, next }: { s: string[]; next?: Pair }) {
  let at = 0
  return <div className="ts-tiles">{s.map((t, i) => {
    const key = at; at += t.length
    const hit = next && ((t === next[0] && s[i + 1] === next[1]) || (t === next[1] && s[i - 1] === next[0]))
    return <motion.span layout transition={{ duration: .3 }} key={key} className={`ts-tile ${t.length > 1 ? 'm' : ''} ${hit ? 'hot' : ''}`}><motion.span layout="position">{t}</motion.span></motion.span>
  })}</div>
}

export function Merges() {
  const [k, setK] = useState(0), { words, fresh, pairs } = RUN[k], done = k === MAX, next = done ? undefined : pairs[0].pair
  return <Figure title="Building a vocabulary by merging the most frequent pair"
    source={{ label: 'toy vocabulary from Sennrich et al., 2015', url: 'https://arxiv.org/abs/1508.07909' }}
    controls={<><Button primary disabled={done} onClick={() => setK(k + 1)}>Merge the top pair</Button><Button disabled={!k} onClick={() => setK(k - 1)}>Undo</Button><Button disabled={done} onClick={() => setK(MAX)}>Do all ten</Button></>}
    caption="The shared ending “est” becomes one piece after two merges. Keep going to five and look at “lowest”: it never occurs in the training words, and still comes out as two sensible pieces, low and est.">
    <div className="ts-bpe">
      <div><p className="ts-h">Training words and how often each occurs. _ marks the end of a word.</p>
        {words.map((s, i) => <div className="ts-word" key={i}><span>×{WORDS[i][1]}</span><Tiles s={s} next={next} /></div>)}
        <div className="ts-word ts-new"><span>new</span><Tiles s={fresh} /></div></div>
      <div><p className="ts-h">Most frequent adjacent pairs. Ties go to the pair seen first.</p>
        <div className="ts-pairs">{pairs.slice(0, 7).map((p, i) => <div key={i} className={i || done ? '' : 'best'}><code>{p.pair.join(' + ')}</code><i style={{ width: `${100 * p.n / 9}%` }} /><em>{p.n}</em></div>)}</div></div>
    </div>
    <div className="ts-vocab"><span>Vocabulary: single letters{k > 0 && ' +'}</span>{RUN.slice(0, k).map((r, i) => <motion.code key={i} initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .3 }}>{r.pairs[0].pair.join('')}</motion.code>)}</div>
    <div className="ts-foot"><span>Pieces needed to write the training words: <b>{words.reduce((a, s, i) => a + s.length * WORDS[i][1], 0)}</b></span></div>
  </Figure>
}
