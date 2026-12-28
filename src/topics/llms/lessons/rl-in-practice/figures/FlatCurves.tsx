import { useState } from 'react'
import { Button, Figure, Legend, useWidth } from '@/ui'
import './rip.css'

type F = (t: number) => number
type Try = { len: number; tone: string; ans: string; ok: boolean; cut?: boolean }
const A = 'var(--s1)', B = 'var(--s2)', C = 'var(--s7)', rise = (t: number, k = 6) => 1 - Math.exp(-k * t)
const mk = (rows: [number, string, string, 0 | 1][]): Try[] => rows.map(([len, tone, ans, ok]) => ({ len, tone, ans, ok: !!ok, cut: len > 1 }))
/** All drawn by hand to show the pattern. Traces are functions of training time 0..1 with values 0..1. A careful re-check agrees with the reward unless `careful` says otherwise. */
type RunSpec = { name: string; reward: F; tries: Try[]; ent: F; len: F; careful?: F; tell: string; cause: string; act: string }
const RUNS: RunSpec[] = [
  { name: 'Run 1', reward: (t: number) => .62 * rise(t), tries: mk([[1.1, A, 'cut off', 0], [.8, B, '960', 1], [1.1, A, 'cut off', 0], [1.1, C, 'cut off', 0], [.9, A, '960', 1], [1.1, B, 'cut off', 0], [.74, C, '720', 0], [1.1, A, 'cut off', 0]]),
    ent: (t: number) => .85 - .3 * rise(t, 3), len: (t: number) => .15 + .82 * t ** .8, tell: 'len', cause: 'Rambling', act: 'Attempts hit the limit. Remove the length bias or set budgets.' },
  { name: 'Run 2', reward: (t: number) => .64 * rise(t, 5.6), tries: mk([[.42, A, '960', 1], [.6, B, '960', 1], [.35, C, '1,728', 0], [.5, A, '960', 1], [.66, C, '960', 1], [.3, A, '720', 0], [.55, B, '960', 1], [.46, A, '1,728', 0]]),
    ent: (t: number) => .85 - .4 * rise(t, 3), len: (t: number) => .2 + .32 * rise(t, 4), tell: '', cause: 'Near its ceiling', act: 'No fault found. Change the recipe, the problems or the starting model.' },
  { name: 'Run 3', reward: (t: number) => .63 * rise(t, 6.4), tries: mk([[.44, A, '1,728', 0], [.44, A, '1,728', 0], [.45, A, '1,728', 0], [.44, A, '1,728', 0], [.44, A, '1,728', 0], [.43, A, '1,728', 0], [.44, A, '1,728', 0], [.44, A, '1,728', 0]]),
    ent: (t: number) => .04 + .81 * Math.exp(-14 * t), len: (t: number) => .2 + .24 * rise(t, 8), tell: 'ent', cause: 'Collapsed', act: 'Attempts are copies. Restore variety: a looser clip or a KL penalty.' },
  { name: 'Run 4', reward: (t: number) => .61 * rise(t, 5.8), tries: mk([[.5, A, '960', 1], [.62, B, '= 960', 0], [.38, A, '960', 1], [.56, C, 'N=960', 0], [.7, B, '960.0', 0], [.44, A, '960', 1], [.6, B, '960.', 0], [.33, C, '720', 0]]),
    ent: (t: number) => .85 - .35 * rise(t, 3), len: (t: number) => .2 + .3 * rise(t, 4), careful: (t: number) => .84 * rise(t, 5), tell: 'acc', cause: 'Rejected answers', act: 'Re-checking scores far above the reward. Fix the checker.' },
]
const T = Array.from({ length: 61 }, (_, i) => i / 60)
function Trace({ f, base, w, h, on, name, val }: { f: F; base?: F; w: number; h: number; on: boolean; name: string; val: string }) {
  const line = (g: F) => T.map((t, i) => `${i ? 'L' : 'M'}${(w * t).toFixed(1)},${(20 + (h - 20) * (1 - g(t))).toFixed(1)}`).join('')
  return <svg width={w} height={h + 5} role="img" aria-label={`${name}: ${val}`}><text className={on ? 'mark-label' : 'tick'} x={0} y={12}>{name}</text>
    <line x2={w} y1={h + 2} y2={h + 2} stroke="var(--line)" /><path d={line(f)} fill="none" stroke={on ? 'var(--accent)' : 'var(--ink-3)'} strokeWidth={on ? 3.5 : 2} strokeLinecap="round" />
    {base && <><path d={line(base)} fill="none" stroke="var(--ink-3)" strokeWidth={1.5} /><text className="tick" x={w} y={h - 5} textAnchor="end">reward</text></>}</svg>
}
function Run({ run, open }: { run: RunSpec; open: boolean }) {
  const [ref, w] = useWidth(200), lim = w * .56, end = (f: F) => `ends at ${f(1).toFixed(2)} of full scale`
  return <div ref={ref} className="rip-run">
    <h5>{run.name}</h5><Trace f={run.reward} w={w} h={84} on={false} name="Reward" val={end(run.reward)} />
    <svg width={w} height={8 * 21 + 24} role="img" aria-label={`Eight attempts: ${run.tries.map(t => `${t.ans} ${t.ok ? 'accepted' : 'rejected'}`).join(', ')}`}>
      <text className="tick" x={0} y={12}>Attempts at one problem</text><line x1={lim} x2={lim} y1={20} y2={190} stroke="var(--line-2)" strokeDasharray="3 3" />
      {run.tries.map((t, i) => <g key={i} transform={`translate(0,${24 + i * 21})`}><rect width={Math.min(lim, t.len * lim)} height={13} rx={t.cut ? 0 : 3} fill={t.tone} />
        <text className="tick" x={lim + 8} y={11}>{t.ans}</text><path d={t.ok ? `M${w - 13},7 l4,4 l7,-9` : `M${w - 12},2 l9,9 m0,-9 l-9,9`} fill="none" stroke={t.ok ? 'var(--good)' : 'var(--bad)'} strokeWidth={2} strokeLinecap="round" /></g>)}
    </svg>
    {open && <div className="rip-inst"><Trace f={run.ent} w={w} h={62} on={run.tell === 'ent'} name="Entropy" val={end(run.ent)} /><Trace f={run.len} w={w} h={62} on={run.tell === 'len'} name="Length" val={end(run.len)} /><Trace f={run.careful ?? run.reward} base={run.careful && run.reward} w={w} h={84} on={run.tell === 'acc'} name="Accuracy, re-checked" val={end(run.careful ?? run.reward)} />
      <p><b>{run.cause}</b>{run.act}</p></div>}
  </div>
}
export function FlatCurves() {
  const [open, setOpen] = useState(false)
  return <Figure title="Four flat curves with four different causes" illustrative="Drawn by hand to show the patterns"
    caption="Bars show each attempt's length, and the dashed line is the length limit. Name the cause of each run from its attempts. Then open the instruments: the telling trace is in bold."
    controls={<Button primary={!open} onClick={() => setOpen(!open)}>{open ? 'Hide the instruments' : 'Open the instruments'}</Button>}>
    <Legend items={[{ label: 'Method A', color: A }, { label: 'Method B', color: B }, { label: 'Another method', color: C }]} />
    <div className="rip-flat"><div className="rip-runs">{RUNS.map(r => <Run key={r.name} run={r} open={open} />)}</div></div>
  </Figure>
}
