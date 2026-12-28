import { useState } from 'react'
import { Figure, Slider } from '@/ui'
import './sft.css'

// Four kinds of author: shows the work, answers and shows it half the time, writes more questions, forum chatter.
const PRIOR = [.2, .25, .35, .2], LIKE = [.9, .5, .02, .05]
const weights = (evidence: number) => { const w = PRIOR.map((p, i) => p * LIKE[i] ** evidence), t = w.reduce((a, b) => a + b); return w.map(x => x / t) }

const TASKS = ['Maths', 'Cooking', 'Writing', 'Code', 'Everyday']
const ROWS = [
  { lang: 'English', form: 'question', turn: 'new chat' }, { lang: 'English', form: 'instruction', turn: 'new chat' }, { lang: 'English', form: 'follow-up', turn: 'mid-chat' },
  { lang: 'Spanish', form: 'question', turn: 'new chat' }, { lang: 'Spanish', form: 'follow-up', turn: 'mid-chat' },
]
/** prompt, worked reply, bare reply, further question. Forum chatter is never the likeliest voice under these numbers. */
const CARDS: [string, string, string, string][][] = [
  [['How many positive divisors does 360 have?', '360 = 2³ · 3² · 5, so 4 · 3 · 2 = 24.', '24.', 'How many does 420 have?'],
   ['How long do I boil an egg?', 'The white sets first, so 7 minutes leaves a soft yolk.', '7 minutes.', 'How long for a duck egg?'],
   ['What rhymes with “river”?', 'Match the “-iver” sound: shiver, quiver.', 'Shiver.', 'What rhymes with “stone”?'],
   ['Why is 0.1 + 0.2 not 0.3?', 'Neither is exact in binary, so the sum is off.', 'Rounding error.', 'Why does 7 // 2 give 3?'],
   ['Which side do ships pass on?', 'Each turns right, so they pass left to left.', 'Left to left.', 'Which side do planes pass on?']],
  [['Find the area of a circle of radius 3.', 'Area is πr², so 9π, about 28.3.', '28.3', 'Find its circumference.'],
   ['Give me a swap for buttermilk.', 'It needs acid, so add lemon juice to milk.', 'Milk with lemon juice.', 'Give me a swap for eggs.'],
   ['Write a line about rain.', 'A steady beat fits: “Rain counts the roof.”', '“Rain counts the roof.”', 'Write a line about snow.'],
   ['Reverse a list in Python.', 'A step of −1 walks backwards: xs[::-1]', 'xs[::-1]', 'Sort a list in Python.'],
   ['Pack me for three days.', 'One shirt a day and one warm layer: 4 items.', '4 items.', 'Pack me for a week.']],
  [['… and for 100?', '100 = 2² · 5², so 3 · 3 = 9.', '9.', '… and for 144?'],
   ['… without an oven', 'Use a covered pan on low heat, so the top sets too.', 'A covered pan.', '… without a blender'],
   ['… but sadder', 'Empty the house: “No one hears the rain.”', '“No one hears the rain.”', '… but shorter'],
   ['… in one line', 'The loop only adds, so sum(xs) replaces it.', 'sum(xs)', '… in Rust'],
   ['… with two kids', 'They tire quickly, so one museum, then a park.', 'A museum and a park.', '… with a dog']],
  [['¿Cuánto es el 15% de 80?', 'El 10% es 8 y el 5% es 4: en total, 12.', '12.', '¿Y el 20% de 65?'],
   ['¿Cuánta agua lleva el arroz?', 'Absorbe el doble: 2 tazas por cada taza.', '2 tazas por taza.', '¿Cuánta lleva la quinoa?'],
   ['¿Qué rima con “luna”?', 'Busca “-una”: cuna, laguna.', 'Cuna.', '¿Qué rima con “mar”?'],
   ['¿Qué hace git stash?', 'Aparta los cambios y limpia la copia.', 'Guarda los cambios.', '¿Qué hace git rebase?'],
   ['¿Qué hora es en Tokio?', 'Es UTC + 9: si son las 12 UTC, son las 21.', 'Las 21.', '¿Qué hora es en Lima?']],
  [['… ¿y 48?', '48 = 2⁴ · 3, así que 5 · 2 = 10.', '10.', '… ¿y 60?'],
   ['… pero sin huevo', 'El huevo une la masa, así que usa plátano.', 'Con plátano.', '… pero sin leche'],
   ['… más corto', 'Quito el primer verbo: “Viene, y nada trae.”', '“Viene, y nada trae.”', '… más alegre'],
   ['… ¿y en Windows?', 'Allí no hay wc, así que usa find /c /v ""', 'find /c /v ""', '… ¿y en Mac?'],
   ['… en invierno', 'Anochece pronto, así que sal temprano.', 'Sal temprano.', '… en agosto']],
]
/** English glosses for the two Spanish rows. */
const GLOSS: Record<number, string[]> = {
  3: ['What is 15% of 80?', 'How much water does rice take?', 'What rhymes with “moon”?', 'What does git stash do?', 'What time is it in Tokyo?'],
  4: ['… and 48?', '… but without egg', '… shorter', '… and on Windows?', '… in winter'],
}
type Cell = readonly [row: number, col: number]
const shared = ([r, c]: Cell, [q, d]: Cell) => (+(ROWS[r].lang === ROWS[q].lang) + +(ROWS[r].form === ROWS[q].form) + +(ROWS[r].turn === ROWS[q].turn) + +(c === d)) / 4
const SETS: { name: string; demos: Cell[] }[] = [
  { name: 'One kind of prompt', demos: Array.from({ length: 5 }, () => [0, 0] as const) },
  { name: 'Varied prompts', demos: [[0, 0], [1, 1], [4, 2], [3, 3], [2, 4]] },
]
const pct = (p: number) => `${Math.round(100 * p)}%`

export function PromptSheet() {
  const [n, setN] = useState(5), [[sr, sc], pick] = useState<Cell>([4, 1])
  const sheets = SETS.map(s => {
    const demos = s.demos.slice(0, n), post = ROWS.map((_, r) => TASKS.map((_, c) => { const evidence = demos.reduce((a, d) => a + shared(d, [r, c]), 0); return { evidence, w: weights(evidence) } }))
    return { ...s, demos, post, low: Math.min(...post.flat().map(x => x.w[0])) }
  })
  const [prompt, ...replies] = CARDS[sr][sc], lang = sr > 2 ? 'es' : 'en'
  return <Figure title="Where five demonstrations reach" illustrative="Illustrative model, computed in your browser"
    controls={<Slider label="Demonstrations in each set" value={n} onChange={setN} min={0} max={5} />}
    caption="Each cell is one kind of prompt. Compare the hatched cells in the first set with the same cells in the second. Select a cell to read its likeliest replies, or drag the slider from 0 to add demonstrations one at a time.">
    <div className="sf-sheets">{sheets.map(s => <div key={s.name}>
      <p className="hd"><b>{s.name}</b><span>Least reached</span><strong>{pct(s.low)}</strong></p>
      <div className="sf-heat"><span />{TASKS.map(t => <span key={t} className="th">{t}</span>)}
        {ROWS.map((row, r) => [<span key={`h${r}`} className="rh"><b>{row.lang}</b> {row.form}</span>, ...TASKS.map((task, c) => {
          const { evidence, w } = s.post[r][c], t = Math.max(0, Math.min(1, (w[0] - .2) / .7)), here = s.demos.filter(d => d[0] === r && d[1] === c).length
          return <button type="button" key={`${r}-${c}`} aria-pressed={r === sr && c === sc} onClick={() => pick([r, c])} className={`${t > .55 ? 'hi' : ''} ${evidence ? '' : 'same'}`}
            aria-label={`${s.name}. ${task}, ${row.lang} ${row.form}, ${row.turn}: ${pct(w[0])} weight on the author who shows the work${evidence ? '' : ', unchanged'}. ${here} demonstrations here.`}
            style={evidence ? { background: `color-mix(in oklab, var(--seq-hi) ${100 * t}%, var(--seq-lo))` } : undefined}>
            {pct(w[0])}<span className="dots">{Array.from({ length: here }, (_, i) => <i key={i} />)}</span></button>
        })])}
      </div></div>)}</div>
    <div className="sf-key"><span>Weight of the author who shows the work</span><span className="ramp">20%<i />90%</span><span className="d"><i />one demonstration</span><span className="d"><u />unchanged</span></div>
    <div className="sf-read" aria-live="polite">
      <p>Selected prompt: <b lang={lang}>{prompt}</b>{GLOSS[sr] && <span> ({GLOSS[sr][sc]})</span>}</p>
      {sheets.map(s => { const w = s.post[sr][sc].w; return <div key={s.name}><span>{s.name}: likeliest reply</span><q lang={lang}>{replies[w.indexOf(Math.max(...w))]}</q></div> })}
    </div>
  </Figure>
}
