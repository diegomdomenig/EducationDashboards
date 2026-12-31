import { Figure, useWidth } from '@/ui'
import './cdn.css'

/** Share of all photo requests answered at each layer, per 1,000 (Huang et al. 2013, Table 1). */
const LAYERS = [
  { name: 'The visitor’s browser', n: 655, cls: 'wa-browser' }, { name: 'The edge', n: 200, cls: 'wa-edge' },
  { name: 'A cache beside the storage', n: 46, cls: 'wa-near' }, { name: 'The storage itself', n: 99, cls: 'wa-store' },
]
export function WhoAnswers() {
  const [box, W] = useWidth(), h = 66, gap = 10, k = W / 1000
  let used = 0
  return <Figure title="Of 1,000 photo requests, 99 reached the storage" source={{ label: 'Huang et al., 2013, Table 1', url: 'https://www.cs.cornell.edu/~qhuang/papers/sosp_fbanalysis.pdf' }}
    caption="Facebook’s photos, one month of requests from desktop browsers. Each layer answers its solid part and passes the rest down. Percentages are shares of what arrived at that layer.">
    <div ref={box}><svg width={W} height={LAYERS.length * (h + gap) - gap} viewBox={`0 0 ${W} ${LAYERS.length * (h + gap) - gap}`} className="wa" role="img" aria-label="Browser caches answered 655 of 1,000 requests, the edge 200, a cache beside the storage 46, and the storage 99.">
      {LAYERS.map((l, i) => { const x = used * k, w = l.n * k, y = i * (h + gap), came = 1000 - used, rest = came - l.n; used += l.n
        const text = <><tspan className="wa-n">{l.n}</tspan><tspan dx="7">{i === 3 ? 'all that arrive' : i === 0 ? 'of 1,000' : `of ${came} (${Math.round(100 * l.n / came)}%)`}</tspan></>
        return <g key={l.name}>
          {rest > 0 && <rect x={x + w} y={y} width={rest * k} height={h + gap} className="wa-pass" />}
          {rest * k > 30 && <text x={x + w + 10} y={y + 27} className="wa-sub">{rest * k > 108 ? `${rest} passed on` : rest}</text>}
          <rect x={x} y={y} width={Math.max(2, w - (rest ? 2 : 0))} height={h} rx={3} className={l.cls} />
          {i === 0 ? <g className="wa-in"><text x={14} y={y + 27}>{l.name}</text><text x={14} y={y + 50}>{text}</text></g> : <g textAnchor="end"><text x={x - 12} y={y + 27} className="wa-name">{l.name}</text><text x={x - 12} y={y + 50} className="wa-sub">{text}</text></g>}
        </g> })}
    </svg></div>
  </Figure>
}
