import { send, type Item, type Lane, type Run, type StateRow, type Time } from '../../../shared/lanes'

/** The on-sale purchase, run step by step with one fault. P2, P3 and the emails are worked out here; P1 cannot fail, since only one buyer takes part. */
export const STEPS = ['Hold the seat', 'Reserve £60', 'Mark sold, create ticket', 'Take £60', 'Send the email'] as const
export type Kind = 'twice' | 'lost' | 'before' | 'after'
export type Case = { step: number; kind: Kind }
/** Steps at another company have a second crash position, between the effect and its record. */
export const OUTSIDE = [false, true, false, true, true]
export const CASES: Case[] = STEPS.flatMap((_, step) => (['twice', 'lost', 'before', 'after'] as Kind[]).filter(k => k !== 'after' || OUTSIDE[step]).map(kind => ({ step, kind })))
export type Settings = { reuse: boolean; resume: boolean }
type State = 'nothing' | 'held' | 'authorizing' | 'reserved' | 'sold' | 'paid' | 'done'
type World = { state: State; seat: 'free' | 'held' | 'sold'; reserved: number; taken: number; emails: number }
export type Fact = World & { at: Time; settled: boolean }
export type Outcome = { p1: boolean; p2: boolean; p3: boolean; ok: boolean; emails: number; ticket: boolean }

export function purchase({ step, kind }: Case, { reuse, resume }: Settings, brief = false) {
  const w: World = { state: 'nothing', seat: 'free', reserved: 0, taken: 0, emails: 0 }, items: Item[] = [], facts: Fact[] = [{ ...w, at: -Infinity, settled: false }]
  const keys = new Set<string>(); const none = brief ? 'none' : 'nothing'; let t = 0, n = 0, who = 'a', crashedAt: Time | null = null, startB: Time | null = null
  const note = (at: Time, broken = false) => {
    const db: StateRow[] = [w.state === 'nothing' ? 'no purchase' : brief ? w.state : `purchase ${w.state}`, `14C ${w.seat}`], money: StateRow[] = [w.reserved ? { label: 'reserved', cells: Array.from({ length: w.reserved }, (_, i) => ({ text: '£60', tone: i || broken ? 'var(--bad)' : 'var(--s1)' })) } : `reserved: ${none}`, w.taken ? { label: 'taken', cells: [{ text: '£60', tone: 'var(--good)' }] } : `taken: ${none}`]
    items.push({ kind: 'state', lane: 'db', at, rows: db, quiet: true }, { kind: 'state', lane: 'pay', at, rows: money, quiet: true }, { kind: 'state', lane: 'mail', at, rows: [`sent: ${w.emails}`], quiet: true })
    facts.push({ ...w, at, settled: false })
  }
  const msg = (from: string, to: string, label: string, say: string, then?: () => void, o: { twice?: boolean; lost?: boolean; bad?: boolean } = {}) => {
    const s = send({ id: `m${n++}`, from, to, at: t, label, say, tone: o.bad ? 'var(--bad)' : undefined }, o.twice ? 'twice' : o.lost ? 'dropped' : 'arrives', .8)
    for (const i of s.items) if (i.state === 'duplicate') { i.label = 'second copy'; i.note = '' }
    items.push(...s.items); for (const at of s.arrivals) { then?.(); note(at) }
    t += o.twice ? 2 : o.lost ? 1.4 : 1.15
  }
  const crash = (say: string) => { items.push({ kind: 'status', lane: who, at: t, status: 'crashed', label: 'crashed', say }, { kind: 'event', id: `x${n++}`, lane: who, at: t, mark: 'cross', tone: 'var(--bad)', quiet: true }); crashedAt = t; t += 1 }
  const faulty = (s: number, k: Kind) => who === 'a' && crashedAt === null && step === s && kind === k
  const me = () => who === 'a' ? 'Worker A' : 'Worker B'

  /** One transaction in Balcony's database: the act and its record together. */
  const inside = (s: number, label: string, say: string, act: () => void, lostReply: string) => {
    if (faulty(s, 'before')) { msg(who, 'db', label, `${me()} sends the change, but the transaction has not committed yet.`); crash('Worker A stops before the commit. The database undoes the unfinished transaction, so nothing of this step remains.'); return false }
    if (faulty(s, 'twice')) msg(who, 'db', label, `The request arrives twice. ${say} The second copy finds the step done for this purchase and changes nothing.`, act, { twice: true })
    else msg(who, 'db', label, say, act)
    if (faulty(s, 'lost')) { msg('db', who, lostReply, 'The change is committed, and the reply is lost. Worker A cannot tell.', undefined, { lost: true }); msg(who, 'db', `${label}, again`, 'Worker A asks again. The step is already done for this purchase, so nothing changes.', act) }
    return true
  }
  /** A request to another company, and the record afterwards. */
  const outside = (s: number, to: string, label: string, reply: string, effect: () => string, record: () => boolean) => {
    if (faulty(s, 'before')) { crash(`Worker A stops before it asks for anything. Nothing has happened outside Balcony.`); return false }
    let said = ''
    const first = `m${n}`; msg(who, to, label, '', () => { const r = effect(); said ||= r }, { twice: faulty(s, 'twice') })
    const m = items.find(i => i.kind === 'message' && i.id === first); if (m) { m.say = faulty(s, 'twice') ? `The request arrives twice. ${s === 4 ? 'The email service takes no keys, so two emails go out.' : 'Both copies carry the same key, so the provider acts once.'}` : said; if (m.kind === 'message' && said.includes('another')) m.tone = 'var(--bad)' }
    if (faulty(s, 'after')) { crash(`The effect has happened outside. Worker A stops before Balcony has recorded it.`); return false }
    if (faulty(s, 'lost')) { msg(to, who, reply, 'The work is done, and the reply is lost. Worker A hears nothing.', undefined, { lost: true }); msg(who, to, `${label}, again`, s === 4 ? 'Worker A asks again. The email service takes no keys, so a second email goes out.' : 'Worker A is still running and has the key. It asks again, and the provider returns its first answer.', () => { effect() }) }
    msg(to, who, reply, 'The answer arrives.')
    return record()
  }
  const reserve = (key: string) => () => { if (keys.has(key)) return 'The provider knows this key. It answers that £60 is already reserved.'; keys.add(key); w.reserved++; return w.reserved > 1 ? 'The provider has never seen this key, so it reserves another £60.' : 'The provider reserves £60 on Ana’s card.' }
  const take = () => { if (w.taken) return 'The provider knows this request. It answers that the £60 is already taken.'; w.taken = 1; w.reserved--; return 'The provider takes the £60 that was reserved.' }

  const work = (): boolean => {
    if (w.state === 'nothing' && !inside(0, 'hold 14C', 'The seat is held for purchase P-7731.', () => { if (w.state === 'nothing') { w.state = 'held'; w.seat = 'held' } }, 'held')) return false
    if (w.state === 'held') msg(who, 'db', 'save key', 'The purchase is now “authorizing”, and the key for the payment request is saved.', () => { w.state = 'authorizing' })
    if (w.state === 'authorizing') {
      const key = who === 'a' || reuse ? 'P-7731-auth-1' : 'made by worker B'
      if (!outside(1, 'pay', who === 'a' ? 'reserve £60' : reuse ? 'reserve £60, same key' : 'reserve £60, new key', 'reserved', reserve(key), () => { msg(who, 'db', 'record', 'Balcony records that £60 is reserved.', () => { w.state = 'reserved' }); return true })) return false
    }
    if (w.state === 'reserved' && !inside(2, 'mark 14C sold', 'The seat is sold to Ana and her ticket exists, in one transaction.', () => { if (w.state === 'reserved') { w.state = 'sold'; w.seat = 'sold' } }, 'sold')) return false
    if (w.state === 'sold' && !outside(3, 'pay', 'take £60', 'taken', take, () => { msg(who, 'db', 'record', 'Balcony records the payment and saves the email job, in one transaction.', () => { w.state = 'paid' }); return true })) return false
    if (w.state === 'paid') return outside(4, 'mail', 'send', 'accepted', () => { w.emails++; return w.emails > 1 ? 'Nobody recorded the first email, so a second one goes out.' : 'The confirmation is sent.' }, () => { msg(who, 'db', 'record', 'The email job is marked as done.', () => { w.state = 'done' }); return true })
    return true
  }
  if (!work() && resume) {
    startB = t; who = 'b'; if ((w.state as State) !== 'nothing') { items.push({ kind: 'event', id: 'b', lane: 'b', at: t, mark: 'ring', label: `finds “${w.state}”`, say: `Worker A’s claim on the job runs out. Worker B takes over and reads how far the purchase has come: “${w.state}”.` }); t += 1.2; work() }
    else { items.push({ kind: 'event', id: 'b', lane: 'b', at: t, mark: 'ring', label: 'finds no purchase', say: 'Nothing was saved, so there is nothing for worker B to continue. Ana sees an error and can try again.' }); t += 1 }
  }
  t += .6
  if (w.seat === 'held') w.seat = 'free'
  const ticket = w.seat === 'sold', out: Outcome = { p1: true, p2: w.reserved + w.taken <= (ticket ? 1 : 0), p3: !(ticket && !w.taken), ok: true, emails: w.emails, ticket }
  out.ok = out.p1 && out.p2 && out.p3; note(t, !out.p2)
  const verdict = out.ok ? 'All three promises hold.' : !out.p2 ? `P2 is broken: £60 is still reserved on Ana’s card ${ticket ? 'beside the £60 she paid' : 'and she has no ticket'}.` : 'P3 is broken: Ana has a valid ticket and has paid nothing.'
  items.push({ kind: 'event', id: 'end', lane: 'db', at: t, mark: 'diamond', label: '15 min later', tone: out.ok ? 'var(--good)' : 'var(--bad)', say: `Fifteen minutes later the checks compare Balcony’s tables with the provider’s list. ${verdict}` })
  facts[facts.length - 1].settled = true
  const lanes: Lane[] = [{ id: 'a', name: 'Worker A' }, startB !== null ? { id: 'b', name: 'Worker B', start: startB } : { id: 'b', name: 'Worker B', start: Infinity, state: [crashedAt !== null ? 'switched off' : 'not needed'] }, { id: 'db', name: brief ? 'Orders DB' : 'Orders database', state: ['no purchase', '14C free'] }, { id: 'pay', name: brief ? 'Provider' : 'Payment provider', state: [`reserved: ${none}`, `taken: ${none}`] }, { id: 'mail', name: brief ? 'Email' : 'Email service', minor: true, state: ['sent: 0'] }]
  const run: Run = { label: `One purchase with a fault at step ${step + 1}`, lanes, items, end: t + .8 }
  return { run, facts, out, crashedAt: crashedAt as Time | null }
}
