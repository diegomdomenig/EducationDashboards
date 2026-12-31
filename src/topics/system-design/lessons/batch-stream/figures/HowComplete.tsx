import { Figure, Legend, Plot } from '@/ui'

const DATA = [{ name: '2021', color: 'var(--s1)', d: [[2, 65], [4, 85], [8, 94]] }, { name: '2015', color: 'var(--ink-3)', d: [[2, 27], [4, 54], [8, 75]] }] as const

export function HowComplete() {
  return <Figure narrow title="Deaths in the United States: the share counted, by time waited"
    caption="Better reporting raised the whole curve between 2015 and 2021. It did not make it reach 100%. The points are published estimates; the lines only connect them."
    source={{ label: 'CDC, National Center for Health Statistics', url: 'https://www.cdc.gov/nchs/nvss/vsrr/covid19/tech_notes.htm' }}>
    <Legend items={DATA.map(s => ({ label: `deaths in ${s.name}`, color: s.color, shape: 'line' as const }))} />
    <Plot x={[0, 9]} y={[0, 100]} height={290} xTicks={[2, 4, 8]} yTicks={[0, 25, 50, 75, 100]} yFormat={v => `${v}%`} xLabel="Weeks since the death" yLabel="Share already counted" label="Deaths counted after 2, 4 and 8 weeks. In 2021: 65, 85 and at least 94 percent. In 2015: 27, 54 and 75 percent.">
      {({ x, y, w }) => <><line className="ref" x2={w} y1={y(100)} y2={y(100)} />{DATA.map(s => <g key={s.name}><path d={'M' + s.d.map(p => `${x(p[0])} ${y(p[1])}`).join('L')} fill="none" stroke={s.color} strokeWidth={2} />
        {s.d.map(p => <g key={p[0]}><circle cx={x(p[0])} cy={y(p[1])} r={5} fill={s.color} stroke="var(--surface)" strokeWidth={2} /><text className="mark-label" x={x(p[0]) + (p[1] === 94 ? 22 : 4)} y={y(p[1]) + 21} textAnchor={p[1] === 94 ? 'end' : undefined}>{p[1] === 94 && 'at least '}{p[1]}%</text></g>)}</g>)}</>}
    </Plot>
  </Figure>
}
