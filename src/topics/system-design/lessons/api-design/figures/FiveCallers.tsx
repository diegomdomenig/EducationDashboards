import { Fragment, useState, type ReactNode } from 'react'
import { Figure, Rich, Toggle, useWidth } from '@/ui'
import { CHANGES, CLIENTS, RELIES, run, type Change, type Client, type Outcome } from './callers'
import './api.css'

const WORD: Record<Outcome, string> = { works: 'works', error: 'stops with an error', wrong: 'wrong, no error' }
const Mark = ({ o }: { o: Outcome }) => <i className={`ac-mark ${o}`} aria-hidden />

function Screen({ id, r }: { id: Client; r: ReturnType<typeof run> }): ReactNode {
  const o = r.out[id]
  if (id === 'site') return <div className="ac-site"><div className="chrome"><i /><i /><i /><span>our-theatre.example</span></div>
    {o === 'error' ? <div className="ac-fail"><b>This page cannot be shown</b><code>start is missing</code></div>
      : <div className="sheet"><i className="poster" /><div><b>The Paper Boat</b><span>Today, {r.a.show.start}</span><span>£60 with fee</span></div></div>}</div>
  if (id === 'app') return <div className="ac-phone"><div>
    {o === 'error' ? <div className="ac-fail"><b>{r.lacks.length ? 'Order refused' : 'The app has closed'}</b><code>{r.lacks.length ? 'phone is required' : !r.a.show.start ? 'start is missing' : `unknown status: ${r.a.status}`}</code></div>
      : <><span>Your order</span><b>The Paper Boat</b><span>{r.a.show.start}, 2 seats</span><strong className={o === 'wrong' ? 'hit' : ''}>£{r.total}</strong><span>{o === 'wrong' ? `card charged £${r.charged}` : 'charged to your card'}</span><em>{r.a.status}</em></>}</div></div>
  if (id === 'door') return <div className="ac-door"><div><span>Next show</span><b className={o === 'wrong' ? 'hit' : ''}>{r.a.list[0].name}</b><span>{r.a.list[0].when}</span></div><p>Now: Thursday 18:40</p></div>
  if (id === 'partner') return <div className="ac-log">
    <p>order 2 seats, key H-71</p>
    {o === 'error' ? <><p className="e">400 phone is required</p><p className="e">guest gets no tickets</p></>
      : o === 'wrong' ? <><p>status: {r.a.status}</p><p>not confirmed, so order again</p><p>order 2 seats, key H-72</p><p className="hit">guest has 2 orders, 4 seats</p></>
        : <><p>status: {r.a.status}</p><p>guest has 1 order, 2 seats</p></>}</div>
  return <div className="ac-books">{o === 'error' ? <div className="ac-fail"><b>Export stopped</b><code>429: {r.rate} requests/s, limit {r.a.limit}</code></div>
    : <><div><span>Order 1</span><span>{r.rows[0]}</span></div><div><span>Order 2</span><span>{r.rows[1]}</span></div><div><span>Order 3</span><span>{r.rows[2]}</span></div><div className={`sum ${o === 'wrong' ? 'hit' : ''}`}><b>Taken today</b><b>£{r.sum}</b></div><div className="bank"><span>In the bank</span><span>£{r.bank}</span></div></>}</div>
}

export function FiveCallers() {
  const [change, setChange] = useState<Change>('order'), [beside, setBeside] = useState(false), [pick, setPick] = useState<Client | null>(null), [ref, width] = useWidth()
  const narrow = width < 620, r = run(change, beside), c = CHANGES.find(x => x.id === change)!, lacks = beside && !!c.lacks
  const plain = run(change, false).out, sel = pick ?? (CLIENTS.find(k => plain[k.id] === 'wrong') ?? CLIENTS.find(k => plain[k.id] === 'error') ?? CLIENTS[0]).id, harmed = CLIENTS.filter(k => r.out[k.id] !== 'works').length
  const relies = <div className="ac-relies" aria-live="polite"><h5>{CLIENTS.find(k => k.id === sel)!.name} relies on</h5><ul>{RELIES[sel].map(x => { const hit = x.hit.includes(change)
    return <li key={x.text} className={hit ? `hit ${beside ? 'kept' : plain[sel]}` : ''}><span><Rich text={x.text} /></span><em>{hit && beside ? 'still true' : x.basis}</em></li> })}</ul></div>
  const caller = (k: (typeof CLIENTS)[number]) => { const o = r.out[k.id], row = narrow && o === 'works' && sel !== k.id
    return <Fragment key={k.id}><button type="button" className={`ac-client ${k.id} ${o} ${row ? 'row' : ''}`} aria-pressed={sel === k.id} onClick={() => setPick(k.id)}>
      <span className="ac-name"><b>{k.name}</b><em><Mark o={o} />{WORD[o]}</em></span>{!row && <Screen id={k.id} r={r} />}</button>{narrow && sel === k.id && relies}</Fragment> }
  // On a phone the callers that matter come first: the harmed ones, or with the switch on the one that was harmed before.
  const order = narrow ? [...CLIENTS].sort((a, b) => Number(plain[a.id] === 'works') - Number(plain[b.id] === 'works')) : CLIENTS
  return <Figure title="One change, five callers" illustrative="Illustrative"
    caption="Choose a change, then try the switch. Red callers run without any error and are wrong. Select a caller to see what it relies on, and whether that was ever promised.">
    <div ref={ref} className={`ac ${narrow ? 'narrow' : ''}`}>
      <div className="ac-pick" role="group" aria-label="Change released by Balcony">{CHANGES.map(x => { const o = run(x.id, beside).out, no = beside && x.lacks
        return <button type="button" key={x.id} aria-pressed={x.id === change} onClick={() => { setChange(x.id); setPick(null) }}><span><Rich text={x.label} /></span><span className="marks" role="img" aria-label={CLIENTS.map(k => `${k.name}: ${WORD[o[k.id]]}`).join('; ') + (no ? '; Balcony’s wish is not met' : '')}>{CLIENTS.map(k => <Mark key={k.id} o={o[k.id]} />)}{no && <i className="ac-gem" />}</span></button> })}</div>
      <ul className="ac-key">{beside ? <><li><Mark o="works" />caller works</li><li><i className="ac-gem" />Balcony’s wish is not met</li></> : <><li><Mark o="works" />works</li><li><Mark o="error" />stops with an error</li><li><Mark o="wrong" />wrong, no error</li></>}</ul>
      <div className="ac-diff">
        <div><Toggle label="Add beside the old" checked={beside} onChange={setBeside} />
          <pre>{(beside ? c.on : c.off).map(([k, t]) => <span key={t} className={k === '-' ? 'del' : k === '+' ? 'add' : ''}>{k} <span>{t}</span>{'\n'}</span>)}</pre></div>
        <div className="ac-verdicts" aria-live="polite">
          <div><h5>{beside || c.keeps ? 'Keeps the contract' : 'Breaks the contract'}</h5><p>{harmed ? `${harmed} of 5 callers harmed` : 'All 5 callers work.'}</p></div>
          <div><h5>{lacks && <i className="ac-gem" />}{lacks ? 'Balcony’s wish is not met' : 'Balcony’s wish is met'}</h5><p>{beside ? c.gotOn : c.got}</p>{beside && c.old && !lacks && <p>It must still maintain <Rich text={c.old} />.</p>}</div>
        </div>
      </div>
      <div className="ac-wall">{order.map(caller)}</div>
      {!narrow && relies}
    </div>
  </Figure>
}
