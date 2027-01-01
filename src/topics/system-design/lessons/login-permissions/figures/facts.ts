/** The facts of the relationship graph, and the search that answers "may this caller do this to this order?". */
export type Who = 'mina' | 'olu' | 'agent' | 'dev' | 'ben' | 'ana'
export type Action = 'view' | 'scan' | 'refund'
export type Order = '1001' | '1002' | '1003'
export type Role = 'administrator' | 'manager' | 'door staff'
export type Fact = { id: string; a: string; b: string; label: string; words: string; role?: Role }

export const NAME: Record<string, string> = { mina: 'Mina', olu: 'Olu', agent: 'The refund agent', dev: 'Dev', ben: 'Ben', ana: 'Ana', blue: 'Blue Door', owl: 'Night Owl', harbour: 'Harbour Hall', varley: 'Varley Hall', folk: 'Sunday Folk', friday: 'Friday’s show' }
export const FACTS: Fact[] = [
  { id: 'acts', a: 'agent', b: 'olu', label: 'acts for', words: 'The agent acts for Olu' },
  { id: 'grant', a: 'agent', b: 'folk', label: 'may refund', words: 'Olu has handed the agent refunds for Sunday Folk' },
  { id: 'olu', a: 'olu', b: 'blue', label: 'administers', words: 'Olu is administrator of Blue Door', role: 'administrator' },
  { id: 'dev', a: 'dev', b: 'harbour', label: 'door staff at', words: 'Dev is door staff at Harbour Hall', role: 'door staff' },
  { id: 'mina', a: 'mina', b: 'varley', label: 'manager of', words: 'Mina is manager of Varley Hall', role: 'manager' },
  { id: 'folk-by', a: 'folk', b: 'blue', label: 'by', words: 'Sunday Folk is by Blue Door' },
  { id: 'folk-at', a: 'folk', b: 'harbour', label: 'at', words: 'Sunday Folk is at Harbour Hall' },
  { id: 'fri-at', a: 'friday', b: 'varley', label: 'at', words: 'Friday’s show is at Varley Hall' },
  { id: 'fri-by', a: 'friday', b: 'owl', label: 'by', words: 'Friday’s show is by Night Owl' },
  { id: '1002-for', a: '1002', b: 'folk', label: 'for', words: 'Order 1002 is for Sunday Folk' },
  { id: '1003-for', a: '1003', b: 'friday', label: 'for', words: 'Order 1003 is for Friday’s show' },
  { id: '1001-for', a: '1001', b: 'friday', label: 'for', words: 'Order 1001 is for Friday’s show' },
  { id: '1002-buyer', a: 'ben', b: '1002', label: 'bought', words: 'Ben bought order 1002' },
  { id: '1003-buyer', a: 'ben', b: '1003', label: 'bought', words: 'Ben bought order 1003' },
  { id: '1001-buyer', a: 'ana', b: '1001', label: 'bought', words: 'Ana bought order 1001' },
]
const MAY: Record<Role | 'buyer', Action[]> = { administrator: ['view', 'refund'], manager: ['view', 'scan', 'refund'], 'door staff': ['scan'], buyer: ['view'] }
const PLURAL: Record<Role | 'buyer', string> = { administrator: 'Administrators', manager: 'Managers', 'door staff': 'Door staff', buyer: 'Buyers' }

export type Answer = {
  yes: boolean
  /** the whole path, when it grants access */
  path: string[]
  /** facts followed from the caller, and from the order, when they do not grant it */
  caller: string[]; order: string[]
  /** facts that are there and do not grant the action, each with the reason in two or three words */
  blocked: Record<string, string>
  why: string
}

export function may(who: Who, action: Action, order: Order, gone: ReadonlySet<string> = new Set()): Answer {
  const facts = FACTS.filter(f => !gone.has(f.id)), from = (a: string) => facts.filter(f => f.a === a), say = (ids: string[]) => ids.map(i => FACTS.find(f => f.id === i)!.words + '.').join(' ')
  const show = from(order).find(f => f.id === `${order}-for`)
  const around = show ? from(show.b) : [], about = [...facts.filter(f => f.b === order), ...(show ? [show, ...around] : [])].map(f => f.id)

  if (who === 'agent') {
    const acts = from('agent').find(f => f.id === 'acts'), grant = from('agent').find(f => f.id === 'grant')
    const boss = may('olu', action, order, gone), covers = !!grant && !!show && show.b === 'folk', granted = covers && action === 'refund'
    const caller = [...(acts ? ['acts', ...boss.caller] : []), ...(grant && !covers ? ['grant'] : [])], idle: Record<string, string> = covers ? { grant: granted ? 'no effect' : `not ${action}` } : {}
    if (!acts) return { yes: false, path: [], caller, order: about, blocked: idle, why: 'The agent acts for nobody, so it has no rights of its own.' }
    if (boss.yes && granted) return { yes: true, path: ['acts', ...boss.path, 'grant'], caller: [], order: [], blocked: {}, why: 'Both conditions hold. Olu may refund this order, and she has handed refunds for this show to the agent.' }
    if (boss.yes) return { yes: false, path: [], caller, order: about, blocked: idle, why: grant ? `Olu may ${action} this order. What she handed to the agent covers refunds only.` : `Olu may ${action} this order, but she has handed nothing to the agent.` }
    return { yes: false, path: [], caller, order: about, blocked: { ...boss.blocked, ...idle }, why: granted ? 'Olu herself may not do this at present, so neither may her agent.' : 'Olu herself may not do this, and she has not handed it to the agent.' }
  }
  const own = from(who).find(f => f.b === order)
  if (own && action === 'view') return { yes: true, path: [own.id], caller: [], order: [], blocked: {}, why: `${say([own.id])} Buyers may view their own orders.` }
  const roles = from(who).filter(f => f.role)
  for (const r of roles) {
    const link = around.find(f => f.b === r.b)
    if (!link || !show) continue
    const path = [r.id, link.id, show.id]
    if (MAY[r.role!].includes(action)) return { yes: true, path, caller: [], order: [], blocked: {}, why: `${say(path)} ${PLURAL[r.role!]} may ${action}.` }
    return { yes: false, path: [], caller: [], order: about, blocked: { [r.id]: `not ${action}` }, why: `${say(path)} There is a path, but ${PLURAL[r.role!].toLowerCase()} may not ${action} orders.` }
  }
  const mine = from(who).map(f => f.id), last = own ? `${NAME[who]} bought this order, and buyers may only view.` : 'The two do not meet.'
  const info = show ? `Order ${order} is for ${NAME[show.b]}${around.map(f => `, ${f.label} ${NAME[f.b]}`).join('')}.` : `Nothing says which show order ${order} is for.`
  return { yes: false, path: [], caller: mine, order: about, blocked: own ? { [own.id]: `not ${action}` } : {}, why: own ? last : `${roles.length ? say(roles.map(r => r.id)) : mine.length ? `${NAME[who]} bought ${mine.length > 1 ? 'other orders' : 'another order'}.` : `Nothing connects ${NAME[who]} to anything.`} ${info} ${last}` }
}

/** The same question when only the kind of job is known. */
export function byRole(who: Who, action: Action, gone: ReadonlySet<string> = new Set()): { yes: boolean; fact?: string; why: string } {
  const facts = FACTS.filter(f => !gone.has(f.id)), person = who === 'agent' ? 'olu' : who
  const f = facts.find(x => x.a === person && x.role), role = f?.role ?? (person === 'ben' || person === 'ana' ? 'buyer' : undefined)
  if (who === 'agent' && !facts.some(x => x.id === 'acts')) return { yes: false, why: 'The agent acts for nobody.' }
  if (!role) return { yes: false, why: `${NAME[person]} has no role.` }
  const yes = MAY[role].includes(action) && (who !== 'agent' || action === 'refund')
  return { yes, fact: f?.id, why: `${PLURAL[role]} ${MAY[role].includes(action) ? 'may' : 'may not'} ${action} orders.${who === 'agent' ? ` The agent ${action === 'refund' ? 'is trusted with refunds' : 'is trusted with refunds only'}.` : ''} Which order, and where, was not asked.` }
}
