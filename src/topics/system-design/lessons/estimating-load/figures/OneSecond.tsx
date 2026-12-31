import { useId } from 'react'
import { Figure, useWidth } from '@/ui'
import './estimating.css'

const REQUESTS = 2424, QUERIES = 5843, // Processing hours less the hours of database, tag-service and cache requests, taken as waits that did not overlap.
  BUSY = (1609944301 - 607073066 - 147018571 - 10396073) / 86400e3

/** n equal dots, in rows, filling the width */
function Dots({ n, color, label }: { n: number; color: string; label: string }) {
  const [box, width] = useWidth(), W = Math.max(60, width), id = useId(), P = W < 420 ? 4 : 5, per = Math.floor(W / P), full = Math.floor(n / per), rest = n - full * per
  return <div ref={box} className="pic"><svg className="el-svg" width={W} height={(full + (rest ? 1 : 0)) * P} role="img" aria-label={label}><defs><pattern id={id} width={P} height={P} patternUnits="userSpaceOnUse"><circle cx={P / 2} cy={P / 2} r={P * .36} fill={color} /></pattern></defs>
    <rect width={per * P} height={full * P} fill={`url(#${id})`} />{rest > 0 && <rect y={full * P} width={rest * P} height={P} fill={`url(#${id})`} />}</svg></div>
}
/** A machine drawn as its processor cores, six to a row. */
function Machine({ x, y, n, busy = 0, kind = 'on' }: { x: number; y: number; n: number; busy?: number; kind?: 'on' | 'spare' | 'copy' }) {
  const c = 10
  return <g transform={`translate(${x},${y})`}><rect width={6 * c + 6} height={4 * c + 6} rx={5} fill={kind === 'copy' ? 'none' : 'var(--sunken)'} stroke={kind === 'on' ? 'var(--ink)' : 'var(--line-2)'} strokeWidth={kind === 'on' ? 1.75 : 1} strokeDasharray={kind === 'copy' ? '3 3' : undefined} />
    {kind !== 'copy' && Array.from({ length: n }, (_, i) => { const part = Math.max(0, Math.min(1, busy - i)); return <g key={i} transform={`translate(${4 + i % 6 * c},${4 + Math.floor(i / 6) * c})`}><rect width={c - 2} height={c - 2} rx={1.5} fill="var(--line-2)" opacity={kind === 'on' ? 1 : .6} />{part > 0 && <rect width={(c - 2) * part} height={c - 2} rx={1.5} fill="var(--ink-2)" />}</g> })}</g>
}

export function OneSecond() {
  return <Figure title="One average second at Stack Overflow, February 2016" source={{ label: 'Nick Craver, 2016', url: 'https://nickcraver.com/blog/2016/02/17/stack-overflow-the-architecture-2016-edition/' }}
    caption="Each dot is one request or query, averaged over the day, and each small square is one processor core. Not drawn: load balancers, and the servers for caching, search and tags. The busy cores are estimated in the text. Balcony’s dots are illustrative.">
    <div className="el-second">
      <div><h5><b className="el-big">2,424 requests</b>reach the site</h5><Dots n={REQUESTS} color="var(--ink-3)" label="2,424 dots, one for each request in an average second" />
        <h5 style={{ marginTop: 16 }}>Balcony at launch: 6</h5><Dots n={6} color="var(--s1)" label="6 dots" /></div>
      <div><h5><b className="el-big">9 web servers</b>of 24 cores share them</h5>
        <div className="pic"><svg className="el-svg" viewBox="0 0 236 178" style={{ width: '100%', maxWidth: 330 }} role="img" aria-label="Nine web servers with 24 cores each. One is highlighted, with about 10 cores filled.">
          <text className="mark-label" x={1} y={12} style={{ fontSize: 11.5 }}>one was enough, about 10 cores busy</text>
          {Array.from({ length: 9 }, (_, i) => <Machine key={i} x={1 + i % 3 * 78} y={20 + Math.floor(i / 3) * 54} n={24} busy={i ? 0 : BUSY} kind={i ? 'spare' : 'on'} />)}</svg></div></div>
      <div className="all"><h5><b className="el-big">5,843 queries</b>go on to the databases</h5><Dots n={QUERIES} color="var(--ink-3)" label="5,843 dots, one for each database query in an average second" /></div>
      <div className="all"><h5><b className="el-big">2 database machines</b>take almost all of them</h5>
        <div className="el-dbs">{[24, 16].map(n => <div key={n}><svg className="el-svg" width={236} height={50} role="img" aria-label={`A database machine with ${n} cores and two reserve copies`}>{[0, 1, 2].map(k => <Machine key={k} x={1 + k * 78} y={1} n={n} kind={k ? 'copy' : 'on'} />)}</svg><div className="el-small">{n} cores, two copies in reserve</div></div>)}</div></div>
    </div>
  </Figure>
}
