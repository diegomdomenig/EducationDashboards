import { useState } from 'react'
import { Figure, Segmented, Toggle } from '@/ui'
import './permissions.css'

type Id = '9041' | '9042' | '9999'
const RANDOM: Record<Id, string> = { 9041: 'ord_7Kq2xV', 9042: 'ord_Rb81tL', 9999: 'ord_aaaaaa' }
const KNOWS: Record<Id, [string, string]> = { 9041: ['Her own order.', 'Her own order.'], 9042: ['One more than her own number.', 'Ben forwarded her his confirmation email, with this in the link.'], 9999: ['A number that was never used.', 'Made up. Nobody has this one.'] }
const ORDERS = { 9041: { show: 'Friday at Varley Hall', seat: '14C', price: '£57', name: 'Ana Reyes', mail: 'ana@mail.example', phone: '0113 496 0101' }, 9042: { show: 'Sunday Folk', seat: '3A', price: '£20', name: 'Ben Okafor', mail: 'ben@mail.example', phone: '0113 496 0102' } }

export function OrderByNumber() {
  const [id, setId] = useState<Id>('9042'), [level, setLevel] = useState(2), [random, setRandom] = useState(false)
  const order = id === '9999' ? null : ORDERS[id], sent = order && (level < 3 || id === '9041'), leak = sent && id === '9042'
  const asks = [
    { q: 'Is somebody logged in?', a: 'Ana is.', ok: true },
    { q: 'May this kind of account view orders?', a: 'Buyers may.', ok: true },
    { q: 'Did Ana buy this order?', a: !order ? 'There is no such order.' : id === '9041' ? 'It is hers.' : 'Ben did.', ok: id === '9041' },
  ]
  return <Figure title="Which questions does Balcony ask before it sends an order?" illustrative="Invented example"
    caption="Ask all three questions and compare the replies for the second and third order. Then switch to random identifiers and go back to fewer questions: a forwarded link still opens Ben’s order."
    controls={<><Segmented label="Balcony asks" options={[{ value: 1, label: 'Login' }, { value: 2, label: 'Login and account' }, { value: 3, label: 'Login, account and order' }]} value={level} onChange={setLevel} /><Toggle label="Random identifiers" checked={random} onChange={setRandom} /></>}>
    <div className="lo">
      <div className="lo-bar"><span>Ana requests</span><code>/orders/</code><div role="group" aria-label="Order requested">{(['9041', '9042', '9999'] as Id[]).map(x => <button type="button" key={x} aria-pressed={x === id} onClick={() => setId(x)}>{random ? RANDOM[x] : x}</button>)}</div></div>
      <p className="lo-knows">{KNOWS[id][random ? 1 : 0]}</p>
      <div className="lo-cols">
        <ol className="lo-asks">{asks.map((x, i) => <li key={x.q} className={i >= level ? 'skip' : x.ok ? 'ok' : 'no'}><em>{i >= level ? '' : x.ok ? 'Yes' : 'No'}</em><b>{x.q}</b><span>{i >= level ? 'not asked' : x.a}</span></li>)}</ol>
        <div className={`lo-reply ${leak ? 'leak' : ''} ${sent ? '' : 'none'}`} aria-live="polite">
          {sent && order ? <>
            <div className="lo-what"><small>Order {random ? RANDOM[id] : id}</small><b>{order.show}</b><span>Seat {order.seat}, {order.price}</span></div>
            <dl><div><dt>Name</dt><dd>{order.name}</dd></div><div><dt>Email</dt><dd>{order.mail}</dd></div><div><dt>Phone</dt><dd>{order.phone}</dd></div></dl>
            <p>{leak ? 'Ben’s details, sent to Ana' : 'Her own details'}</p></>
            : <><b>Not found</b><span>There is no order {random ? RANDOM[id] : id}.</span></>}
        </div>
      </div>
    </div>
  </Figure>
}
