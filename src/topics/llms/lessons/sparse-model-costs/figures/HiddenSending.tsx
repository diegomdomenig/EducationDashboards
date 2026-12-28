import { Figure } from '@/ui'
import { C } from './model'
import './smc.css'

/* One wave holds the same tokens in every row. Time unit: an H100 computing one wave at 8 bits.
   Peak arithmetic (FLOP/s) and network speed per chip in one direction (bytes/s). H100: 900 GB/s NVLink counts both directions.
   Between servers: one 400 Gb/s card. Rack: NVIDIA's 10 PFLOP/s at 4 bits, 8-bit taken as half.
   Traffic is 3 bytes per number at 8 bits. With 4-bit values the way out takes half a byte, so 2.5 in all (NVIDIA's count). */
const SPAN = 14, H100 = 1.979e15, WORK = 6144
const LINKS = [
  { name: 'H100, inside one server', note: '8-bit', flops: H100, net: 450e9, bytes: 3 },
  { name: 'H100, between servers', note: '8-bit', flops: H100, net: 50e9, bytes: 3 },
  { name: 'Rack of 72 joined chips', note: '8-bit', flops: 5e15, net: 900e9, bytes: 3 },
  { name: 'The same rack', note: 'if weights and vectors were both 4-bit', flops: 10e15, net: 900e9, bytes: 2.5 },
]
/** A wave is sent while the previous one is computed. */
function waves(send: number, work: number) {
  const out: { s0: number; s1: number; c0: number; c1: number }[] = []; let sent = 0, done = 0, start = 0
  while (start < SPAN) { const s0 = Math.max(sent, start), s1 = s0 + send, c0 = Math.max(s1, done), c1 = c0 + work; out.push({ s0, s1, c0, c1 }); sent = s1; done = c1; start = c0 }
  return out
}
const box = (a: number, z: number) => ({ left: `${100 * a / SPAN}%`, width: `${100 * (Math.min(z, SPAN) - a) / SPAN}%` })
const tone = (c: string, i: number) => i % 2 ? `color-mix(in oklab, ${c} 68%, var(--surface))` : c

export function HiddenSending() {
  return <Figure title="A wave stays hidden only if it can be sent before the last one is computed" illustrative="Computed from peak speeds"
    caption="Gaps in the green rows are chips waiting for the network. Compare the last two rows: arithmetic becomes twice as fast, sending hardly changes, and the full row breaks up. Between servers, 50 GB/s is a typical network card."
    source={{ label: 'condition from the DeepSeek-V4 report, section 3.1', url: 'https://arxiv.org/abs/2606.19348' }}>
    <div className="smc-key"><span><i style={{ background: C.send }} />Sending a wave of tokens</span><span><i style={{ background: C.math }} />Computing it</span></div>
    <div className="smc-waves">{LINKS.map(l => {
      const work = H100 / l.flops, send = l.bytes / 3 * H100 / WORK / l.net, w = waves(send, work), busy = Math.round(100 * Math.min(1, work / send))
      return <div key={l.name + l.note} role="img" aria-label={`${l.name}, ${l.note}: computing one wave takes ${work.toFixed(2)} and sending it ${send.toFixed(2)}. The chip computes ${busy}% of the time.`}>
        <p><b>{l.name}</b><span>{l.note}</span></p>
        <div className="track"><div className="send">{w.filter(v => v.s0 < SPAN).map((v, i) => <i key={i} style={{ ...box(v.s0, v.s1), background: tone(C.send, i) }} />)}</div>
          <div className="work">{w.filter(v => v.c0 < SPAN).map((v, i) => <i key={i} style={{ ...box(v.c0, v.c1), background: tone(C.math, i) }} />)}</div></div>
        <strong>{busy}%<small>computing</small></strong>
      </div>
    })}</div>
    <p className="smc-axis">Time runs to the right, on the same scale in every row. Every wave holds the same number of tokens. Shades alternate from wave to wave.</p>
  </Figure>
}
