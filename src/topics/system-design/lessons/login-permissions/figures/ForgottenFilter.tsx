import { Figure } from '@/ui'
import './permissions.css'

type Org = 'Blue Door' | 'Night Owl'
const ROWS: { id: number; org: Org; sum: number }[] = [{ id: 9041, org: 'Night Owl', sum: 57 }, { id: 9042, org: 'Blue Door', sum: 20 }, { id: 9043, org: 'Night Owl', sum: 57 }, { id: 9044, org: 'Blue Door', sum: 40 }, { id: 9045, org: 'Night Owl', sum: 57 }, { id: 9046, org: 'Blue Door', sum: 20 }]
/** What the program wrote, and what the database adds. `null` stands for an organizer that was never stated. */
const CASES: { name: string; asks: Org | 'all'; adds?: Org | null; end: string }[] = [
  { name: 'Condition written', asks: 'Blue Door', end: 'right' },
  { name: 'Condition forgotten', asks: 'all', end: 'leaked' },
  { name: 'Forgotten, and the database adds it', asks: 'all', adds: 'Blue Door', end: 'right' },
  { name: 'Forgotten, and no organizer stated', asks: 'all', adds: null, end: 'empty, no leak' },
]
const gets = (c: (typeof CASES)[number]) => ROWS.filter(r => (c.asks === 'all' || r.org === c.asks) && (c.adds === undefined || r.org === c.adds))

export function ForgottenFilter() {
  return <Figure title="One report for Olu of Blue Door, asked for in four ways" illustrative
    caption="Read down a column to see which rows the report receives. The second column gives no error. The same mistake in the third does no harm.">
    <div className="lf"><table>
      <thead><tr><td />{CASES.map(c => <th scope="col" key={c.name}>{c.name}</th>)}</tr>
        <tr className="ask"><th scope="row">The program asks for</th>{CASES.map(c => <td key={c.name}>{c.asks === 'all' ? 'all sales' : <>sales of <b>Blue Door</b></>}</td>)}</tr>
        <tr className="ask add"><th scope="row">The database adds</th>{CASES.map(c => <td key={c.name}>{c.adds === undefined ? 'nothing' : c.adds ? <mark>only Blue Door</mark> : <mark>only rows of: nobody</mark>}</td>)}</tr></thead>
      <tbody>{ROWS.map(r => <tr key={r.id} className={r.org === 'Blue Door' ? 'own' : 'other'}><th scope="row"><b>{r.id}</b> <span>{r.org}</span></th>{CASES.map(c => { const on = gets(c).includes(r); return <td key={c.name}><i className={on ? 'on' : ''}>{on ? `£${r.sum}` : <span className="lf-no" aria-label="not returned" />}</i></td> })}</tr>)}</tbody>
      <tfoot><tr><th scope="row">The report says</th>{CASES.map(c => <td key={c.name} className={c.end === 'leaked' ? 'bad' : ''}><b>£{gets(c).reduce((s, r) => s + r.sum, 0)}</b><span>{c.end}</span></td>)}</tr></tfoot>
    </table></div>
  </Figure>
}
