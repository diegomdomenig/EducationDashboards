import { Figure } from '@/ui'
import { Blocks, Head, Laptop, Num, Phone, Rows, Way } from './scene'
import './files.css'

function Panel({ final }: { final?: boolean }) {
  const h = `fs-order-${final ? 'b' : 'a'}`, bytes = final ? 1 : 3, name = final ? 2 : 1, notice = final ? 3 : 2
  return <svg viewBox="0 0 402 274" width="100%" role="img" aria-label={final ? 'The final design: bytes first, then the name, which the server checks, then the notice' : 'The draft: the name first, then the notice, then the bytes, with a lock service'}>
    <Head id={h} />
    <Laptop x={0} y={62} /><Blocks x={28} y={90} /><text className="fs-t" x={62} y={162} textAnchor="middle">Laptop</text>
    <Phone x={346} y={104} /><text className="fs-t" x={373} y={216} textAnchor="middle">Phone</text>
    <rect className="fs-part" x={188} y={8} width={146} height={70} rx={11} /><text className="fs-t" x={261} y={34} textAnchor="middle">Object storage</text><Blocks x={223} y={48} tone="var(--blk)" />
    <rect className="fs-part" x={188} y={114} width={98} height={50} rx={11} /><text className="fs-t" x={237} y={144} textAnchor="middle">Server</text>
    <rect className="fs-part" x={182} y={214} width={110} height={54} rx={11} /><text className="fs-t" x={237} y={238} textAnchor="middle">List of files</text><Rows x={198} y={250} w={78} n={1} />
    <Way id={h} d="M248 164V208" /><path className="fs-way" d={`M210 164V186H65V${final ? 200 : 218}`} />
    {final ? <><text className="fs-d ask" x={65} y={219} textAnchor="middle">all blocks there?</text><text className="fs-d ask" x={65} y={239} textAnchor="middle">still version 7?</text></> : <><rect className="fs-part" x={8} y={218} width={114} height={42} rx={11} /><text className="fs-t" x={65} y={244} textAnchor="middle">Lock service</text></>}
    <Way id={h} d="M102 62V36H182" /><Num x={134} y={36} n={bytes} first={bytes === 1} /><text className="fs-d" x={134} y={16} textAnchor="middle">bytes</text>
    <Way id={h} d="M128 139H182" /><Num x={148} y={139} n={name} first={name === 1} /><text className="fs-d" x={150} y={170} textAnchor="middle">name</text>
    <Way id={h} d="M286 139H340" /><Num x={307} y={139} n={notice} /><text className="fs-d" x={313} y={170} textAnchor="middle">notice</text>
  </svg>
}
export function TwoOrders() {
  return <Figure title="The same boxes in two orders" illustrative="Simplified"
    caption="Compare the arrow that carries number 1. In the final design, the server also asks two questions at step 2 before it writes the name.">
    <div className="fs fs-wrap"><div className="fs-pair">
      <section><h5>The draft</h5><Panel /><p className="fs-after"><span>If everything stops after step 1</span><b>A file that nobody can read</b></p></section>
      <section><h5>The final design</h5><Panel final /><p className="fs-after"><span>If everything stops after step 1</span><b>Bytes that nobody names</b></p></section>
    </div></div>
  </Figure>
}
