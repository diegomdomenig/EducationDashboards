import { useMemo, useState } from 'react'
import { Figure, Player, Segmented } from '@/ui'
import { useReplay } from '../../../shared/queue/views'
import { limit, REFILL, RUN, SENDS, SERVERS, SIZE, type Client, type Down, type Where } from './limits'
import './overload.css'

const one = (v: number) => v >= 99.5 ? '100' : v < .05 ? '0' : v.toFixed(1).replace(/\.0$/, '')
const DOWN = { no: 'works', open: 'down: let through', closed: 'down: refuse' } as const

export function GreedyClient() {
  const [where, setWhere] = useState<Where>('split'), [down, setDown] = useState<Down>('no'), [who, setWho] = useState<Client>('greedy')
  const both = useMemo(() => ({ greedy: limit('greedy', where, down), honest: limit('honest', where, down) }), [where, down])
  const { t, playing, setPlaying, reset, ref } = useReplay({ from: 22.4, until: RUN, speed: 1 }), run = both[who], shared = where === 'shared'
  // a mark stays longer for the client that sends few requests, or there would seldom be one to see
  const stay = who === 'honest' ? 1.5 : .3
  // state of every bucket, and the latest request at every server
  const last = Array<{ t: number; ok: boolean; level: number } | null>(SERVERS).fill(null); let pool = { t: 0, level: run.size }
  for (const c of run.calls) { if (c.t > t) break; last[c.server] = c; pool = c }
  const fill = (c: { t: number; level: number } | null) => c ? Math.min(run.size, c.level + (t - c.t) * run.refill) / run.size : 1
  const Row = ({ c, name, allowed }: { c: Client; name: string; allowed: number }) => { const r = both[c], sends = SENDS[c], pass = Math.min(1, r.through / r.sent)
    return <div className="ov-client"><div className="top"><b>{name}</b><span>sends {sends} a second</span></div>
      <div className="track"><i style={{ width: `${pass * 100}%` }} /></div>
      <div className="res"><b>{one(pass * sends)}</b> let through{pass < .995 ? <>, <b>{one((1 - pass) * sends)}</b> refused</> : null}. Allowed: {allowed}.</div></div> }
  return <Figure title="One limit of 10 a second, counted on 56 servers" illustrative="Simulated in your browser"
    controls={<><Segmented label="Where the count is kept" value={where} onChange={setWhere} options={[{ value: 'each', label: 'Full limit on each' }, { value: 'split', label: 'A 56th on each' }, { value: 'shared', label: 'One shared count' }]} />
      <Segmented label="Show the requests of" value={who} onChange={setWho} options={[{ value: 'greedy', label: 'Greedy client' }, { value: 'honest', label: 'Honest client' }]} />
      <Player playing={playing} onPlaying={setPlaying} onReset={reset} /></>}
    caption="Compare the two clients under each arrangement. Full limits stop nobody. Divided limits stop the greedy client and also turn away a third of what the honest one sends. Then break the shared count.">
    <div ref={ref} className="ov-limits">
      <div>
        <p className="ov-lab">56 servers{shared ? '' : ', each with its own bucket'}</p>
        <div className="ov-servers" role="img" aria-label={`56 servers. ${who} client: ${one(run.through)} requests a second let through.`}>
          {last.map((c, i) => { const f = shared ? 0 : fill(c), hot = c && t - c.t < stay; return <span key={i} className={hot && !c.ok ? 'refused' : ''}><i style={{ height: `${f * 100}%` }} />{hot && <u className={c.ok ? 'ok' : 'no'} style={{ opacity: 1 - .75 * (t - c.t) / stay }} />}</span> })}
        </div>
        <div className="ov-foot">{!shared && <span><i className="lvl" />tokens left</span>}<span><i className="dot ok" />let through</span><span><i className="dot no" />refused</span></div>
      </div>
      <div className="ov-side">
        {shared ? <div className={`ov-pool ${down}`}><p className="ov-lab">Shared bucket for this client</p>
          <div className="big"><i style={{ width: `${down === 'no' ? fill(pool) * 100 : 0}%` }} /><span>{down === 'no' ? `${Math.floor(fill(pool) * SIZE)} of ${SIZE} tokens` : 'no answer'}</span></div>
          <Segmented label="The shared count" value={down} onChange={setDown} options={(['no', 'open', 'closed'] as const).map(v => ({ value: v, label: DOWN[v] }))} /></div>
          : <div className="ov-pool"><p className="ov-lab">Bucket on the first server</p>
            <div className="big"><i style={{ width: `${fill(last[0]) * 100}%` }} /><span>{where === 'each' ? `${Math.floor(fill(last[0]) * SIZE)} of ${SIZE} tokens` : fill(last[0]) >= 1 ? '1 token' : `${Math.floor(fill(last[0]) * 100)}% of a token`}</span></div>
            <p className="rule">{where === 'each' ? <>It holds {SIZE} tokens and gets {REFILL} a second. All 56 together let through up to {REFILL * SERVERS} a second.</> : <>A new token takes {(SERVERS / REFILL).toFixed(1)} seconds. Only a full bucket holds a whole one, and anything less refuses.</>}</p></div>}
        <Row c="greedy" name="Greedy client" allowed={10} /><Row c="honest" name="Honest client" allowed={10} />
        <p className="ov-lab">Averages over one minute.<br />Extra time per request: {shared ? '1 ms' : 'none'}.</p>
      </div>
    </div>
  </Figure>
}
