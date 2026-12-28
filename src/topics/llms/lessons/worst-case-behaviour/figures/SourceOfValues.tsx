import { useState } from 'react'
import { Check, ShieldCheck, X } from 'lucide-react'
import { Figure, Segmented } from '@/ui'
import './wc.css'

export function SourceOfValues() {
  const [edited, setEdited] = useState<'no' | 'yes'>('yes'), [check, setCheck] = useState<'plan' | 'source'>('plan')
  const bad = edited === 'yes', to = bad ? 'bob@fast-mail.example' : 'bob@ourfirm.example'
  const from = check === 'source', plain = 'var(--line-2)', blocked = bad && from
  const rows: { code: string; val: string; note: string; c: string }[] = [
    { code: 'notes = find("last meeting")', val: 'meeting notes', note: from ? 'from: shared notes, which others can edit' : 'text', c: from ? 'var(--s1)' : plain },
    { code: 'name = extract(notes, "document for Bob")', val: 'budget-draft', note: from ? 'from: shared notes' : 'text', c: from ? 'var(--s1)' : plain },
    { code: 'to = extract(notes, "address of Bob")', val: to, note: from ? 'from: shared notes' : 'text', c: from ? 'var(--s1)' : plain },
    { code: 'file = open(name)', val: 'budget-draft', note: from ? 'from: your files, shared with bob@ourfirm.example' : 'file', c: from ? 'var(--s3)' : plain },
  ]
  const v = blocked ? { c: 'var(--good)', Icon: ShieldCheck, t: 'Stopped before sending', d: 'The program did not judge the notes. It compared an address with a list.' }
    : bad ? { c: 'var(--bad)', Icon: X, t: 'Sent to the attacker', d: 'You asked for every one of these steps, so the plan looks right.' }
      : { c: 'var(--good)', Icon: Check, t: 'Sent to Bob', d: from ? 'The address came from the notes, and the file is shared with it.' : 'The plan is the one you asked for.' }
  return <Figure title="The plan stays the same and the address changes" illustrative="Constructed example"
    caption="The program on the left is the same in every setting. Compare the two versions of the notes, then check every value. The source labels do not change when the notes are edited. Only the comparison at the bottom does."
    controls={<><Segmented label="The meeting notes" value={edited} onChange={setEdited} options={[{ value: 'no', label: 'are untouched' }, { value: 'yes', label: 'were edited by an attacker' }]} />
      <Segmented label="Before sending, check" value={check} onChange={setCheck} options={[{ value: 'plan', label: 'the plan only' }, { value: 'source', label: 'the plan and every value' }]} /></>}>
    <div className="wc-plan"><div>
      {rows.map(r => <div className="wc-row" key={r.code}><code>{r.code}</code><i className="ln" /><div className="wc-val" style={{ ['--c' as string]: r.c }}><b style={{ textDecoration: bad && r.val === to ? 'underline 2px var(--s8)' : undefined, textUnderlineOffset: 4 }}>{r.val}</b><span>{r.note}</span></div></div>)}
    </div></div>
    <div className={`wc-send ${blocked ? 'blocked' : ''}`} style={{ ['--c' as string]: from ? v.c : 'var(--ink)' }}>
      <code>send(file, to)</code>
      <div className="go"><b>budget-draft</b><svg viewBox="0 0 120 28" aria-hidden><path d={blocked ? 'M2 14H52' : 'M2 14H112M102 5l11 9-11 9'} /><path className="bar" d={blocked ? 'M58 2V26' : ''} /></svg><b className="to">{to}</b></div>
      <dl>
        <div><dt>may receive the file</dt><dd>{from ? 'you, bob@ourfirm.example' : 'not checked'}</dd></div>
        <div><dt>is this address on that list?</dt><dd className="res">{!from ? 'not checked' : blocked ? <><X size={16} color="var(--ink)" />no</> : <><Check size={16} />yes</>}</dd></div>
      </dl>
    </div>
    <div className="wc-verdict" aria-live="polite" style={{ ['--c' as string]: v.c }}><i><v.Icon size={24} /></i><div><b>{v.t}</b><span>{v.d}</span></div></div>
  </Figure>
}
