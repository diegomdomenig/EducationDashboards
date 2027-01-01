import { useState } from 'react'
import { Figure, Segmented, Stepper, useWidth } from '@/ui'
import './releases.css'

type Road = 'fast' | 'staged'
const N = 30
type View = { code: number; rule: number; /** the new path is switched off */ off?: boolean; /** the rule goes no further */ halt?: boolean; /** regions still recovering */ late?: number }
const before: View[] = [{ code: 1, rule: 0 }, { code: 10, rule: 0 }, { code: N, rule: 0 }, { code: N, rule: 1 }]
const VIEW: Record<Road, View[]> = {
  fast: [...before, { code: N, rule: N }, { code: N, rule: N, off: true, late: 1 }],
  staged: [...before, { code: N, rule: 1, halt: true }, { code: N, rule: 0 }],
}
const first = [{ title: '29 May: the new code enters the first region', text: 'The others keep the old code for now.' }, { title: 'The release goes on, region by region', text: 'A fault in the code alone could still be stopped here. None shows.' }, { title: 'The code is in every region', text: 'All requests are served. The new part of the code has never run, because no rule of the new kind exists.' }]
const STEPS: Record<Road, { title: string; text: string }[]> = {
  fast: [...first, { title: '12 June, about 10:45: one rule is written', text: 'Some of its fields are blank. Where it meets the new code, the program crashes.' }, { title: 'Seconds later: the rule is everywhere', text: 'The code was already waiting in every region, so every region fails at once.' }, { title: 'Within 40 minutes: the new code is switched off', text: 'The rule is still there, and nothing reads it any more. Most regions recover, the largest more slowly.' }],
  staged: [...first, { title: 'One rule is written, in one region', text: 'It crashes the program there, exactly as before.' }, { title: 'The copying stops', text: 'The failure shows while the rule is in a single region, and it goes no further.' }, { title: 'The rule is removed', text: 'One region had a bad few minutes. The others never met the fault.' }],
}

export function OneRowOfData() {
  const [road, setRoad] = useState<Road>('fast'), [box, width] = useWidth(), W = Math.max(width, 280), small = W < 560
  return <Figure title="The code took the slow road, and one row of data took the fast one" illustrative="Drawn after Google's report; 30 regions are schematic"
    controls={<Segmented label="How rules are copied" value={road} onChange={setRoad} options={[{ value: 'fast', label: 'everywhere at once, as it was' }, { value: 'staged', label: small ? 'in steps' : 'region by region, as it might have been' }]} />}
    source={{ label: 'Google Cloud incident report', url: 'https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW' }}
    caption="Each column is a region. Step to the fifth moment, compare how the two bars spread, then change how rules are copied. A region fails only where both bars meet.">
    <div className="sr-steps"><Stepper steps={STEPS[road]}>{i => { const v = VIEW[road][i], x = (k: number) => k * W / N, cw = W / N - (small ? 2 : 4), down = (k: number) => k < v.code && k < v.rule && !v.off, n = Math.min(v.code, v.off ? 0 : v.rule), late = (k: number) => k >= N - (v.late ?? 0)
      return <div ref={box}>
        <svg className="sr-svg sr-regions" width={W} height={292} role="img" aria-label={`The new code is in ${v.code} of ${N} regions, the faulty rule in ${v.rule}. ${n} regions fail.`}>
          <text className="mark-label" x={0} y={15}>New code{v.off ? ', switched off' : ''}</text><text className="sr-note" x={W} y={15} textAnchor="end">{v.code === N ? 'all regions, in stages' : v.code === 1 ? '1 region' : `${v.code} of ${N} regions`}</text>
          <text className="mark-label" x={0} y={117}>Rule with blank fields</text><text className="sr-note" x={W} y={117} textAnchor="end">{v.rule === N ? 'all regions, within seconds' : v.halt ? '1 region, copying stopped' : v.rule ? '1 region' : i > 3 ? 'removed' : 'none yet'}</text>
          <text className="mark-label" x={0} y={219}>Requests to this region</text><text className={`sr-note ${n ? 'bad' : ''}`} x={W} y={219} textAnchor="end">{n === N ? 'fail everywhere' : n ? 'fail in 1 region' : v.late ? small ? 'one takes up to 2 h 40 min' : 'most served again, one region after up to 2 h 40 min' : 'served everywhere'}</text>
          {Array.from({ length: N }, (_, k) => <g key={k} style={{ ['--d' as string]: `${k * 14}ms` }}>
            <rect x={x(k)} y={26} width={cw} height={62} rx={3} className="slot" /><rect x={x(k)} y={26} width={cw} height={62} rx={3} className={`code ${k < v.code ? 'on' : ''} ${v.off ? 'off' : ''}`} />
            <rect x={x(k)} y={128} width={cw} height={62} rx={3} className={`slot ${v.halt && !small ? 'never' : ''}`} /><rect x={x(k)} y={128} width={cw} height={62} rx={3} className={`rule ${k < v.rule ? 'on' : ''}`} />
            <rect x={x(k)} y={230} width={cw} height={62} rx={3} className={`serve ${down(k) ? 'down' : late(k) ? 'late' : ''}`} />
            {down(k) && !small && <path d={`M${x(k) + cw / 2 - 4} 257l8 8m0 -8l-8 8`} className="cross" />}
          </g>)}
          {v.halt && <line x1={x(1) - (small ? 1 : 2)} x2={x(1) - (small ? 1 : 2)} y1={122} y2={196} className="halt" />}
        </svg></div> }}</Stepper></div>
  </Figure>
}
