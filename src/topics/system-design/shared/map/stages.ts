/**
 * Balcony, stage by stage. All data, no drawing.
 * Stage 1 is the first map of the course (lesson 1.1); stage n is the end of Section n; 'agent' is stage 8 plus the refund agent of 9.5.
 * Coordinates are pixels at the widest view. A part never moves relative to the others; `STAGES[n].view` decides how much is in the picture.
 */
export type Stage = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'agent'
export type Rect = { x: number; y: number; w: number; h: number }
type By<T> = Partial<Record<number, T>>
export const rank = (s: Stage) => s === 'agent' ? 9 : s
const at = <T,>(by: T | By<T> | undefined, n: number): T | undefined => {
  if (by === undefined || typeof by !== 'object' || Array.isArray(by)) return by as T | undefined
  let v: T | undefined; for (let i = 1; i <= n; i++) if ((by as By<T>)[i] !== undefined) v = (by as By<T>)[i]
  return v
}

/** Something held inside a part. `store`: memory is lost on restart, disk is lost with the machine. */
export type Content = { id: string; label: string; store: 'memory' | 'disk'; /** drawn in the added colour */ added?: boolean; /** short form where space is tight */ short?: string }
/** One of several interchangeable machines of a part. Its full id is `part/id`. */
export type Copy = { id: string; name?: string; role?: string; building?: string; count?: number }

export type Kind = 'browser' | 'servers' | 'database' | 'balancer' | 'cache' | 'files' | 'cdn' | 'card' | 'mail' | 'collector' | 'shards' | 'coordinator' | 'workers' | 'relay' | 'log' | 'index' | 'reports' | 'queue' | 'backups' | 'release' | 'clock' | 'target' | 'key' | 'door' | 'partners' | 'service' | 'control' | 'laptop' | 'badge' | 'package' | 'loop' | 'record' | 'workspace' | 'gateway'

type PartDef = {
  id: string; name: string | By<string>; kind: Kind; from: number; until?: number
  /** drawn only when a lesson lists it in `extras` */
  extra?: boolean
  outside?: boolean
  box: [cx: number, cy: number, w: number, h: number]
  /** where the name stands in the wide drawing */
  label?: 'above' | 'below' | 'right' | 'left' | 'head'
  /** row and column (0-2) in the compact drawing, and columns covered */
  small: [row: number, col: number, span?: number]
  contents?: By<Content[]>; copies?: By<Copy[]>; count?: By<number>
}
const c = (id: string, label: string, store: Content['store'] = 'disk', short?: string): Content => ({ id, label, store, short })
const three = (f: (b: string, i: number) => Partial<Copy>): Copy[] => ['A', 'B', 'C'].map((b, i) => ({ id: String(i + 1), building: b, ...f(b, i) }))
const n123 = three((_, i) => ({ name: `N${i + 1}`, role: i ? 'follower' : 'leader' }))
const spread = three(() => ({}))
const base = [c('events', 'events'), c('seats', 'seats'), c('orders', 'orders'), c('accounts', 'accounts')]

const PARTS: PartDef[] = [
  // the buyer's path, left to right
  { id: 'browsers', name: 'Browsers', kind: 'browser', from: 1, outside: true, box: [46, 348, 78, 66], small: [0, 1] },
  { id: 'balancer', name: 'Balancer', kind: 'balancer', from: 3, box: [248, 348, 34, 204], label: 'head', small: [4, 0, 3], copies: { 6: spread } },
  { id: 'servers', name: { 1: 'Balcony server', 3: '6 servers', 4: '56 servers', 6: '84 servers', 7: 'Main program' }, kind: 'servers', from: 1, box: [372, 348, 176, 204], label: 'head', small: [5, 0, 3], count: { 1: 1, 3: 6, 4: 56, 6: 84 },
    contents: { 1: [c('sessions', 'logged-in sessions', 'memory'), c('requests', 'requests in progress', 'memory'), c('posters', 'uploaded posters')], 3: [c('requests', 'requests in progress', 'memory')], 7: [c('modules', 'five modules', 'disk')] }, copies: { 6: three(() => ({ count: 28 })) } },
  { id: 'cache', name: 'Cache', kind: 'cache', from: 3, box: [539, 348, 56, 160], label: 'head', small: [6, 0, 3], contents: { 3: [c('lookups', 'event details', 'memory')] }, copies: { 6: spread } },
  { id: 'db', name: { 1: 'Database', 7: 'Main database' }, kind: 'database', from: 1, box: [678, 348, 120, 204], label: 'head', small: [7, 0, 3], copies: { 4: n123 },
    contents: { 1: base, 2: [...base, c('constraints', 'constraints', 'disk'), c('indexes', 'indexes', 'disk'), c('log', 'the log', 'disk'), c('transactions', 'transactions', 'disk')], 3: base, 5: [...base, c('jobs', 'jobs table', 'disk', 'jobs'), c('outbox', 'outbox')], 7: [c('events', 'events'), c('venues', 'venues'), c('accounts', 'accounts')] } },
  { id: 'orders-db', name: 'Orders database', kind: 'database', from: 7, box: [816, 348, 116, 204], label: 'head', small: [8, 0, 3], copies: { 7: n123 },
    contents: { 7: [c('orders', 'orders'), c('seats', 'seats'), c('holds', 'holds'), c('keys', 'keys'), c('jobs', 'jobs table', 'disk', 'jobs'), c('outbox', 'outbox')], 9: [c('orders', 'orders'), c('seats', 'seats'), c('holds', 'holds'), c('keys', 'keys'), c('jobs', 'case queue', 'disk', 'cases'), c('outbox', 'outbox')] } },
  // outside, above
  { id: 'payment', name: 'Payment provider', kind: 'card', from: 2, outside: true, box: [446, 36, 78, 48], small: [15, 0] },
  { id: 'email', name: 'Email sender', kind: 'mail', from: 2, outside: true, box: [592, 36, 74, 48], small: [15, 1] },
  // upper row: files, releases, and the work after a reply
  { id: 'cdn', name: 'CDN', kind: 'cdn', from: 3, outside: true, box: [42, 163, 70, 44], label: 'above', small: [1, 0] },
  { id: 'files', name: 'Object storage', kind: 'files', from: 3, box: [262, 163, 78, 50], label: 'above', small: [2, 0], contents: { 3: [c('posters', 'posters and photos')] } },
  { id: 'release', name: 'Staged releases', kind: 'release', from: 6, box: [365, 163, 80, 50], label: 'above', small: [12, 1] },
  { id: 'coordinator', name: 'Coordinator', kind: 'coordinator', from: 5, box: [479, 163, 84, 50], label: 'above', small: [10, 0] },
  { id: 'workers', name: 'Workers', kind: 'workers', from: 5, box: [592, 163, 80, 50], label: 'above', small: [10, 1] },
  { id: 'backups', name: 'Backups', kind: 'backups', from: 6, box: [706, 163, 82, 50], label: 'above', small: [12, 0] },
  // the edge
  { id: 'waiting-room', name: 'Waiting room', kind: 'queue', from: 6, box: [158, 348, 84, 60], small: [2, 1] },
  { id: 'target', name: 'Target', kind: 'target', from: 6, box: [116, 272, 26, 26], label: 'right', small: [14, 1] },
  { id: 'time-limits', name: 'Time limits', kind: 'clock', from: 6, box: [418, 214, 22, 22], label: 'left', small: [14, 0] },
  { id: 'partners', name: 'Partner programs', kind: 'partners', from: 7, outside: true, box: [52, 446, 54, 40], small: [0, 2] },
  { id: 'public-api', name: 'Public API', kind: 'door', from: 7, box: [158, 446, 78, 40], small: [2, 2] },
  { id: 'rights', name: 'Narrow rights', kind: 'key', from: 7, box: [506, 482, 24, 24], label: 'right', small: [14, 2] },
  // lower rows: streams, copies and what reads them
  { id: 'collector', name: 'Activity collector', kind: 'collector', from: 4, box: [158, 540, 74, 52], small: [9, 1] },
  { id: 'activity', name: 'Activity store', kind: 'shards', from: 4, box: [277, 540, 104, 56], small: [9, 2], contents: { 4: [c('activity', 'seat-map activity')] } },
  { id: 'relay', name: 'Relay', kind: 'relay', from: 5, box: [678, 480, 22, 22], label: 'right', small: [9, 0] },
  { id: 'log', name: 'Event log', kind: 'log', from: 5, box: [641, 544, 208, 40], label: 'above', small: [11, 0, 2] },
  { id: 'search-service', name: 'Search service', kind: 'service', from: 7, box: [410, 540, 74, 48], small: [10, 2] },
  { id: 'search', name: 'Search index', kind: 'index', from: 5, box: [410, 654, 78, 54], small: [11, 2] },
  { id: 'reports', name: 'Reporting tables', kind: 'reports', from: 5, box: [560, 654, 82, 54], small: [12, 2] },
  // the refund agent
  { id: 'workspace', name: 'Workspace', kind: 'workspace', from: 9, box: [668, 654, 74, 54], small: [16, 0] },
  { id: 'run-record', name: 'Run record', kind: 'record', from: 9, box: [816, 654, 74, 54], small: [16, 2] },
  { id: 'loop', name: 'Loop', kind: 'loop', from: 9, box: [742, 654, 54, 54], small: [16, 1] },
  { id: 'gateway', name: 'Tool gateway', kind: 'gateway', from: 9, box: [816, 540, 78, 48], small: [13, 2] },
  // drawn on request only
  { id: 'control', name: 'Hosting account', kind: 'control', from: 6, extra: true, box: [816, 163, 80, 50], label: 'above', small: [13, 0] },
  { id: 'laptop', name: 'Engineer’s laptop', kind: 'laptop', from: 6, extra: true, outside: true, box: [46, 540, 66, 46], small: [18, 0] },
  { id: 'support', name: 'Support login', kind: 'badge', from: 6, extra: true, outside: true, box: [46, 654, 54, 50], small: [18, 1] },
  { id: 'library', name: 'Outside library', kind: 'package', from: 6, extra: true, outside: true, box: [310, 36, 56, 48], small: [18, 2] },
  { id: 'order-shards', name: '8 order shards', kind: 'shards', from: 7, extra: true, box: [816, 540, 92, 48], small: [17, 1] },
  { id: 'broker', name: 'Broker', kind: 'log', from: 7, extra: true, box: [742, 654, 100, 40], label: 'below', small: [17, 2] },
]

/** Stage 1 and 2 show two or three large machines. Their centres are the ones they keep. */
const EARLY: Record<string, PartDef['box']> = { browsers: [60, 348, 112, 92], servers: [372, 348, 236, 260], db: [678, 348, 186, 260], payment: [446, 108, 84, 50], email: [560, 108, 78, 50] }
const NARROW_DB: Record<number, PartDef['box']> = { 2: [690, 348, 210, 260] }

export type StageInfo = { stage: Stage; title: string; servers: number; load: string; note: string; view: Rect; wall: Rect; /** parts, contents and links that this stage added */ added: string[] }
const A = 'Stage A, launch: about 6 requests/s on average, 30/s at peak, 1,000 orders a day'
const C = 'Stage C, national: about 2,300 requests/s on average, 11,500/s at peak, 200,000 orders a day'
const P = C.replace('Stage C, national', 'Stage D, platform')
const info = (stage: Stage, title: string, servers: number, load: string, note: string, view: number[], wall: number[], added: string[]): StageInfo =>
  ({ stage, title, servers, load, note, view: { x: view[0], y: view[1], w: view[2], h: view[3] }, wall: { x: wall[0], y: wall[1], w: wall[2], h: wall[3] }, added })
const LATE = [96, 98, 800, 628]
export const STAGES: StageInfo[] = [
  info(1, 'The first map', 1, A, 'One server, one database.', [-4, 144, 800, 362], [206, 164, 584, 336], []),
  info(2, 'After Section 2', 1, A, 'One server, one database holding everything, with indexes and transactions.', [-4, 74, 816, 434], [206, 164, 600, 336], ['payment', 'email', 'db.constraints', 'db.indexes', 'db.log', 'db.transactions']),
  info(3, 'After Section 3', 6, 'Stage B, growth: about 230 requests/s on average, 1,150/s at peak, 20,000 orders a day', 'Six servers behind a balancer, a cache, object storage and a CDN. Still one database.', [-2, 0, 764, 478], [96, 98, 660, 374], ['balancer', 'servers', 'cache', 'files', 'cdn']),
  info(4, 'After Section 4', 56, C, 'Orders on one leader with two followers, not sharded. The activity stream in its own sharded store.', [-2, 0, 764, 612], [96, 98, 660, 508], ['db/2', 'db/3', 'collector', 'activity']),
  info(5, 'After Section 5', 56, C, 'A jobs table and outbox, an event log that also keeps the search index current, reporting tables and a purchase workflow.', [-2, 0, 764, 732], [96, 98, 660, 628], ['db.jobs', 'db.outbox', 'coordinator', 'workers', 'relay', 'log', 'reports']),
  info(6, 'After Section 6', 84, C, 'Time limits, a waiting room, three buildings, backups, a target and staged releases.', [-2, 0, 764, 732], [96, 98, 660, 628], ['time-limits', 'waiting-room', 'building/A', 'building/B', 'building/C', 'backups', 'target', 'release']),
  info(7, 'After Section 7', 84, P, 'One main program with modules, two separate services, a public API, a database for the purchase, narrow rights.', [-2, 0, 902, 732], LATE, ['servers.modules', 'search-service', 'public-api', 'partners', 'orders-db', 'rights']),
  info(8, 'After Section 8', 84, P, 'No part changed. The on-sale is written down, tested and reviewed.', [-2, 0, 902, 732], LATE, []),
  info('agent', 'With the refund agent', 84, P, 'A case queue in the jobs table, a loop, a run record, a workspace and a gateway.', [-2, 0, 902, 732], LATE, ['orders-db.jobs', 'loop', 'run-record', 'workspace', 'gateway']),
]
export const stageInfo = (s: Stage) => STAGES[rank(s) - 1]

export type MapPart = { id: string; name: string; kind: Kind; outside: boolean; box: Rect; label: 'above' | 'below' | 'right' | 'left' | 'head'; small: [number, number, number]; contents: Content[]; copies: Copy[]; count: number; since: number }
/** The parts of a stage, in reading order. `extras` adds parts drawn only on request. */
export function partsAt(stage: Stage, extras: string[] = []): MapPart[] {
  const n = rank(stage)
  return PARTS.filter(p => (p.extra ? extras.includes(p.id) : p.from <= n) && n <= (p.until ?? 9)).map(p => {
    const [cx, cy, w, h] = (n === 2 && NARROW_DB[2] && p.id === 'db' ? NARROW_DB[2] : n <= 2 ? EARLY[p.id] : undefined) ?? p.box
    return { id: p.id, name: at(p.name, n)!, kind: p.kind, outside: !!p.outside, box: { x: cx - w / 2, y: cy - h / 2, w, h }, label: p.label ?? 'below', small: [p.small[0], p.small[1], p.small[2] ?? 1], contents: at(p.contents, n) ?? [], copies: at(p.copies, n) ?? [], count: at(p.count, n) ?? 1, since: p.from }
  })
}

/** `after`: work that happens once the buyer has the reply. */
export type MapLink = { id: string; from: string; to: string; name: string; path: [number, number][]; labelAt?: [number, number, ('start' | 'middle' | 'end')?]; after?: boolean; main?: boolean; /** the label stands on two lines */ stack?: boolean }
type LinkDef = MapLink & { since: number; until?: number }
const l = (id: string, since: number, name: string, path: [number, number][], o: Partial<LinkDef> = {}): LinkDef => { const [from, to] = id.split('>'); return { id, from, to: to.split(':')[0], since, name, path, ...o } }
const LINKS: LinkDef[] = [
  l('browsers>servers', 1, 'Requests from browsers', [[116, 348], [254, 348]], { until: 2, main: true, labelAt: [160, 336] }),
  l('servers>db', 1, 'Questions and orders to the database', [[490, 348], [585, 348]], { until: 2, main: true, labelAt: [538, 336] }),
  l('servers>payment', 2, 'Charges to the payment provider', [[446, 218], [446, 154]], { until: 2, labelAt: [454, 194, 'start'] }),
  l('servers>email', 2, 'Confirmation emails', [[490, 270], [560, 270], [560, 154]], { until: 2, after: true }),
  l('browsers>balancer', 3, 'Requests to the balancer', [[85, 348], [231, 348]], { main: true, labelAt: [160, 338] }),
  l('balancer>servers', 3, 'Requests to a server', [[265, 348], [284, 348]], { main: true }),
  l('cdn>browsers', 3, 'Images and stored pages to browsers', [[28, 189], [28, 315]], { labelAt: [41, 254, 'start'], stack: true }),
  l('files>cdn', 3, 'Images fetched once by the CDN', [[223, 163], [86, 163]], { labelAt: [157, 154] }),
  l('balancer>cdn', 3, 'Public pages fetched by the CDN', [[231, 290], [194, 290], [194, 222], [62, 222], [62, 193]], { labelAt: [150, 215] }),
  l('servers>files', 3, 'Uploads', [[293, 256], [293, 190]]),
  l('servers>cache', 3, 'Event lookups', [[460, 348], [511, 348]], { labelAt: [485, 338] }),
  l('cache>db', 3, 'Lookups the cache could not answer', [[567, 348], [618, 348]], { labelAt: [592, 338] }),
  l('servers>db', 3, 'Orders to the database leader', [[460, 257], [618, 257]], { until: 5, main: true, labelAt: [614, 251, 'end'] }),
  l('servers>db', 6, 'Orders to the database leader', [[455, 278], [486, 278], [486, 252], [592, 252], [592, 278], [618, 278]], { main: true, labelAt: [550, 241, 'start'] }),
  l('servers>db:reads', 4, 'Reads that may be a little old', [[618, 440], [460, 440]], { until: 5, labelAt: [539, 455] }),
  l('servers>db:reads', 6, 'Reads that may be a little old', [[618, 418], [592, 418], [592, 443], [486, 443], [486, 418], [466, 418]], { labelAt: [539, 464] }),
  l('servers>payment', 3, 'Charges to the payment provider', [[418, 256], [418, 84]], { until: 4, labelAt: [426, 130, 'start'] }),
  l('servers>email', 3, 'Confirmation emails', [[446, 246], [446, 214], [592, 214], [592, 90]], { until: 4, after: true }),
  l('browsers>collector', 4, 'Seat-map activity from browsers', [[12, 381], [12, 540], [121, 540]], { labelAt: [20, 532, 'start'], after: true }),
  l('collector>activity', 4, 'Activity records', [[195, 540], [225, 540]], { after: true }),
  l('servers>payment', 5, 'Charges to the payment provider', [[418, 256], [418, 84]], { main: true, labelAt: [412, 114, 'end'] }),
  l('servers>coordinator', 5, 'Purchases handed to the coordinator', [[448, 256], [448, 188]]),
  l('coordinator>payment', 5, 'Steps of a purchase at the payment provider', [[468, 118], [468, 90]]),
  l('db>workers', 5, 'Jobs', [[692, 246], [692, 212], [592, 212], [592, 188]], { until: 6, after: true, labelAt: [642, 206] }),
  l('orders-db>workers', 7, 'Jobs', [[758, 264], [748, 264], [748, 212], [592, 212], [592, 188]], { after: true, labelAt: [640, 206] }),
  l('workers>email', 5, 'Tickets and emails to send', [[592, 118], [592, 90]], { after: true }),
  l('db>relay', 5, 'Outbox entries', [[678, 450], [678, 469]], { until: 6, after: true }),
  l('orders-db>relay', 7, 'Outbox entries', [[784, 450], [784, 480], [736, 480]], { after: true }),
  l('relay>log', 5, 'Events', [[678, 491], [678, 524]], { after: true }),
  l('log>search', 5, 'Changes to searchable events', [[537, 540], [484, 540], [484, 654], [449, 654]], { until: 6, after: true }),
  l('log>search-service', 7, 'Changes to searchable events', [[537, 540], [447, 540]], { after: true }),
  l('log>reports', 5, 'Orders to add up', [[560, 564], [560, 627]], { after: true }),
  l('servers>search', 5, 'Searches', [[410, 440], [410, 627]], { until: 6 }),
  l('servers>search-service', 7, 'Searches', [[410, 440], [410, 516]]),
  l('search-service>search', 7, 'Lookups in the index', [[410, 584], [410, 627]]),
  l('db>backups', 6, 'Backups of the database', [[716, 246], [716, 188]], { after: true }),
  l('release>servers', 6, 'New versions, one building at a time', [[334, 188], [334, 214], [276, 214], [276, 416]], { after: true }),
  l('servers>orders-db', 7, 'Purchases', [[436, 440], [436, 460], [770, 460], [770, 450]], { main: true, labelAt: [590, 474] }),
  l('orders-db>backups', 7, 'Backups of the orders database', [[868, 246], [868, 200], [734, 200], [734, 188]], { after: true }),
  l('partners>public-api', 7, 'Requests from partner programs', [[79, 446], [119, 446]]),
  l('public-api>balancer', 7, 'Partner requests to the balancer', [[197, 446], [214, 446], [214, 378], [231, 378]]),
  l('gateway>orders-db', 9, 'Checked refunds and lookups', [[816, 516], [816, 450]]),
  l('loop>gateway', 9, 'Requested actions', [[752, 627], [752, 604], [800, 604], [800, 588]]),
  l('orders-db>loop', 9, 'Cases to work on', [[874, 430], [886, 430], [886, 714], [742, 714], [742, 704]], { after: true }),
  l('loop>run-record', 9, 'Every decision and result', [[769, 654], [779, 654]]),
  l('loop>workspace', 9, 'Code to run', [[715, 654], [705, 654]]),
]
export function linksAt(stage: Stage, ids: Set<string>): MapLink[] {
  const n = rank(stage), out = new Map<string, MapLink>()
  for (const k of LINKS) if (k.since <= n && n <= (k.until ?? 9) && ids.has(k.from) && ids.has(k.to)) out.set(k.id, k)
  return [...out.values()]
}

/** The five parts of the main program from Section 7 on. */
export const MODULES = ['Finding events', 'Seats and orders', 'Money', 'Payments', 'Messages']

/** Every id that can be selected, broken or highlighted at a stage. */
export function idsAt(stage: Stage, extras: string[] = []) {
  const parts = partsAt(stage, extras)
  return { parts: parts.map(p => p.id), copies: parts.flatMap(p => p.copies.map(k => `${p.id}/${k.id}`)), contents: parts.flatMap(p => p.contents.map(k => `${p.id}.${k.id}`)), links: linksAt(stage, new Set(parts.map(p => p.id))).map(k => k.id), buildings: rank(stage) >= 4 ? ['building/A', 'building/B', 'building/C'] : [] }
}
