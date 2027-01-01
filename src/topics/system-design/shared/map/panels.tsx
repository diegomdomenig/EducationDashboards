import type { ReactNode } from 'react'
import { MODULES, partsAt, type Stage } from './stages'

export type ActionState = 'works' | 'slow' | 'old' | 'waits' | 'doubt' | 'stops'
const SAYS: Record<ActionState, string> = { works: 'works', slow: 'slow', old: 'may be old', waits: 'waits', doubt: 'in doubt', stops: 'stops' }
export type BuyersPageProps = {
  /** page: the event page. error: the site answers with an error. nothing: no answer arrives. waiting: the waiting room. */
  view?: 'page' | 'error' | 'nothing' | 'waiting'
  posters?: boolean
  seats?: 'fresh' | 'old' | 'none'
  /** seat 14C as this buyer sees it */
  seat?: 'free' | 'held' | 'yours' | 'sold' | 'doubt'
  signedIn?: boolean
  /** the button under the seats */
  buy?: 'works' | 'slow' | 'stops'
  /** one sentence in the page, in the site's words */
  message?: string
  /** what stops and what continues, listed under the page */
  actions?: { label: string; state: ActionState; note?: string }[]
  title?: string
}
const SEAT = { free: 'Seat 14C is free', held: 'Seat 14C is held for you', yours: 'Seat 14C is yours', sold: 'Seat 14C is taken', doubt: 'Seat 14C: not known' }

/** What one buyer sees. Always the same size, so that only the content changes. */
export function BuyersPage({ view = 'page', posters = true, seats = 'fresh', seat = 'free', signedIn = true, buy = 'works', message, actions, title = 'What a buyer sees' }: BuyersPageProps) {
  return <section className="bp" aria-label={title}><h5>{title}</h5>
    <div className={`bp-frame v-${view}`} aria-live="polite">
      <div className="bp-bar"><i /><i /><i /><span>balcony.example</span></div>
      <div className="bp-body">{view === 'page' ? <>
        <div className="bp-top">{posters ? <svg viewBox="0 0 56 72" className="bp-poster" role="img" aria-label="Poster"><rect width="56" height="72" className="a" /><circle cx="28" cy="29" r="17" className="b" /><path d="M0 72V54L14 43l12 9 13-15 17 17V72z" className="c" /></svg> : <div className="bp-poster none">no poster</div>}
          <div><b>Varley Hall</b><span>Friday, 20:00</span><span>{signedIn ? 'Signed in as Ana' : 'Not signed in'}</span></div></div>
        {seats === 'none' ? <p className="bp-none">Seats cannot be shown</p> : <div className={`bp-seats ${seats}`} role="img" aria-label={`${SEAT[seat]}${seats === 'old' ? ', from an old copy' : ''}`}>{Array.from({ length: 12 }, (_, i) => <i key={i} className={i === 7 ? `me ${seat}` : [1, 2, 5, 10].includes(i) ? 'sold' : ''} />)}</div>}
        <p className="bp-seat">{seats === 'none' ? ' ' : SEAT[seat]}{seats === 'old' && ' (old copy)'}</p>
        <div className={`bp-buy b-${buy}`}>{{ works: seat === 'yours' ? 'View ticket' : 'Buy 14C', slow: 'Working…', stops: 'Cannot buy now' }[buy]}</div>
        <p className="bp-msg">{message}</p></>
        : view === 'waiting' ? <div className="bp-full"><svg viewBox="0 0 120 26" aria-hidden>{Array.from({ length: 10 }, (_, i) => <circle key={i} cx={8 + i * 11.5} cy={13} r={4} className={i === 7 ? 'me' : ''} />)}</svg><b>You are in the waiting room</b><p>{message ?? 'Your place is kept.'}</p></div>
          : view === 'error' ? <div className="bp-full"><b className="code">500</b><b>Something went wrong</b><p>{message}</p></div>
            : <div className="bp-full"><div className="bp-dots"><i /><i /><i /></div><b>No answer</b><p>{message}</p></div>}</div>
    </div>
    {actions && <ul className="bp-acts">{actions.map(a => <li key={a.label} className={`a-${a.state}`}><i aria-hidden />{a.label}<em>{a.note ?? SAYS[a.state]}</em></li>)}</ul>}
  </section>
}

export type Recap = { added: string; broke: string; problem: string; /** replaces the part's name */ title?: string; /** for example a LessonLink */ more?: ReactNode }
const LABELS = { broke: 'What broke', added: 'What was added', problem: 'New problem it brought' }
/**
 * Three lines for the selected part. Pass all texts at once: the panel keeps the height of the longest.
 * Ids may be any id of the map; a copy or content without its own text shows that of its part.
 */
export function RecapPanel({ recaps, selected, stage, extras, labels, order = ['broke', 'added', 'problem'], empty = 'Select a part of the map.', children }: { recaps: Record<string, Recap>; selected?: string | null; stage: Stage; extras?: string[]; labels?: Partial<typeof LABELS>; order?: (keyof typeof LABELS)[]; empty?: string; children?: ReactNode }) {
  const key = selected ? recaps[selected] ? selected : selected.split(/[/.]/)[0] : undefined, L = { ...LABELS, ...labels }
  const card = (id: string) => { const r = recaps[id]; return <><h5>{r.title ?? nameOf(id, stage, extras)}</h5><dl>{order.map(k => <div key={k} className={`rc-${k}`}><dt>{L[k]}</dt><dd>{r[k]}</dd></div>)}</dl>{r.more && <p className="rc-more">{r.more}</p>}</> }
  return <section className="rc"><div className="rc-stack">
    {Object.keys(recaps).map(id => <div key={id} className={id === key ? 'on' : 'ghost'} aria-hidden={id !== key} inert={id !== key}>{card(id)}</div>)}
    <div className={key && recaps[key] ? 'ghost' : 'on'} aria-hidden={!!(key && recaps[key])}><h5>{key ? nameOf(key, stage, extras) : ' '}</h5><p className="rc-empty">{empty}</p></div>
  </div>{children && <div className="rc-foot">{children}</div>}</section>
}
/** The name on the map of any id at a stage. */
export function nameOf(id: string, stage: Stage, extras?: string[]) {
  if (id.startsWith('building/')) return `Building ${id.slice(9)}`
  const p = partsAt(stage, extras).find(q => q.id === id.split(/[/.]/)[0])
  if (!p) return id
  if (id.includes('.')) { const c = p.contents.find(k => `${p.id}.${k.id}` === id); return c?.id === 'modules' ? `${MODULES.length} modules` : c ? c.label[0].toUpperCase() + c.label.slice(1) : p.name }
  if (id.includes('/')) { const c = p.copies.find(k => `${p.id}/${k.id}` === id); return c?.name ? `${c.name}, ${c.role}` : c?.building ? `${p.name}, building ${c.building}` : p.name }
  return p.name
}

/** Places the buyer's page and the panel under the map: side by side, or stacked on a phone. */
export const MapReadout = ({ children }: { children: ReactNode }) => <div className="bm-readout">{children}</div>
