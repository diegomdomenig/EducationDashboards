import { Diagram, Figure, useWidth } from '@/ui'
import { Blocks, Head, Laptop, Num, Phone, Rows, Way } from './scene'
import './files.css'

/** The same draft for narrow screens, laptop at the top. */
function Tall({ h }: { h: string }) {
  return <svg viewBox="0 0 340 452" width="100%" role="img" aria-label={LABEL}><Head id={h} />
    <Laptop x={108} y={2} /><Blocks x={136} y={30} /><text className="fs-t" x={170} y={100} textAnchor="middle">Laptop</text>
    <rect className="fs-part" x={6} y={150} width={140} height={56} rx={11} /><text className="fs-t" x={76} y={183} textAnchor="middle">Server</text>
    {[2, 1, 0].map(i => <rect key={i} className="fs-part" x={180 + i * 6} y={158 - i * 6} width={144} height={78} rx={11} />)}
    <text className="fs-t" x={193} y={182}>Object storage</text><Blocks x={193} y={192} tone="var(--blk)" /><text className="fs-d" x={193} y={226}>three copies</text><Num x={304} y={217} n={5} standing />
    <rect className="fs-part" x={44} y={262} width={106} height={76} rx={11} /><text className="fs-t" x={97} y={286} textAnchor="middle">List of files</text><Rows x={58} y={298} w={78} n={3} />
    <rect className="fs-part" x={194} y={278} width={124} height={44} rx={11} /><text className="fs-t" x={256} y={305} textAnchor="middle">Lock service</text>
    <Phone x={246} y={346} /><text className="fs-t" x={232} y={440} textAnchor="end">Phone</text>

    <Way id={h} d="M130 86V118H76V144" /><Num x={102} y={118} n={1} /><text className="fs-d" x={98} y={80} textAnchor="end">name, size,</text><text className="fs-d" x={98} y={97} textAnchor="end">block list</text>
    <Way id={h} d="M210 86V118H258V140" /><Num x={235} y={118} n={3} /><text className="fs-d" x={242} y={80}>blocks, in the</text><text className="fs-d" x={242} y={97}>background</text>
    <Way id={h} d="M68 206V256" /><Num x={68} y={228} n={2} /><text className="fs-d" x={84} y={233}>new version</text>
    <Way id={h} d="M22 206V392H240" /><Num x={60} y={392} n={2} /><text className="fs-d" x={78} y={382}>“something changed”</text>
    <Way id={h} d="M146 194H166V300H188" /><Num x={166} y={262} n={4} standing /><text className="fs-d" x={184} y={262}>hold</text>
  </svg>
}
const LABEL = 'The laptop sends the list of blocks to the server, the server records the version and notifies the phone, then the laptop uploads the blocks to object storage. A lock service stands beside the server.'

export function AgentDraft() {
  const h = 'fs-draft-head', [ref, width] = useWidth(780)
  return <Figure title="The draft, with its steps numbered" illustrative="A constructed draft"
    caption="Follow 1 to 3 in order. What would be true if everything stopped after 2? The outlined numbers, 4 and 5, are decisions that hold all the time.">
    <div className="fs"><div ref={ref}>{width < 600 ? <Tall h={h} /> : <Diagram width={800} height={330} minWidth={700} label={LABEL}>
      <Head id={h} /><g transform="translate(0 -40)">
      <Laptop x={12} y={58} /><Blocks x={40} y={86} /><text className="fs-t" x={74} y={160} textAnchor="middle">Laptop</text>
      <Phone x={716} y={50} /><text className="fs-t" x={743} y={164} textAnchor="middle">Phone</text>

      <rect className="fs-part" x={316} y={66} width={148} height={62} rx={11} /><text className="fs-t" x={390} y={102} textAnchor="middle">Server</text>
      <rect className="fs-part" x={516} y={160} width={148} height={84} rx={11} /><text className="fs-t" x={590} y={186} textAnchor="middle">List of files</text><Rows x={540} y={200} w={104} n={3} />
      <rect className="fs-part" x={316} y={182} width={148} height={54} rx={11} /><text className="fs-t" x={390} y={214} textAnchor="middle">Lock service</text>

      {[2, 1, 0].map(i => <rect key={i} className="fs-part" x={316 + i * 9} y={284 - i * 9} width={240} height={74} rx={11} />)}
      <text className="fs-t" x={336} y={312}>Object storage</text><Blocks x={336} y={326} tone="var(--blk)" /><text className="fs-d" x={424} y={338}>three copies</text>

      <Way id={h} d="M140 92H310" /><Num x={158} y={92} n={1} /><text className="fs-d" x={178} y={80}>name, size, block list</text>
      <Way id={h} d="M464 112H590V154" /><Num x={590} y={124} n={2} /><text className="fs-d" x={606} y={142}>new version</text>
      <Way id={h} d="M464 82H708" /><Num x={488} y={82} n={2} /><text className="fs-d" x={508} y={70}>“something changed”</text>
      <Way id={h} d="M74 174V322H310" /><Num x={74} y={200} n={3} /><text className="fs-d" x={92} y={312}>blocks, in the background</text>
      <Way id={h} d="M390 128V176" /><Num x={390} y={150} n={4} standing /><text className="fs-d" x={408} y={155}>hold</text>
      <Num x={528} y={338} n={5} standing /></g>
    </Diagram>}</div></div>
  </Figure>
}
