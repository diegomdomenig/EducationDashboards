import type { Level } from './reach'
/** Lanes for the arrows on the wide map, in the map's own coordinates, so that no arrow runs through a part or a name. */
type P = [number, number]
const U = 206, L = 475, V = 482 // the lane above the machines, the one below them, and the way between the two
const OUT_U: Record<string, P[]> = { servers: [[446, 250], [446, U]], control: [[836, 188], [836, U]], release: [[367, 191], [367, U]], laptop: [[82, 540], [108, 540], [108, U]] }
const OUT_L: Record<string, P[]> = { servers: [[446, 452], [446, L]], collector: [[160, 506], [160, L]], 'search-service': [[412, 508], [412, L]], support: [[76, 654], [108, 654], [108, L]] }
const IN_U: Record<string, P[]> = { files: [[264, U], [264, 191]], release: [[367, U], [367, 191]], servers: [[430, U], [430, 247]], control: [[800, U], [800, 191]], db: [[598, U], [598, 270], [615, 270]], 'orders-db': [[748, U], [748, 270], [755, 270]] }
const IN_L: Record<string, P[]> = { collector: [[160, L], [160, 506]], activity: [[280, L], [280, 504]], 'search-service': [[412, L], [412, 508]], log: [[660, L], [660, 521]], search: [[490, L], [490, 640], [457, 640]], db: [[598, L], [598, 425], [615, 425]], 'orders-db': [[748, L], [748, 425], [755, 425]] }
const LIB: P[] = [[341, 36], [372, 36], [372, 86], [404, 86], [404, 116], [430, 116]]
const OWN: Record<string, P[]> = {
  'laptop>control': [[82, 540], [108, 540], [108, 709], [885, 709], [885, 160], [865, 160]],
  'library>servers': [...LIB, [430, 247]], 'library>release': [...LIB, [430, 160], [414, 160]],
  'servers>payment': [[446, 250], [446, 112], [520, 112], [520, 36], [489, 36]], 'servers>email': [[446, 250], [446, 112], [520, 112], [520, 36], [551, 36]],
  'servers>cache': [[468, 290], [508, 290]], 'control>cache': [[836, 188], [836, U], [V, U], [V, 290], [508, 290]],
  'control>backups': [[774, 160], [756, 160]], 'collector>activity': [[203, 538], [222, 538]],
  'search-service>log': [[455, 538], [534, 538]], 'search-service>search': [[412, 588], [412, 619]],
}
export function routeOf(from: string, to: string): P[] {
  const own = OWN[`${from}>${to}`]; if (own) return own
  if (OUT_U[from] && IN_U[to]) return [...OUT_U[from], ...IN_U[to]]
  if (OUT_L[from] && IN_L[to]) return [...OUT_L[from], ...IN_L[to]]
  if (OUT_U[from] && IN_L[to]) return [...OUT_U[from], [V, U], [V, L], ...IN_L[to]]
  return []
}
/** Good places for the number of a step, on the way out of each part. */
const MARK: Record<string, P[]> = { laptop: [[108, 620], [108, 380]], library: [[372, 62]], support: [[108, 620]], control: [[680, U]], servers: [[446, 160], [640, U]], release: [[V, 320]], 'search-service': [[540, L]] }
/** The first good place that lies on one of the drawn arrows, or else the middle of the longest stretch, or just beside a short arrow. */
export function markAt(from: string, to: string[]): P {
  const legs = to.flatMap(t => { const p = routeOf(from, t); return p.slice(1).map((q, i) => [p[i], q] as const) }), size = ([a, b]: readonly [P, P]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
  const on = (MARK[from] ?? []).find(([x, y]) => legs.some(([a, b]) => (a[0] === x && b[0] === x && (a[1] - y) * (b[1] - y) < 0) || (a[1] === y && b[1] === y && (a[0] - x) * (b[0] - x) < 0)))
  if (on) return on
  const leg = legs.reduce((m, l) => size(l) > size(m) ? l : m), x = (leg[0][0] + leg[1][0]) / 2, y = (leg[0][1] + leg[1][1]) / 2
  return size(leg) > 50 ? [x, y] : [x, y + 19]
}
export const DRAWN = (id: string, level: Level) => level === 'captured' || ['payment', 'email', 'backups'].includes(id)
