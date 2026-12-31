import { Fragment, useState } from 'react'
import { ImageOff, KeyRound, Lock, PlugZap, User } from 'lucide-react'
import { Figure, Segmented, Slider, Toggle } from '@/ui'
import './servers.css'

type Kind = 'login' | 'poster' | 'limit'
type Home = 'server' | 'shared' | 'token'
type Screen = { server: number | null; look: 'ok' | 'lost' | 'extra' | 'locked' | 'down'; fresh?: boolean }
const PAGES = 12, LIMIT = 5, SWAP = 7

/** Servers take turns. What one of them keeps for itself is found only there, and goes when it is replaced. */
function visit(kind: Kind, home: Home, n: number, swap: boolean) {
  const counts = Array<number>(n).fill(0), screens: Screen[] = []
  let shared = 0, kept = true, checked = 0, wiped = 0
  for (let i = 1; i <= PAGES; i++) {
    const down = swap && i === SWAP
    if (down) { kept = false; wiped = counts[0]; counts[0] = 0; if (n === 1) { screens.push({ server: null, look: 'down' }); continue } }
    let s = (i - 1) % n; if (down && s === 0) s = 1
    if (kind === 'limit') {
      const seen = home === 'server' ? counts[s] : shared
      if (seen >= LIMIT) { screens.push({ server: s, look: 'locked' }); continue }
      counts[s]++; shared++; checked++; screens.push({ server: s, look: checked > LIMIT ? 'extra' : 'ok' })
    } else screens.push({ server: s, look: home !== 'server' || (s === 0 && kept) ? 'ok' : 'lost' })
  }
  if (swap) screens.forEach((s, k) => { s.fresh = s.server === 0 && k >= SWAP })
  return { screens, counts, shared, kept, checked, wiped }
}
const HOMES: Record<Kind, { value: Home; label: string }[]> = {
  login: [{ value: 'server', label: 'Memory' }, { value: 'shared', label: 'Database' }, { value: 'token', label: 'Token' }],
  poster: [{ value: 'server', label: 'Disk' }, { value: 'shared', label: 'Object storage' }],
  limit: [{ value: 'server', label: 'Memory' }, { value: 'shared', label: 'Database' }],
}
const tone = (s: number | null) => s === null ? 'var(--ink-3)' : `var(--s${s + 1})`

const Poster = () => <svg viewBox="0 0 100 74" preserveAspectRatio="xMidYMid slice" aria-hidden>
  <rect width="100" height="74" fill="var(--c)" opacity=".28" /><circle cx="68" cy="30" r="21" fill="var(--c)" />
  <path d="M0 74V52L22 34l17 17 13-9 24 32Z" fill="var(--ink)" opacity=".72" /><path d="M8 12h30M8 20h20" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
</svg>

function Body({ kind, look, i }: { kind: Kind; look: Screen['look']; i: number }) {
  if (look === 'down') return <div className="ts-mid"><PlugZap size={26} /><b>Site down</b></div>
  if (kind === 'poster') return look === 'ok' ? <div className="ts-poster"><Poster /></div> : <div className="ts-mid"><ImageOff size={26} /><b>No poster</b></div>
  if (kind === 'limit') return look === 'locked' ? <div className="ts-mid"><Lock size={26} /><b>Locked</b></div> : <div className="ts-mid"><KeyRound size={22} /><b>Guess {i}</b><span>{look === 'extra' ? 'over the limit' : `wrong, ${i} of ${LIMIT}`}</span></div>
  return look === 'ok' ? <div className="ts-mid"><em><User size={20} /></em><b>Hello, Ana</b></div> : <div className="ts-mid"><i /><i /><b className="ts-btn">Log in</b></div>
}

export function TwelveScreens() {
  const [kind, setKind] = useState<Kind>('login'), [home, setHome] = useState<Home>('server'), [n, setN] = useState(2), [swap, setSwap] = useState(false)
  const v = visit(kind, home, n, swap), down = v.screens.filter(s => s.look === 'down').length, lost = v.screens.filter(s => s.look === 'lost').length
  const bad = kind === 'limit' ? v.checked > LIMIT : lost > 0
  const verdict = kind === 'login' ? (lost ? `${lost} of ${PAGES} pages have forgotten Ana` : 'Every page that loads knows Ana') : kind === 'poster' ? (lost ? `${lost} of ${PAGES} pages have no poster` : 'Every page that loads has its poster') : `${v.checked} guesses allowed; the limit is ${LIMIT}`
  // the strip has only twelve guesses, so with three or more servers it ends before every server has locked
  const more = kind === 'limit' && home === 'server' && !swap && n * LIMIT > PAGES ? `${n} servers would allow ${n * LIMIT} before the last one locks. ` : ''
  const reads = kind === 'poster' || home !== 'shared' ? 'No extra database work.' : kind === 'login' ? 'Costs 1 database read per page.' : 'Costs 1 database write per guess.'
  const thing = kind === 'login' ? 'Ana’s login' : 'the poster', place = kind === 'poster' ? 'disk' : 'memory'
  const held = (s: number) => home !== 'server' ? '' : kind === 'limit' ? `count: ${v.counts[s]}` : s === 0 && v.kept ? thing : ''
  const wiped = (s: number) => !swap || s !== 0 || home !== 'server' ? '' : kind === 'limit' ? `count: ${v.wiped}` : thing
  const [store, inStore] = home === 'token' ? ['Ana’s browser', 'signed token'] : [kind === 'poster' ? 'Object storage' : 'Database', home === 'server' ? '' : kind === 'limit' ? `count: ${v.shared}` : thing]
  const stepped = v.screens[SWAP - 1].server
  return <Figure title="Twelve pages in a row, coloured by the server that answered" illustrative="Computed from simple rules"
    caption="Choose what to follow and where it is kept, then add servers or replace one."
    controls={<>
      <Segmented label="Follow" value={kind} onChange={k => { setKind(k); setHome(h => h === 'token' && k !== 'login' ? 'shared' : h) }} options={[{ value: 'login', label: 'Login' }, { value: 'poster', label: 'Poster' }, { value: 'limit', label: 'Wrong passwords' }]} />
      <Segmented label="Kept in" value={home} onChange={setHome} options={HOMES[kind]} /><i className="ts-break" />
      <Slider label="Servers taking turns" value={n} min={1} max={6} onChange={setN} />
      <Toggle label="Replace server 1 after page 6" checked={swap} onChange={setSwap} /></>}>
    <div className="ts">
      <div className="ts-end" aria-live="polite"><b className={bad || down ? 'bad' : ''}>{verdict}</b><span>{down ? 'One page met a site that was down. ' : ''}{more}{reads}</span></div>
      <div className="ts-homes"><span>What each place holds after page 12</span>
        <ul style={{ ['--n' as string]: n }}>{Array.from({ length: n }, (_, s) => <li key={s} className={held(s) ? '' : 'empty'} style={{ ['--c' as string]: tone(s) }}><b>Server {s + 1}{swap && s === 0 && <span className="ts-new">, new</span>}</b><span>{wiped(s) && <s>{wiped(s)}</s>}{held(s) ? <em>{held(s)}</em> : 'nothing'}</span></li>)}</ul>
        <div className={`ts-store ${inStore ? '' : 'empty'}`}><b>{store}</b>{inStore ? <em>{inStore}</em> : <span>nothing</span>}<small>{home === 'token' ? 'sent along with every request' : 'every server can reach it'}</small></div></div>
      <ol className="ts-strip">{v.screens.map((s, k) => <Fragment key={k}>
        {swap && k === SWAP - 1 && <li className="ts-swap"><span>Server 1 is replaced. The new one starts with an empty {place}.{stepped === 1 && ' Server 2 takes page 7 for it.'}</span></li>}
        <li className={`${s.look} ${s.fresh ? 'fresh' : ''}`} style={{ ['--c' as string]: tone(s.server) }}>
          <header><b>{s.server === null ? 'No server' : `Server ${s.server + 1}`}{s.fresh && <span className="ts-new">, new</span>}</b><span>{k + 1}</span></header><Body kind={kind} look={s.look} i={k + 1} /></li></Fragment>)}</ol>
    </div>
  </Figure>
}
