import { useState } from 'react'
import { Figure, Segmented, Toggle, useWidth } from '@/ui'
import './servers.css'

const PEOPLE = 1000, STOP = 400, EACH = 10, PLACES = PEOPLE / EACH, N = 6, WINNER = 3
type Mode = 'look' | 'insert'

export function NineOclock() {
  const [mode, setMode] = useState<Mode>('look'), [stops, setStops] = useState(false), [ref, W] = useWidth()
  const sends = (s: number) => mode === 'look' || s === WINNER, senders = mode === 'look' ? N : 1
  const got = (place: number) => senders - (stops && place * EACH >= STOP ? 1 : 0)
  // a place is a cluster of up to six tiles, three to a row; the gap between places is far wider than the gap inside one
  const wide = W > 600, cols = wide ? 20 : 10, rows = PLACES / cols, cell = W / cols, tw = Math.min(9, cell * .21), th = tw * .8, g = 1.5, cw = 3 * tw + 2 * g, ch = 2 * th + g, rowH = ch + (wide ? 15 : 12), H = rows * rowH
  const first = got(0), rest = got(PLACES - 1), verdict = first === rest ? (first === 1 ? 'Everyone gets one email' : `Everyone gets ${first} emails`) : rest === 0 ? `${PEOPLE - STOP} people get no email` : `${STOP} people get ${first} emails, ${PEOPLE - STOP} get ${rest}`
  return <Figure title="Six servers wake at nine to send 1,000 reminders" illustrative
    caption="Compare the two rules, then let one sending server stop partway. The rule that prevents duplicates also leaves nobody to finish the work."
    controls={<><Segmented label="Before sending, each server" value={mode} onChange={setMode} options={[{ value: 'look', label: 'looks whether it was done' }, { value: 'insert', label: 'inserts a row' }]} /><Toggle label={`Server ${WINNER + 1} stops after ${STOP} emails`} checked={stops} onChange={setStops} /></>}>
    <div className="nc">
      <ul className="nc-servers">{Array.from({ length: N }, (_, s) => { const halt = stops && s === WINNER
        return <li key={s} className={`${sends(s) ? 'sends' : 'rests'} ${halt ? 'halt' : ''}`}><b>Server {s + 1}</b><span>{mode === 'look' ? 'sees no row' : sends(s) ? 'row accepted' : 'row refused'}</span><em>{halt ? `stops at ${STOP}` : sends(s) ? `sends ${PEOPLE.toLocaleString('en')}` : 'sends nothing'}</em></li> })}</ul>
      <div className="nc-row"><span>Table of jobs</span>{mode === 'insert' ? <code><i>reminders</i><i>today</i><i>started by server {WINNER + 1}</i></code> : <code className="none"><i>no row until somebody has finished</i></code>}</div>
      <div className="nc-end" aria-live="polite"><b className={first === 1 && rest === 1 ? '' : 'bad'}>{verdict}</b><span>{(senders * PEOPLE - (stops ? PEOPLE - STOP : 0)).toLocaleString('en')} emails sent, 1,000 wanted</span></div>
      <div ref={ref} className="nc-people"><svg width={W} height={H} role="img" aria-label={verdict}>
        {Array.from({ length: PLACES }, (_, p) => { const x = (p % cols + .5) * cell - cw / 2, y = Math.floor(p / cols) * rowH + (rowH - ch) / 2
          return <g key={p}>{got(p) ? Array.from({ length: got(p) }, (_, k) => <rect key={k} className={k ? 'more' : 'one'} x={x + k % 3 * (tw + g)} y={y + Math.floor(k / 3) * (th + g)} width={tw} height={th} rx={1.5} />) : <rect className="none" x={x} y={y} width={cw} height={ch} rx={3} />}</g> })}</svg></div>
      <ul className="nc-key"><li>Each place in the grid stands for {EACH} people</li><li><i className="one" />first email</li><li><i className="more" />duplicate</li><li><i className="none" />no email</li></ul>
    </div>
  </Figure>
}
