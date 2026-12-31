import { useState } from 'react'
import { Button, Figure, Segmented, Toggle } from '@/ui'
import './cdn.css'

type Visitor = { name: string; city: string; lang: 'en' | 'de'; login: string | null; tickets?: string }
const VISITORS: Visitor[] = [
  { name: 'Ana', city: 'Leeds', lang: 'en', login: 'Ana', tickets: 'Seat 14C' }, { name: 'Ben', city: 'Leeds', lang: 'en', login: 'Ben' },
  { name: 'Lena', city: 'Berlin', lang: 'de', login: null }, { name: 'Tom', city: 'York', lang: 'en', login: null },
]
const ORDER = [0, 1, 2, 3, 0, 1, 2, 3], LANG = { en: 'English', de: 'German' }
type Mode = 'inside' | 'private' | 'apart'
type Use = { lang: boolean; login: boolean; city: boolean }
type Visit = { who: Visitor; made: Visitor; hit: boolean; key: string[]; wrongLang: boolean; wrongPerson: boolean }

/** The edge's rule and nothing else: same key, same answer. */
function serve(n: number, use: Use, mode: Mode) {
  const store = new Map<string, { key: string[]; made: Visitor; uses: number }>(), visits: Visit[] = []
  for (const i of ORDER.slice(0, n)) {
    const who = VISITORS[i], key = ['/events/812', ...(use.lang ? [LANG[who.lang]] : []), ...(use.login ? [who.login ?? 'not logged in'] : []), ...(use.city ? [who.city] : [])]
    const found = mode === 'private' ? undefined : store.get(key.join('|')), made = found?.made ?? who
    if (found) found.uses++; else if (mode !== 'private') store.set(key.join('|'), { key, made: who, uses: 0 })
    visits.push({ who, made, hit: !!found, key, wrongLang: made.lang !== who.lang, wrongPerson: mode === 'inside' && made.login !== who.login })
  }
  return { visits, store: [...store.values()] }
}

function Screen({ v, mode }: { v: Visit; mode: Mode }) {
  const de = v.made.lang === 'de', owner = mode === 'apart' ? v.who : v.made, bad = v.wrongLang || v.wrongPerson
  const mine = (o: Visitor, g: boolean) => o.login ? <><b>{g ? `Karten von ${o.name}` : `${o.name}’s tickets`}</b><span>{o.tickets ?? (g ? 'noch keine' : 'none yet')}</span></> : <><b>{g ? 'Deine Karten' : 'Your tickets'}</b><span>{g ? 'Bitte anmelden' : 'Log in to see them'}</span></>
  return <div className={`bk-screen ${bad ? 'bad' : ''}`}><div className="bk-bar">balcony.example/events/812</div>
    <div className={v.wrongLang ? 'mark' : ''}><b className="bk-title">Varley Hall</b><span>{de ? 'Freitag, 20 Uhr' : 'Friday, 20:00'}</span><em>{de ? 'Plätze wählen' : 'Choose seats'}</em></div>
    <div className={`bk-mine ${v.wrongPerson ? 'mark' : ''} ${mode === 'apart' ? 'apart' : ''}`}>{mine(owner, mode === 'apart' ? v.who.lang === 'de' : de)}</div></div>
}

export function BuildTheKey() {
  const [use, setUse] = useState<Use>({ lang: false, login: false, city: false }), [mode, setMode] = useState<Mode>('inside'), [n, setN] = useState(2), [pick, setPick] = useState<number | null>(null)
  const { visits, store } = serve(n, use, mode), at = pick !== null && pick < n ? pick : n - 1, v = visits[at], wrong = visits.filter(x => x.wrongLang || x.wrongPerson).length, hits = visits.filter(x => x.hit).length, shared = visits.filter(x => x.hit && x.made !== x.who).length
  const go = (k: number) => { setN(k); setPick(null) }, set = (k: keyof Use) => (x: boolean) => setUse({ ...use, [k]: x })
  const verdict = !v ? '' : v.wrongPerson && v.made.login ? `${v.who.name} is looking at the page made for ${v.made.name}.` : v.wrongPerson ? `${v.who.name} gets the page of somebody who is not logged in.` : v.wrongLang ? `${v.who.name} reads ${LANG[v.who.lang]} and gets ${LANG[v.made.lang]}.` : v.hit ? `Right, and answered from the copy made ${v.made === v.who ? `on ${v.who.name}’s own first visit` : `for ${v.made.name}`}.` : 'Right, and made in London for this visit.'
  return <Figure title="What the edge compares before it answers" illustrative="Illustrative, computed from the rules"
    controls={<Segmented label="“Your tickets”" value={mode} onChange={setMode} options={[{ value: 'inside', label: 'Inside the page' }, { value: 'private', label: 'Inside, page marked private' }, { value: 'apart', label: 'Fetched separately' }]} />}
    caption="Run all eight visits with only the address in the key. Add parts until no screen is wrong, and see how many answers come from another visitor’s copy. Then do the same with the tickets fetched separately.">
    <div className="bk-key"><span className="bk-lab">Cache key</span>{mode !== 'private' && <code>/events/812</code>}{mode === 'private' ? <span className="bk-nokey">None needed: the edge keeps nothing.</span> : <><Toggle label="language" checked={use.lang} onChange={set('lang')} /><Toggle label="who is logged in" checked={use.login} onChange={set('login')} /><Toggle label="city" checked={use.city} onChange={set('city')} /></>}</div>
    <div className="bk-visits">{ORDER.map((i, q) => { const x = visits[q], bad = x && (x.wrongLang || x.wrongPerson); return <button key={q} type="button" disabled={!x} aria-pressed={!!x && q === at} onClick={() => setPick(q)} className={!x ? 'later' : bad ? 'bad' : x.hit ? 'edge' : 'home'}><b>{VISITORS[i].name}</b><span>{!x ? ' ' : bad ? 'wrong' : x.hit ? 'edge' : 'London'}</span></button> })}</div>
    <div className="bk-go"><Button onClick={() => go(Math.min(8, n + 1))} disabled={n === 8}>Next visit</Button><Button onClick={() => go(8)} disabled={n === 8}>All eight</Button><Button onClick={() => go(0)} disabled={n === 0}>Empty the edge</Button></div>
    <div className="bk-count" aria-live="polite"><p><b className={wrong ? 'bad' : ''}>{wrong}</b> wrong {wrong === 1 ? 'screen' : 'screens'}</p><p><b>{hits}</b> of {n} from the edge</p><p><b>{shared}</b> of those from another visitor’s copy</p></div>
    <div className="bk-two">
      <div><h5>{v ? `${v.who.name}’s screen` : 'No visits yet'}</h5><p className="bk-sub">{v ? `${v.who.city}, reads ${LANG[v.who.lang]}, ${v.who.login ? 'logged in' : 'not logged in'}` : ' '}</p>
        {v ? <Screen v={v} mode={mode} /> : <div className="bk-screen empty" />}<p className={`bk-say ${v && (v.wrongLang || v.wrongPerson) ? 'bad' : ''}`} aria-live="polite">{verdict}</p></div>
      <div><h5>Copies at the edge</h5><p className="bk-sub">{mode === 'private' ? 'the edge may not keep this page' : mode === 'apart' ? 'the shared frame only' : 'the whole page'}</p>
        <ul className="bk-store">{store.map(s => <li key={s.key.join('|')} className={v && mode !== 'private' && v.key.join('|') === s.key.join('|') ? 'on' : ''}><code>{s.key.join('  +  ')}</code><span>made for {s.made.name}{s.uses ? `, used ${s.uses} more ${s.uses === 1 ? 'time' : 'times'}` : ', not used again'}</span></li>)}{!store.length && <li className="none">{mode === 'private' ? 'Nothing is stored. Every visit goes to London.' : 'Nothing is stored yet.'}</li>}</ul>
        {mode === 'apart' && <p className="bk-extra">The personal part is a second request. {visits.filter(x => x.who.login).length} of these {n} visits came from somebody logged in, and there it went to London.</p>}</div>
    </div>
  </Figure>
}
