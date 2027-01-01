import { Arrow, Box, Diagram, useWidth } from '@/ui'

/** Stores are drawn as cylinders, people as a figure. Coordinates are shared by the opening drawing and the later one. */
function Store({ x, y, w, h, text, sub, active = true, tone }: { x: number; y: number; w: number; h: number; text: string; sub?: string; active?: boolean; tone?: string }) {
  const r = 8, fill = tone ? `color-mix(in oklab, ${tone} 13%, var(--surface))` : 'var(--sunken)', stroke = tone ?? 'var(--line-2)'
  return <g opacity={active ? 1 : .32}><path d={`M${x} ${y + r}v${h - 2 * r}a${w / 2} ${r} 0 0 0 ${w} 0v${2 * r - h}`} fill={fill} stroke={stroke} strokeWidth={1.25} /><ellipse cx={x + w / 2} cy={y + r} rx={w / 2} ry={r} fill={fill} stroke={stroke} strokeWidth={1.25} />
    <text x={x + w / 2} y={y + h / 2 + (sub ? 4 : 11)} textAnchor="middle" className="dt">{text}</text>{sub && <text x={x + w / 2} y={y + h / 2 + 22} textAnchor="middle" className="ds">{sub}</text>}</g>
}
function People({ x, y, text, active = true }: { x: number; y: number; text: string; active?: boolean }) {
  return <g opacity={active ? 1 : .32}>{[-17, 17, 0].map((d, i) => <g key={i} transform={`translate(${x + d} ${y + (i < 2 ? -4 : 0)})`}><circle cy={-15} r={7} className="person" /><path d="M-12 10a12 13 0 0 1 24 0z" className="person" /></g>)}<text x={x} y={y + 30} textAnchor="middle" className="dt">{text}</text></g>
}

const HIT = 'var(--accent)'
export type Mark = { hit?: string[]; on?: string[] }
/** With `hit`, those parts are coloured and everything not listed in `hit` or `on` steps back. */
const look = (m: Mark, id: string) => ({ tone: m.hit?.includes(id) ? HIT : undefined, active: !m.hit?.length || m.hit.includes(id) || !!m.on?.includes(id) })
const looks = (mark: Mark) => { const l = (id: string) => look(mark, id); return [l, (id: string) => ({ active: l(id).active, tone: l(id).tone ?? 'var(--ink-3)' })] as const }

/** The seven boxes. 860 × 330. */
function Programs({ mark = {} }: { mark?: Mark }) {
  const [l, a] = looks(mark)
  return <g className="ed-draw">
    <People x={62} y={150} text="Visitors" active={l('people').active} />
    <Box x={164} y={30} w={150} h={62} text="Waiting page" sub="on the CDN" {...l('wait')} />
    <Box x={352} y={122} w={156} h={70} text="Balcony’s servers" sub="door, pages, purchases" {...l('servers')} />
    <Store x={556} y={118} w={134} h={78} text="Orders" sub="and seats, holds" {...l('orders')} />
    <Box x={556} y={248} w={134} h={56} text="Workers" {...l('workers')} />
    <Box x={740} y={24} w={112} h={62} text={'Payment\nprovider'} {...l('provider')} />
    <Box x={740} y={248} w={112} h={56} text={'Email\nsender'} {...l('email')} />
    <Store x={164} y={238} w={150} h={70} text="Seat-map records" {...l('activity')} />
    <Arrow points={[[88, 122], [158, 74]]} {...a('a-wait')} />
    <Arrow points={[[318, 76], [376, 116]]} label="admitted" dx={10} dy={-10} anchor="start" {...a('a-door')} />
    <Arrow points={[[98, 152], [346, 156]]} label="pages and purchases" {...a('a-pages')} />
    <Arrow points={[[88, 186], [158, 250]]} {...a('a-activity')} />
    <Arrow points={[[512, 157], [550, 157]]} {...a('a-orders')} />
    <Arrow points={[[430, 116], [430, 52], [734, 52]]} label="reserve money" {...a('a-pay')} />
    <Arrow points={[[623, 244], [623, 202]]} label="jobs" dx={10} dy={4} anchor="start" {...a('a-jobs')} />
    <Arrow points={[[694, 264], [720, 264], [720, 70], [734, 70]]} label="take money" dx={-8} dy={-60} anchor="end" {...a('a-take')} />
    <Arrow points={[[694, 284], [734, 284]]} {...a('a-email')} />
  </g>
}

/** Who uses it, and which companies it relies on. */
function Surroundings({ mark = {} }: { mark?: Mark }) {
  const [l, a] = looks(mark)
  return <g className="ed-draw">
    <People x={90} y={88} text="Buyers" active={l('buyers').active} /><People x={90} y={232} text="Organizer" active={l('organizer').active} />
    <Box x={316} y={92} w={210} h={136} text="Balcony" sub="sells the tickets" {...l('balcony')} />
    <Box x={690} y={22} w={160} h={64} text="Payment provider" {...l('provider')} /><Box x={690} y={128} w={160} h={64} text="CDN" sub="waiting page, images" {...l('cdn')} /><Box x={690} y={234} w={160} h={64} text="Email sender" {...l('email')} />
    <Arrow points={[[132, 92], [310, 138]]} label="buy tickets" dy={-12} dx={14} {...a('a1')} /><Arrow points={[[132, 226], [310, 188]]} label="announces the sale" dy={24} dx={18} {...a('a2')} />
    <Arrow points={[[530, 126], [684, 62]]} label="every payment" dy={-14} dx={-16} {...a('a3')} /><Arrow points={[[530, 160], [684, 160]]} label="the crowd outside" {...a('a4')} /><Arrow points={[[530, 194], [684, 258]]} label="confirmations" dy={26} dx={-16} {...a('a5')} />
  </g>
}

/** One purchase, top to bottom, ending with the late answer. */
const ACTS: { id: string; from: number; to: number; y: number; label: string; short?: string; at?: string }[] = [
  { id: 'b', from: 0, to: 1, y: 68, label: 'hold 14C' }, { id: 'b', from: 1, to: 2, y: 96, label: 'hold, if free' }, { id: 'b', from: 0, to: 1, y: 132, label: 'pay, at 9:50', short: 'pay, 9:50' }, { id: 'b', from: 1, to: 3, y: 160, label: 'reserve £60' },
  { id: 'l', from: 3, to: 1, y: 240, label: 'reserved, at 12:40', short: 'reserved', at: '12:40' }, { id: 'l', from: 1, to: 2, y: 274, label: 'sell, if still held', short: 'sell, if held' }, { id: 'l', from: 2, to: 1, y: 306, label: 'no' }, { id: 'l', from: 1, to: 3, y: 338, label: 'cancel' }, { id: 'l', from: 1, to: 0, y: 370, label: 'no seat, not charged', short: 'not charged' },
]
function InTime({ mark = {}, small }: { mark?: Mark; small?: boolean }) {
  const [l, a] = looks(mark), xs = small ? [22, 117, 214, 312] : [90, 330, 570, 770], names = small ? ['Ana', 'Balcony', 'Orders', 'Provider'] : ['Ana', 'Balcony', 'Orders database', 'Payment provider'], mid = (i: number) => (xs[i] + xs[i + 1]) / 2
  return <g className="ed-draw">{names.map((t, i) => <g key={t}><text x={xs[i]} y={26} textAnchor="middle" className="dt">{t}</text><line x1={xs[i]} x2={xs[i]} y1={36} y2={382} stroke="var(--line-2)" strokeWidth={1.5} /></g>)}
    {ACTS.map(s => { const d = s.to > s.from ? 1 : -1, text = small ? s.short ?? s.label : s.label
      return <g key={s.y}><Arrow points={[[xs[s.from] + 4 * d, s.y], [xs[s.to] - 5 * d, s.y]]} {...a(s.id)} />
        <g className="ds" opacity={l(s.id).active ? 1 : .25} textAnchor="middle"><text x={mid(Math.min(s.from, s.from + d))} y={s.y - 7} className="ds">{text}</text>{small && s.at && <text x={mid(1)} y={s.y - 7} className="ds">at {s.at}</text>}</g></g> })}
    <g opacity={l('end').active ? 1 : .32}><line x1={small ? 4 : 30} x2={small ? 346 : 830} y1={204} y2={204} stroke="var(--ink-2)" strokeWidth={1.5} strokeDasharray="2 5" />{small ? <><text x={mid(0)} y={196} textAnchor="middle" className="ds">hold ends</text><text x={mid(1)} y={196} textAnchor="middle" className="ds">at 12:00</text></> : <text x={mid(0)} y={196} textAnchor="middle" className="ds">the hold ends, at 12:00</text>}</g>
  </g>
}

/** The same two structure drawings, stacked for narrow screens. 350 wide. */
function ProgramsSmall({ mark = {} }: { mark?: Mark }) {
  const [l, a] = looks(mark)
  return <g className="ed-draw">
    <People x={56} y={42} text="Visitors" active={l('people').active} />
    <Box x={196} y={10} w={150} h={58} text="Waiting page" sub="on the CDN" {...l('wait')} />
    <Box x={104} y={134} w={158} h={66} text="Balcony’s servers" sub="door, purchases" {...l('servers')} />
    <Store x={2} y={250} w={130} h={66} text="Seat-map records" {...l('activity')} />
    <Store x={150} y={250} w={102} h={76} text="Orders" sub="seats, holds" {...l('orders')} />
    <Box x={268} y={254} w={80} h={62} text={'Payment\nprovider'} {...l('provider')} />
    <Box x={150} y={378} w={102} h={50} text="Workers" {...l('workers')} /><Box x={12} y={378} w={96} h={50} text={'Email\nsender'} {...l('email')} />
    <Arrow points={[[96, 38], [190, 38]]} {...a('a-wait')} /><Arrow points={[[228, 72], [228, 128]]} label="admitted" dx={9} dy={4} anchor="start" {...a('a-door')} />
    <Arrow points={[[64, 80], [64, 166], [98, 166]]} label="pages, purchases" dx={9} dy={-52} anchor="start" {...a('a-pages')} /><Arrow points={[[26, 80], [26, 244]]} {...a('a-activity')} />
    <Arrow points={[[201, 204], [201, 244]]} {...a('a-orders')} /><Arrow points={[[266, 166], [308, 166], [308, 248]]} label="reserve" dx={-8} dy={12} anchor="end" {...a('a-pay')} />
    <Arrow points={[[201, 374], [201, 332]]} label="jobs" dx={-8} dy={4} anchor="end" {...a('a-jobs')} /><Arrow points={[[256, 403], [308, 403], [308, 322]]} label="take" dx={-8} dy={4} anchor="end" {...a('a-take')} /><Arrow points={[[146, 403], [114, 403]]} {...a('a-email')} />
  </g>
}
function SurroundingsSmall({ mark = {} }: { mark?: Mark }) {
  const [l, a] = looks(mark)
  return <g className="ed-draw">
    <People x={84} y={42} text="Buyers" active={l('buyers').active} /><People x={266} y={42} text="Organizer" active={l('organizer').active} />
    <Box x={80} y={138} w={190} h={78} text="Balcony" sub="sells the tickets" {...l('balcony')} />
    <Box x={2} y={306} w={106} h={62} text={'Payment\nprovider'} {...l('provider')} /><Box x={122} y={306} w={106} h={62} text="CDN" sub="waiting page" {...l('cdn')} /><Box x={242} y={306} w={106} h={62} text={'Email\nsender'} {...l('email')} />
    <Arrow points={[[84, 80], [124, 132]]} label="buy tickets" dx={-12} dy={8} anchor="end" {...a('a1')} /><Arrow points={[[266, 80], [226, 132]]} label="announces" dx={12} dy={8} anchor="start" {...a('a2')} />
    <Arrow points={[[122, 220], [56, 300]]} label="payments" dx={-14} dy={0} anchor="end" {...a('a3')} /><Arrow points={[[175, 220], [175, 300]]} label="the crowd" dx={7} dy={26} anchor="start" {...a('a4')} /><Arrow points={[[228, 220], [294, 300]]} label="confirmations" dx={-1} dy={-20} anchor="start" {...a('a5')} />
  </g>
}

const SIZES = {
  people: { Wide: Surroundings, Small: SurroundingsSmall, h: 320, sh: 376, label: 'Buyers and an organizer use Balcony, which relies on a payment provider, a CDN and an email sender.' },
  programs: { Wide: Programs, Small: ProgramsSmall, h: 330, sh: 438, label: 'Visitors reach a waiting page on the CDN, then Balcony’s servers, which use the orders database and the payment provider. Workers take jobs from the database. Seat-map records are kept apart.' },
  time: { Wide: InTime, Small: (p: { mark?: Mark }) => <InTime {...p} small />, h: 390, sh: 390, label: 'Messages between Ana, Balcony, the orders database and the payment provider, with an answer that comes after the hold has ended.' },
}
export type View = keyof typeof SIZES
/** One of the three drawings, in the layout that fits the width. */
export function Drawing({ view, mark }: { view: View; mark?: Mark }) {
  const [ref, w] = useWidth(860), { Wide, Small, h, sh, label } = SIZES[view]
  return <div ref={ref}>{w < 620 ? <div style={{ maxWidth: 420, margin: '0 auto' }}><Diagram width={350} height={sh} minWidth={0} label={label}><Small mark={mark} /></Diagram></div> : <Diagram height={h} minWidth={600} label={label}><Wide mark={mark} /></Diagram>}</div>
}
