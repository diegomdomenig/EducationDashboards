import * as d3 from 'd3'
import { Figure, Legend, Plot, Rich, Stepper, useWidth } from '@/ui'
import './lc.css'

/** Llama 3 report, Figure 4: marker centres measured on the rendered page. [FLOPs, normalized NLL of the correct answer per character, accuracy] */
const SMALL: [number, number, number][] = [[6e19, 1.392, .27], [1e20, 1.380, .283], [3e20, 1.368, .283], [6e20, 1.358, .292], [1e21, 1.349, .30], [3e21, 1.328, .316], [1e22, 1.3175, .342]]
const LLAMA2: [number, number][] = [[1.282, .585], [1.268, .71], [1.244, .797], [1.226, .868]]
const FLAG = { c: 3.8e25, predNll: 1.201, nll: 1.19, predAcc: .958, acc: .96 }
/** The report's line, redrawn as the power law through its two ends. It passes between the small models' points. */
const B = Math.log(1.391 / FLAG.predNll) / Math.log(FLAG.c / 6e19), nllAt = (c: number) => 1.391 * (c / 6e19) ** -B
/** The report's S-curve, redrawn as a logistic from 25% (chance). */
const accAt = (nll: number) => .25 + .75 / (1 + Math.exp((nll - 1.2745) / .026))

const STEPS = [
  { title: 'From compute to likelihood', text: 'In small models trained with up to $10^{22}$ FLOPs, the loss on the correct answer falls steadily with compute. Extending the line to the flagship\'s budget gives the triangle.' },
  { title: 'From likelihood to accuracy', text: 'Accuracy is an S-shaped function of that loss. The small models sit on the flat part near chance (25% with four choices). The older Llama 2 models fill in the steep part.' },
  { title: 'Both fits together', text: 'Chained together, the two fits turn compute into accuracy. The small models alone, at the lower left, cover only the start of the climb.' },
]
const pc = (v: number) => `${Math.round(100 * v)}%`

function Chart({ step }: { step: number }) {
  const [ref, W] = useWidth(), small = W < 520, h = small ? 300 : 360
  const dots = (cx: (d: number[]) => number, cy: (d: number[]) => number) => SMALL.map(d => <circle key={d[0]} cx={cx(d)} cy={cy(d)} r={5} fill="var(--s1)" stroke="var(--surface)" strokeWidth={2} />)
  const compute = { x: [3e19, 3e26] as [number, number], xLog: true, height: h, xLabel: 'Training compute (FLOPs)', xTicks: [1e20, 1e22, 1e24, 1e26], margin: { left: 50 } }
  return <div ref={ref}>
    <Legend items={[{ label: 'Small Llama 3 models', color: 'var(--s1)' }, ...(step === 1 ? [{ label: 'Llama 2 models', color: 'var(--s2)' }] : []), { label: step ? 'fitted curve' : 'fitted line', color: 'var(--ink-3)', shape: 'line' as const }]} />
    {step === 0 && <Plot {...compute} y={[1.17, 1.41]} label="Normalized negative log-likelihood of the correct answer against training compute" yLabel="Loss on the right answer, per character" yFormat={v => v.toFixed(2)} yTicks={[1.2, 1.25, 1.3, 1.35, 1.4]}>
      {({ x, y }) => <>
        <path d={d3.line<number>(e => x(10 ** e), e => y(nllAt(10 ** e)))(d3.range(19.78, 22.01, .05))!} fill="none" stroke="var(--ink-3)" strokeWidth={2} />
        <path d={d3.line<number>(e => x(10 ** e), e => y(nllAt(10 ** e)))(d3.range(22, 25.59, .05))!} fill="none" stroke="var(--ink-3)" strokeWidth={2} strokeDasharray="6 5" />
        <text className="tick" x={x(6e23)} y={y(1.325)} textAnchor="middle">{small ? '3,800× further' : 'extrapolated about 3,800-fold'}</text>
        {dots(d => x(d[0]), d => y(d[1]))}
        <Marks x={x(FLAG.c)} yp={y(FLAG.predNll)} ya={y(FLAG.nll)} p={FLAG.predNll.toFixed(2)} a={FLAG.nll.toFixed(2)} short={small} left />
      </>}
    </Plot>}
    {step === 1 && <Plot x={[1.405, 1.165]} y={[0, 1.05]} height={h} label="ARC Challenge accuracy against negative log-likelihood of the correct answer" xLabel={small ? 'Loss on the right answer (better →)' : 'Loss on the right answer, per character (better to the right)'} yLabel="ARC Challenge accuracy" xFormat={v => v.toFixed(2)} yFormat={pc} xTicks={[1.4, 1.35, 1.3, 1.25, 1.2]} margin={{ left: 50 }}>
      {({ x, y, w }) => <>
        <Chance w={w} y={y(.25)} />
        <path d={d3.line<number>(n => x(n), n => y(accAt(n)))(d3.range(1.4, 1.185, -.002))!} fill="none" stroke="var(--ink-3)" strokeWidth={2} />
        {dots(d => x(d[1]), d => y(d[2]))}
        {LLAMA2.map(([n, a]) => <circle key={n} cx={x(n)} cy={y(a)} r={5} fill="var(--s2)" stroke="var(--surface)" strokeWidth={2} />)}
        <Marks x={x(FLAG.predNll)} xa={x(FLAG.nll)} yp={y(FLAG.predAcc)} ya={y(FLAG.acc)} p="95.8%" a="96%" short={small} />
      </>}
    </Plot>}
    {step === 2 && <Plot {...compute} y={[0, 1.05]} label="ARC Challenge accuracy against training compute, composed from the two fits" yLabel="ARC Challenge accuracy" yFormat={pc}>
      {({ x, y, w }) => <>
        <Chance w={w} y={y(.25)} />
        <path d={d3.line<number>(e => x(10 ** e), e => y(accAt(nllAt(10 ** e))))(d3.range(19.78, 25.59, .02))!} fill="none" stroke="var(--ink-3)" strokeWidth={2} />
        {dots(d => x(d[0]), d => y(d[2]))}
        <Marks x={x(FLAG.c) - 5} xa={x(FLAG.c) + 9} yp={y(FLAG.predAcc)} ya={y(FLAG.acc)} p="95.8%" a="96%" short={small} />
      </>}
    </Plot>}
  </div>
}
const Chance = ({ w, y }: { w: number; y: number }) => <><line className="ref" x2={w} y1={y} y2={y} /><text className="mark-label" x={w - 4} y={y + 18} textAnchor="end">chance, 25%</text></>
/** Forecast as an outlined triangle, the actual model as a filled square, each labelled in place: beside the marks, or stacked below them. */
function Marks({ x, yp, ya, xa = x, p, a, short, left }: { x: number; yp: number; ya: number; xa?: number; p: string; a: string; short: boolean; left?: boolean }) {
  return <>
    <path d={`M${x},${yp - 7}L${x + 7},${yp + 5}L${x - 7},${yp + 5}Z`} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
    <rect x={xa - 5} y={ya - 5} width={10} height={10} rx={2} fill="var(--ink)" />
    {left ? <><text className="mark-label" x={x + 12} y={yp - 6}>{short ? p : `forecast ${p}`}</text><text className="mark-label" x={x - 14} y={ya + 10} textAnchor="end">actual {a}</text></>
      : <><text className="mark-label" x={xa + 6} y={Math.max(yp, ya) + 26} textAnchor="end">{short ? '△' : 'forecast'} {p}</text><text className="mark-label" x={xa + 6} y={Math.max(yp, ya) + 44} textAnchor="end">{short ? '■' : 'actual'} {a}</text></>}
  </>
}

export function Forecast() {
  return <Figure title="Forecasting a score through likelihood" source={{ label: 'Llama 3 report, Figure 4 (approximate, read from the plot; curves redrawn)', url: 'https://arxiv.org/abs/2407.21783' }}
    caption="Step through the two fits. In the last step, compare how little of the curve the small models cover with how far the forecast reaches.">
    <Stepper steps={STEPS.map(s => ({ title: s.title, text: <Rich text={s.text} /> }))}>{i => <Chart step={i} />}</Stepper>
  </Figure>
}
