/** One illustrative year at Balcony. A card strikes every copy that has a certain property; a purchase needs one unstruck copy of each part, and two of the three database machines. */
export type Share = 'release' | 'settings' | 'date' | 'provider'
export type Part = 'balancer' | 'servers' | 'cache' | 'db' | 'payment'
export const PARTS: Part[] = ['balancer', 'servers', 'cache', 'db', 'payment']
export type Card = { id: string; month: string; name: string; /** minutes until the repair */ repair: number; part?: Part; share?: Share; tag: string }
export const CARDS: Card[] = [
  { id: 'disk', month: 'Jan', name: 'A disk fails', repair: 240, tag: 'disk failed' },
  { id: 'release', month: 'Mar', name: 'A bad new version', repair: 40, part: 'servers', share: 'release', tag: 'bad version' },
  { id: 'server', month: 'Apr', name: 'A server dies', repair: 180, tag: 'one lost' },
  { id: 'building', month: 'Jun', name: 'A loses power', repair: 30, tag: 'no power' },
  { id: 'settings', month: 'Jul', name: 'A wrong setting', repair: 25, part: 'servers', share: 'settings', tag: 'wrong setting' },
  { id: 'provider', month: 'Sep', name: 'Provider P is down', repair: 60, part: 'payment', share: 'provider', tag: 'down' },
  { id: 'date', month: 'Nov', name: 'Certificate ends', repair: 90, part: 'balancer', share: 'date', tag: 'expired' },
  { id: 'control', month: 'Dec', name: 'Control system down', repair: 120, tag: 'down' },
]
export const VALUES: Record<Share, [string, string, string]> = { release: ['Mon', 'Tue', 'Wed'], settings: ['Mon', 'Tue', 'Wed'], date: ['3 Nov', '3 Mar', '3 Jul'], provider: ['P', 'Q', 'R'] }
export type Setup = { copies: number; differ: Record<Share, boolean> }
export const valueOf = (s: Setup, share: Share, copy: number) => VALUES[share][s.differ[share] ? copy : 0]

/** Copies that a card stops. */
export function struck(card: Card, s: Setup): Partial<Record<Part, number[]>> {
  if (card.id === 'building') return { balancer: [0], servers: [0], cache: [0], db: [0] }
  if (card.id === 'disk') return { db: [1] }
  if (!card.part || !card.share) return {}
  const first = VALUES[card.share][0], hit = Array.from({ length: s.copies }, (_, i) => i).filter(i => valueOf(s, card.share!, i) === first)
  return { [card.part]: hit }
}
export const stops = (card: Card, s: Setup) => { const hit = struck(card, s); return PARTS.some(p => (hit[p]?.length ?? 0) >= (p === 'db' ? 2 : s.copies)) }
/** Minutes of lost sales: the whole repair if a part has no copy left, otherwise only the switch. */
export function minutes(card: Card, s: Setup): number {
  if (stops(card, s)) return card.repair
  if (card.id === 'building') return 1 // a new database leader
  if (card.id === 'release' || card.id === 'settings' || card.id === 'date') return 5 / s.copies // five minutes in which one copy's share of purchases fails, until a check removes it
  if (card.id === 'provider') return 2 // until calls go to the second provider
  return 0
}
export const total = (s: Setup) => CARDS.reduce((a, c) => a + minutes(c, s), 0)
/** Five independent pairs of parts that are each down 0.1% of the time, in minutes a year. */
export const PROMISED = (1 - (1 - 1e-6) ** 5) * 365 * 1440
