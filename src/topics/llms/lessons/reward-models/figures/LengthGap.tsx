import { Figure, Plot } from '@/ui'
import './reward.css'

const LINES = [{ name: 'People', v: [84.1, 76.4], c: 'var(--s1)' }, { name: 'Reward model', v: [82.8, 62.6], c: 'var(--accent)' }]

export function LengthGap() {
  return <Figure title="The reward model matches people until the better summary is the shorter one"
    caption="Each point is how often the improved summary was preferred to the original. At 50% the judge would be guessing. The reward model here has 6.7 billion parameters."
    source={{ label: 'Stiennon et al. (2020), section 4.3', url: 'https://arxiv.org/abs/2009.01325' }}>
    <Plot label="Preference for the improved summary. All edits: people 84.1%, reward model 82.8%. Edits that shorten: people 76.4%, reward model 62.6%." x={[0, 1]} y={[48, 90]} height={400} margin={{ left: 48, right: 14, bottom: 34, top: 16 }} xTicks={[]} yTicks={[50, 60, 70, 80, 90]} yFormat={v => `${v}%`}>
      {({ y, w, h }) => { const small = w < 480, a = w * (small ? .27 : .2), b = w * (small ? .64 : .72)
        return <>
          <path d={`M${a},${y(84.1)}L${b},${y(76.4)}V${y(62.6)}L${a},${y(82.8)}Z`} fill="var(--accent)" opacity={.16} />
          <line x2={w} y1={y(50)} y2={y(50)} className="ref" /><text className="tick" x={w} y={y(50) - 8} textAnchor="end">Guessing</text>
          {LINES.map((l, i) => <g key={l.name}><line x1={a} x2={b} y1={y(l.v[0])} y2={y(l.v[1])} stroke={l.c} strokeWidth={5} strokeLinecap="round" />
            {[a, b].map((px, k) => <circle key={k} cx={px} cy={y(l.v[k])} r={9} fill={l.c} stroke="var(--surface)" strokeWidth={3} />)}
            <text className="rm-big" x={a - 16} y={y(l.v[0]) + (i ? 20 : -6)} textAnchor="end">{l.v[0]}%</text>
            <text className="rm-huge" x={b + 18} y={y(l.v[1]) + 14}>{l.v[1]}%</text><text className="tick" x={b + 19} y={y(l.v[1]) - 11}>{l.name}</text></g>)}
          <text className="mark-label" x={a} y={h + 24} textAnchor="middle">{small ? 'All edits' : 'All improving edits'}</text><text className="mark-label" x={b} y={h + 24} textAnchor="middle">{small ? 'Shortening edits' : 'Improving edits that also shorten'}</text>
        </> }}
    </Plot>
  </Figure>
}
