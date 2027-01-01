import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './api.css'

type Status = 'on_sale' | 'few_left' | 'sold_out' | 'postponed'
type Verdict = { soldOut: boolean; tone: 'good' | 'less' | 'bad'; head: string; text: string }
/** Version 3 to version 2: all the old form can say is whether the show is sold out. */
const BACK: Record<Status, Verdict> = {
  on_sale: { soldOut: false, tone: 'good', head: 'Nothing is lost', text: 'Tickets can be bought, and the old form says so.' },
  few_left: { soldOut: false, tone: 'less', head: 'Less, but true', text: 'Old callers do not hear that tickets are running out. What they are told is correct.' },
  sold_out: { soldOut: true, tone: 'good', head: 'Nothing is lost', text: 'No tickets are left, and the old form says so.' },
  postponed: { soldOut: false, tone: 'bad', head: 'No true answer exists', text: '“False” invites people to buy a show that has no date. “True” would tell them that every seat has gone.' },
}

export function OldForms() {
  const [status, setStatus] = useState<Status>('few_left'), v = BACK[status]
  const so = <span className={`ao-v ${v.tone}`}>"sold_out": {String(v.soldOut)}</span>
  return <Figure title="One show, told to three generations of callers" illustrative="Illustrative"
    controls={<Segmented label="Status of the show today" value={status} onChange={setStatus} options={[{ value: 'on_sale', label: 'on sale' }, { value: 'few_left', label: 'few left' }, { value: 'sold_out', label: 'sold out' }, { value: 'postponed', label: 'postponed' }]} />}
    caption="Balcony’s own code writes only version 3. Two small translators produce the rest. Renaming always works. “Postponed” does not, because the older form has no place for it.">
    <div className="ao">
      <div className="ao-doc new"><h5>Version 3 <span>what Balcony’s code writes</span></h5><pre>{'{\n  "name": "Mara Kell",\n  "starts_at": "20:00",\n  '}<span className="ao-v src">"status": "{status}"</span>{'\n}'}</pre></div>
      <p className="ao-step"><i /><span>status becomes yes or no</span></p>
      <div className="ao-doc"><h5>Version 2 <span>callers from the years between</span></h5><pre>{'{\n  "name": "Mara Kell",\n  "starts_at": "20:00",\n  '}{so}{'\n}'}</pre></div>
      <p className="ao-step"><i /><span>starts_at becomes start</span></p>
      <div className="ao-doc"><h5>Version 1 <span>the oldest callers</span></h5><pre>{'{\n  "name": "Mara Kell",\n  '}<span className="ao-new">"start": "20:00"</span>{',\n  '}{so}{'\n}'}</pre></div>
    </div>
    <div className={`ao-end ${v.tone}`} aria-live="polite"><b>{v.head}</b><p>{v.text}</p></div>
  </Figure>
}
