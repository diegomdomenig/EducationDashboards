import type { ReactNode } from 'react'
import { rng } from '@/ui'
import { CORES, CROWD_CORES, DOOR_CORES, REQUESTS, SHARDS, USUAL, WRITES } from './design'

/** One small drawing per line of the design, 400 by 236. `k` is the number of steps that have happened. */
export type SceneProps = { k: number; alt: boolean }
const A = 'var(--s1)', B = 'var(--s2)', BAD = 'var(--bad)', GOOD = 'var(--good)'
const T = ({ x, y, c, s = 16, w = 500, a = 'start', children }: { x: number; y: number; c?: string; s?: number; w?: number; a?: 'start' | 'middle' | 'end'; children: ReactNode }) => <text x={x} y={y} textAnchor={a} style={{ fontSize: s, fontWeight: w, fill: c ?? 'var(--ink)' }}>{children}</text>
const Show = ({ when, children }: { when: boolean; children: ReactNode }) => <g className={`rv-show${when ? ' on' : ''}`} aria-hidden={!when}>{when && children}</g>
const tint = (c: string, p = 16) => `color-mix(in oklab, ${c} ${p}%, var(--surface))`
/** A thing with a name and something written in it */
function Store({ x, y = 22, w = 168, h = 96, name, value, c, db, off }: { x: number; y?: number; w?: number; h?: number; name: string; value: string; c?: string; db?: boolean; off?: boolean }) {
  const e = 9, f = c ? tint(c, 20) : 'var(--sunken)', l = c ?? 'var(--line-2)'
  return <g className="rv-store">{db ? <path d={`M${x} ${y + e}v${h - 2 * e}a${w / 2} ${e} 0 0 0 ${w} 0v${-(h - 2 * e)}a${w / 2} ${e} 0 0 0 ${-w} 0a${w / 2} ${e} 0 0 0 ${w} 0`} style={{ fill: f, stroke: l }} strokeWidth={2} /> : <rect x={x} y={y} width={w} height={h} rx={10} style={{ fill: f, stroke: l }} strokeWidth={2} strokeDasharray={off ? '5 5' : undefined} />}
    <T x={x + w / 2} y={y + h / 2 - 6 + (db ? 6 : 0)} a="middle" s={16} c="var(--ink-2)">{name}</T><T x={x + w / 2} y={y + h / 2 + 19 + (db ? 6 : 0)} a="middle" s={19} w={650}>{value}</T></g>
}
/** A paper ticket */
function Ticket({ x, y, who, c, seat = '14C', gone }: { x: number; y: number; who: string; c: string; seat?: string; gone?: boolean }) {
  const w = 138, h = 52, r = 7
  return <g style={{ opacity: gone ? .45 : 1 }}><path d={`M${x} ${y}h${w}v${h / 2 - r}a${r} ${r} 0 0 0 0 ${2 * r}v${h / 2 - r}h${-w}v${-(h / 2 - r)}a${r} ${r} 0 0 0 0 ${-2 * r}z`} style={{ fill: gone ? 'none' : tint(c, 40), stroke: c }} strokeWidth={gone ? 1.5 : 0} strokeDasharray="4 4" />
    <T x={x + 18} y={y + 34} s={23} w={700}>{seat}</T><T x={x + w - 18} y={y + 32} a="end" c="var(--ink-2)">{who}</T></g>
}
const Cross = ({ x, y, r = 9 }: { x: number; y: number; r?: number }) => <path d={`M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}`} stroke={BAD} strokeWidth={4} strokeLinecap="round" />
const Go = ({ d, c = 'var(--ink-3)', w = 2.5 }: { d: string; c?: string; w?: number }) => <path d={d} fill="none" style={{ stroke: c }} strokeWidth={w} strokeLinecap="round" />

function TwoBuyers({ k, alt }: SceneProps) {
  const X = [88, 140, 232, 290], stand = (k > 2 ? [X[2]] : []).concat(k > 3 && !alt ? [X[3]] : []), ends = [...stand, 398]
  const claimed = alt && k > 0
  return <><T x={2} y={31} w={650}>Ana</T><T x={2} y={141} w={650}>Ben</T><Go d="M50 26H398" c={A} /><Go d="M50 136H398" c={B} />
    <rect x={50} y={60} width={348} height={42} rx={7} fill="var(--sunken)" />
    {claimed && <rect x={X[0]} y={60} width={398 - X[0]} height={42} rx={7} style={{ fill: tint(A, 40) }} />}
    {stand.map((x, i) => !alt && <rect key={x} x={x} y={60} width={ends[i + 1] - x} height={42} style={{ fill: i ? tint(BAD, 50) : tint(A, 40) }} />)}
    {[0, 1, 2, 3].map(i => { const up = i % 2 === 0, y = up ? 26 : 136, no = alt && i % 2 === 1; return i === 3 && alt ? null : <Show key={i} when={k > i}><Go d={up ? `M${X[i]} 32V58` : `M${X[i]} 130V104`} c={no ? BAD : up ? A : B} /><circle cx={X[i]} cy={y} r={7} style={{ fill: i < 2 && !alt ? 'var(--surface)' : up ? A : B, stroke: up ? A : B }} strokeWidth={3} /><T x={X[i]} y={up ? 12 : 160} a="middle" s={16}>{alt ? ['claim if free', 'claim if free', 'order'][i] : i < 2 ? 'free?' : 'order'}</T></Show> })}
    <T x={claimed ? 58 : 60} y={86} s={16} c="var(--ink-2)">{claimed ? '' : 'free'}</T>
    {claimed && <T x={250} y={86} a="middle" s={16} w={600}>Ana’s</T>}
    {!alt && k === 3 && <T x={312} y={86} a="middle" s={16} w={600}>1 order</T>}{!alt && k > 3 && <><T x={261} y={86} a="middle" s={16} w={600}>1</T><T x={344} y={86} a="middle" s={16} w={600}>2 orders</T></>}
    <Show when={k > 2}><Ticket x={50} y={180} who="Ana" c={A} /></Show><Show when={k > 3}><Ticket x={214} y={180} who={alt ? 'taken' : 'Ben'} seat={alt ? '–' : '14C'} c={alt ? 'var(--ink-3)' : B} gone={alt} /></Show></>
}
function CacheTruth({ k, alt }: SceneProps) {
  return <><Store x={4} name="Cache" value={k < 2 ? '14C sold' : k === 2 ? 'empty' : '14C free'} c={k > 2 ? BAD : undefined} off={k === 2} /><Store x={228} name="Orders database" value="14C sold" db c={A} />
    <Show when={k > 3}><Go d={alt ? 'M312 166V124' : 'M88 166V124'} c={B} /><T x={alt ? 300 : 100} y={150} a={alt ? 'end' : 'start'} s={16}>{alt ? 'Ben tries to buy' : 'Ben asks, and buys'}</T></Show>
    <Ticket x={228} y={178} who="Ana" c={A} /><Show when={k > 3}><Ticket x={19} y={178} who={alt ? 'refused' : 'Ben'} seat={alt ? '–' : '14C'} c={alt ? 'var(--ink-3)' : B} gone={alt} /></Show></>
}
function Money({ k, alt }: SceneProps) {
  const row = (y: number, who: string, c: string, seat: string, paid: number, held: boolean, end: ReactNode, tick: boolean) => <><Ticket x={0} y={y} who={who} seat={tick ? seat : '–'} c={tick ? c : 'var(--ink-3)'} gone={!tick} />
    <rect x={156} y={y} width={130} height={52} rx={6} fill="var(--sunken)" />{Array.from({ length: paid }, (_, i) => <g key={i}><rect x={158 + i * 64} y={y + 2} width={62} height={48} rx={5} style={{ fill: held ? 'var(--surface)' : i ? tint(BAD, 55) : tint(GOOD, 45), stroke: held ? GOOD : 'none' }} strokeWidth={2} strokeDasharray="5 4" /><T x={189 + i * 64} y={y + 32} a="middle" s={17} w={650}>£60</T></g>)}
    {end}</>
  const a = k === 0 ? 0 : alt || k === 1 ? 1 : 2, done = k > 3
  return <><T x={0} y={18} s={16} c="var(--ink-2)">Ticket</T><T x={156} y={18} s={16} c="var(--ink-2)">{alt && !done ? 'Reserved' : 'Charged'}</T>
    {row(34, 'Ana', A, '14C', a, alt && !done, <T x={300} y={67} s={22} w={680} c={a > 1 ? BAD : undefined}>{done || a > 1 ? `£${a * 60}` : ''}</T>, !alt || done)}
    {row(132, 'Ben', B, '15A', 0, false, k > 2 && <><T x={221} y={164} a="middle" s={16} c="var(--ink-2)">refused</T><T x={300} y={165} s={22} w={680} c={alt ? undefined : BAD}>£0</T></>, !alt)}
    <Show when={k > 1 && !(alt && k < 2)}><T x={0} y={110} s={16} c="var(--ink-2)">{alt ? 'Two requests, one key, one effect' : 'Two requests, two charges'}</T></Show>
    <Show when={k > 2}><T x={0} y={208} s={16} c="var(--ink-2)">{alt ? 'Cancelled: no ticket, no money' : 'The order came first, so the ticket is valid'}</T></Show></>
}
function Tree({ k, alt }: SceneProps) {
  const counts = alt ? [1, 1, 1, 3] : [1, 3, 9, 27], X = [14, 118, 222, 318], y = (l: number, i: number) => 34 + 196 * (i + .5) / counts[l], n = Math.min(3, k)
  return <>{['Click', 'Browser', 'Server', 'Library'].map((s, l) => <T key={s} x={l ? X[l] : 0} y={14} a={l ? 'middle' : 'start'} s={16} c="var(--ink-2)">{s}</T>)}
    {[1, 2, 3].map(l => <g key={l} className={`rv-show${n >= l ? ' on' : ''}`}>{Array.from({ length: counts[l] }, (_, i) => { const p = Math.floor(i * counts[l - 1] / counts[l]); return <path key={i} d={`M${X[l - 1]} ${y(l - 1, p)}C${X[l - 1] + 50} ${y(l - 1, p)} ${X[l] - 50} ${y(l, i)} ${X[l]} ${y(l, i)}`} fill="none" stroke="var(--warn)" strokeWidth={[0, 3, 2.2, 1.6][l]} opacity={.75} /> })}{Array.from({ length: counts[l] }, (_, i) => <circle key={i} cx={X[l]} cy={y(l, i)} r={[0, 6, 4.5, 3.2][l]} fill="var(--warn)" />)}</g>)}
    <circle cx={X[0]} cy={y(0, 0)} r={8} fill="var(--ink)" /><T x={398} y={138} a="end" s={34} w={700}>{counts[n]}</T><T x={398} y={158} a="end" s={16} c="var(--ink-2)">{counts[n] > 1 ? 'calls' : 'call'}</T></>
}
function Drift({ k, alt }: SceneProps) {
  const late = k > 2
  return <><Store x={4} w={160} name="Orders database" value={k ? 'sold out' : '1 seat left'} db c={k ? A : undefined} /><Store x={236} w={160} name="Search index" value={alt && late ? 'sold out' : '1 seat left'} c={late ? alt ? A : BAD : undefined} />
    {alt && k > 0 && <g><rect x={48} y={132} width={72} height={28} rx={5} style={{ fill: late ? 'var(--surface)' : tint(A, 40), stroke: A }} strokeWidth={1.5} /><T x={84} y={151} a="middle" s={16}>{late ? 'sent' : 'note'}</T></g>}
    <Go d={alt ? 'M122 146H316V122' : 'M168 70H232'} c={alt && late ? A : 'var(--line-2)'} />{k > 1 && !(alt && late) && <Cross x={alt ? 218 : 200} y={alt ? 146 : 70} />}
    <T x={2} y={204} s={17} w={600}>{late ? alt ? 'A moment later, they agree' : 'An hour later, they still disagree' : ' '}</T></>
}
function Shards({ k, alt }: SceneProps) {
  const full = 396, real = full * WRITES / REQUESTS, c = 13.5
  if (alt) return <><Store x={110} y={26} w={180} h={110} name="Orders database" value={`${WRITES} writes/s`} db c={A} /><Show when={k > 2}><Ticket x={50} y={178} who="Ana" c={A} /><Ticket x={212} y={178} who="refused" seat="–" c="var(--ink-3)" gone /><Go d="M119 174L150 142" c={A} /><Go d="M281 174L250 142" c={B} /></Show></>
  return <><T x={0} y={14} s={16} c="var(--ink-2)">What the design counts: {(Math.round(REQUESTS / 1000)).toLocaleString('en-US')},000 a second</T><rect x={0} y={22} width={full} height={20} rx={4} fill="var(--neutral)" />
    <Show when={k > 1}><T x={0} y={66} s={16}>Row writes for orders: {WRITES} a second</T><rect x={0} y={74} width={real} height={20} rx={1} fill="var(--accent)" /></Show>
    <Show when={k > 2}>{Array.from({ length: SHARDS * SHARDS }, (_, i) => { const r = Math.floor(i / SHARDS), q = i % SHARDS; return <rect key={i} x={74 + q * c} y={126 + r * c} width={c - 2} height={c - 2} rx={2} fill={r === q ? 'var(--accent)' : 'color-mix(in oklab, var(--bad) 42%, var(--surface))'} /> })}
      <T x={128} y={118} a="middle" s={16} c="var(--ink-2)">Ben’s shard, 1 to 8</T><T x={66} y={174} a="end" s={16} c="var(--ink-2)">Ana’s</T><T x={66} y={192} a="end" s={16} c="var(--ink-2)">shard</T>
      <T x={204} y={164} s={28} w={700}>{SHARDS - 1} in {SHARDS}</T><T x={204} y={186} s={16}>on different shards,</T><T x={204} y={204} s={16}>nothing compares them</T></Show></>
}
function Broker({ k, alt }: SceneProps) {
  const down = !alt && k > 1
  return <><rect x={2} y={12} width={396} height={148} rx={12} fill="none" stroke="var(--line-2)" strokeWidth={1.5} /><T x={200} y={34} a="middle" s={16} c="var(--ink-2)">Main program</T>
    <Store x={18} y={50} w={112} h={84} name="Module" value="Checkout" c={A} /><Store x={270} y={50} w={112} h={84} name="Module" value="Ticketing" c={A} />
    {alt ? <Go d="M134 92H266" c={k ? A : 'var(--line-2)'} w={3.5} /> : <><Go d="M74 138V200H142M258 200H326V138" c={down ? 'var(--line-2)' : 'var(--ink-3)'} /><Store x={144} y={174} w={112} h={56} name="Broker" value={down ? 'stopped' : 'running'} c={down ? BAD : 'var(--warn)'} /></>}
    {alt && k > 0 && <T x={200} y={82} a="middle" s={16}>a call</T>}<Show when={alt ? k > 1 : k > 2}><T x={alt ? 2 : 394} y={alt ? 200 : 224} a={alt ? 'start' : 'end'} s={alt ? 17 : 15} w={600} c={alt ? undefined : BAD}>{alt ? 'Ticket made' : 'No tickets'}</T></Show></>
}
const N = 12, ORDER = (() => { const r = rng(19), a = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } const b = a.indexOf(7); [a[0], a[b]] = [a[b], a[0]]; return a })()
function Draw({ k, alt }: SceneProps) {
  const x0 = (i: number) => i ? 92 + i * 26 : 30, x1 = (i: number) => 20 + i * 33, place = (i: number) => alt ? i : ORDER[i]
  return <><T x={384} y={16} a="end" s={16} c="var(--ink-2)">Order of arrival</T><T x={0} y={228} s={16} c="var(--ink-2)">Place in the line, first on the left</T>
    <path d="M44 42H105" stroke="var(--ink-3)" strokeWidth={1.5} /><T x={74} y={34} a="middle" s={16}>200 ms</T>
    {Array.from({ length: N }, (_, i) => { const bot = !i, c = bot ? 'var(--bad)' : 'var(--neutral)'; return <g key={i}>{k > 1 && <path d={`M${x0(i)} 52C${x0(i)} 120 ${x1(place(i))} 110 ${x1(place(i))} 176`} fill="none" stroke={c} strokeWidth={bot ? 3.5 : 1.5} opacity={bot ? 1 : .6} />}<Dot x={x0(i)} y={42} bot={bot} />{k > 1 && <Dot x={x1(place(i))} y={188} bot={bot} />}</g> })}
    <T x={30} y={23} a="middle" s={16} w={600}>bot</T></>
}
const Dot = ({ x, y, bot }: { x: number; y: number; bot: boolean }) => bot ? <rect x={x - 9} y={y - 9} width={18} height={18} rx={3} fill="var(--bad)" /> : <circle cx={x} cy={y} r={8} fill="var(--neutral)" />
function Door({ k, alt }: SceneProps) {
  const s = 396 / 2400, more = alt ? CROWD_CORES : DOOR_CORES, over = k > 1 && alt
  return <><T x={0} y={34} s={16} c="var(--ink-2)">Busy processor cores</T><rect x={0} y={78} width={USUAL * s - 1} height={46} rx={3} fill="var(--neutral)" /><Show when={k > 1}><rect x={USUAL * s + 1} y={78} width={more * s} height={46} rx={3} fill={alt ? 'var(--bad)' : 'var(--accent)'} /></Show>
    <T x={0} y={146} s={16}>usual {USUAL}</T>{k > 1 && <T x={alt ? USUAL * s + 62 : USUAL * s + 5} y={146} s={16}>crowd {alt ? 'about ' : ''}{Math.round(more).toLocaleString('en-US')}</T>}
    <path d={`M${CORES * s} 58V127`} stroke="var(--ink)" strokeWidth={2} /><T x={CORES * s + 7} y={64} s={16} w={600}>all there are: {CORES}</T>
    <Show when={k > 2}><T x={0} y={186} s={28} w={700} c={over ? BAD : undefined}>{Math.round((USUAL + more) / CORES * 100)}%</T><T x={88} y={185} c="var(--ink-2)">of the cores to count on</T></Show>
    {!alt && <Show when={k > 3}>{['purchases', 'browsing', 'activity records'].map((n, i) => <g key={n}><rect x={i * 126 + 1} y={202} width={i > 1 ? 142 : 122} height={32} rx={5} style={{ fill: i > 1 ? 'none' : tint(GOOD, i ? 18 : 40), stroke: i > 1 ? BAD : 'none' }} strokeWidth={1.5} strokeDasharray="5 4" /><T x={i * 126 + (i > 1 ? 72 : 62)} y={223} a="middle" c={i > 1 ? 'var(--ink-2)' : undefined}>{n}</T></g>)}</Show>}</>
}
function Region({ k, alt }: SceneProps) {
  if (alt) return <>{[0, 1].map(i => <g key={i}><rect x={i * 214 + 2} y={6} width={182} height={154} rx={12} fill="none" stroke="var(--line-2)" strokeWidth={1.5} /><T x={i * 214 + 93} y={30} a="middle" s={16} c="var(--ink-2)">Region {i + 1}</T><Store x={i * 214 + 18} y={44} w={150} h={98} name="Orders database" value={k > 1 ? i ? '14C Ben’s' : '14C Ana’s' : '14C free'} db c={k > 1 ? i ? B : A : undefined} /></g>)}
    <Show when={k > 1}><Ticket x={24} y={180} who="Ana" c={A} /><Ticket x={238} y={180} who="Ben" c={B} /></Show></>
  const lost = k > 1
  return <><rect x={82} y={6} width={236} height={154} rx={12} style={{ fill: lost ? tint(BAD, 12) : 'none', stroke: lost ? BAD : 'var(--line-2)' }} strokeWidth={lost ? 2.5 : 1.5} strokeDasharray={lost ? '7 6' : undefined} /><T x={200} y={30} a="middle" s={16} c="var(--ink-2)">{lost ? 'The region, lost' : 'The region'}</T><Store x={125} y={44} w={150} h={98} name="Orders database" value="14C Ana’s" db c={A} />
    <Ticket x={82} y={180} who="Ana" c={A} />{lost && <T x={238} y={212} s={17} w={600}>Sale stopped</T>}</>
}
const REACH = ['Main program', 'Orders database', 'Posters and files', 'Event log', 'Backups']
function Key({ k, alt }: SceneProps) {
  return <><circle cx={46} cy={112} r={25} fill="none" stroke="var(--warn)" strokeWidth={9} /><path d="M72 112H134M112 112v17M129 112v20" stroke="var(--warn)" strokeWidth={9} fill="none" /><T x={0} y={176} s={16} c="var(--ink-2)">{alt ? 'key for this release' : 'the team’s key'}</T>
    {REACH.map((n, i) => { const on = i === 0 ? k > 0 : !alt && k > 1, hit = !alt && k > 2 && (i === 1 || i === 4), no = alt && k > 2 && i === 1, y = 6 + i * 46; return <g key={n}><Go d={`M140 112C166 112 154 ${y + 18} 174 ${y + 18}`} c={on ? i ? BAD : 'var(--ink-3)' : 'transparent'} w={on ? 2.5 : 1.5} />
      <rect x={176} y={y} width={222} height={37} rx={7} style={{ fill: hit ? tint(BAD, 45) : on ? i ? tint(BAD, 14) : tint(GOOD, 18) : 'var(--sunken)' }} /><T x={188} y={y + 24} w={550} c={on || no ? undefined : 'var(--ink-2)'}>{n}</T>{(hit || no) && <T x={388} y={y + 24} a="end" s={16} w={650}>{hit ? 'gone' : 'refused'}</T>}</g> })}</>
}
function Restore({ k, alt }: SceneProps) {
  const x = 62
  return <><defs><linearGradient id="rv-fade"><stop offset="0" stopColor="var(--bad)" stopOpacity=".75" /><stop offset="1" stopColor="var(--bad)" stopOpacity="0" /></linearGradient></defs>
    <rect x={0} y={74} width={x - 2} height={48} rx={4} style={{ fill: tint(GOOD, 45) }} /><Show when={k > 0}><rect x={x} y={74} width={alt && k > 2 ? 236 : 336} height={48} style={{ fill: alt && k > 2 ? tint(BAD, 45) : 'url(#rv-fade)' }} /><path d={`M${x} 52V134`} stroke="var(--bad)" strokeWidth={3} /><T x={x + 8} y={62} w={600}>minute 3: orders deleted</T><T x={x + 12} y={103}>sales closed</T></Show>
    <T x={0} y={144} s={16} c="var(--ink-2)">selling</T>
    {alt ? <Show when={k > 2}><rect x={300} y={74} width={98} height={48} rx={4} style={{ fill: tint(GOOD, 45) }} /><T x={348} y={103} a="middle">selling</T><path d={`M${x} 164H298M${x} 158v12M298 158v12`} stroke="var(--ink)" strokeWidth={2} fill="none" /><T x={180} y={200} a="middle" s={27} w={700}>2 h 5 min</T></Show> : <Show when={k > 2}><T x={352} y={116} a="middle" s={54} w={700}>?</T></Show>}
    {alt && k === 2 && <T x={x} y={180} w={600}>The mistake could not reach the backup</T>}{!alt && k > 1 && <T x={x} y={180} s={17} w={600}>{k > 2 ? 'Two hours, two days or never' : 'Is there a backup?'}</T>}</>
}
export const SCENES: Record<number, (p: SceneProps) => ReactNode> = { 1: Draw, 2: Door, 3: CacheTruth, 4: TwoBuyers, 5: Money, 6: Tree, 7: Drift, 8: Shards, 9: Broker, 10: Region, 11: Key, 12: Restore }
