import { useState } from 'react'
import { Figure, Segmented, useWidth } from '@/ui'
import './api.css'

type Event = 'none' | 'arrive' | 'delete'
type Ask = 'page' | 'cursor'
/** The list goes on below the rows that are drawn. */
const START = Array.from({ length: 13 }, (_, i) => 1012 - i), SIZE = 4, ROWS = 10
const AFTER: Record<Event, number[]> = { none: START, arrive: [1014, 1013, ...START], delete: START.filter(n => n !== 1011) }
const H = 36, GAP = 5, STEP = H + GAP, TOP = 30

export function MovingList() {
  const [event, setEvent] = useState<Event>('arrive'), [ask, setAsk] = useState<Ask>('page'), [ref, width] = useWidth()
  const first = START.slice(0, SIZE), now = AFTER[event], from = ask === 'page' ? SIZE : now.findIndex(n => n < first[SIZE - 1])
  const second = now.slice(from, from + SIZE), twice = second.filter(n => first.includes(n)), deepest = second[SIZE - 1]
  const missed = now.filter(n => n < first[0] && n > deepest && !first.includes(n) && !second.includes(n)), fresh = now.filter(n => n > first[0])
  const narrow = width < 560, w = narrow ? width : width - 200, card = narrow ? 84 : 170, x1 = 0, x2 = narrow ? w * .44 : w - card - 92, y = (i: number) => TOP + i * STEP
  const height = TOP + ROWS * STEP + 20, before = START.slice(0, ROWS), shown = now.slice(0, ROWS)
  const say = (n: number) => twice.includes(n) ? 'seen twice' : missed.includes(n) ? 'never seen' : fresh.includes(n) ? 'new' : ''
  return <Figure title="Page 2 of a list that has moved" illustrative="Illustrative"
    controls={<><Segmented label="Between the two requests" value={event} onChange={setEvent} options={[{ value: 'none', label: 'nothing happens' }, { value: 'arrive', label: 'two orders arrive' }, { value: 'delete', label: '1011 is deleted' }]} />
      <Segmented label="The second request says" value={ask} onChange={setAsk} options={[{ value: 'page', label: 'page 2' }, { value: 'cursor', label: 'after 1009' }]} /></>}
    caption="Lines follow each order from the first request to the second. “Page 2” always means places 5 to 8, whatever stands there. “After 1009” moves with order 1009.">
    <div ref={ref} className="am">
      <svg width={w} height={height} role="img" aria-label={`The second request returns ${second.join(', ')}. Seen twice: ${twice.join(', ') || 'none'}. Never seen: ${missed.join(', ') || 'none'}.`}>
        <text className="am-h" x={x1} y={14}>{narrow ? 'Request 1' : 'At the first request'}</text><text className="am-h" x={x2} y={14}>{narrow ? 'Request 2' : 'At the second request'}</text>
        {before.map((n, i) => { const j = now.indexOf(n), a = x1 + card + 3, b = x2 - 3, m = (a + b) / 2
          return j >= ROWS ? null : j < 0 ? <g key={n} className="am-gone"><path d={`M${a} ${y(i) + H / 2}h14`} /><path d={`M${a + 18} ${y(i) + H / 2 - 5}l10 10m0 -10l-10 10`} /></g>
            : <path key={n} className={`am-line ${twice.includes(n) ? 'bad' : ''}`} d={`M${a} ${y(i) + H / 2}C${m} ${y(i) + H / 2} ${m} ${y(j) + H / 2} ${b} ${y(j) + H / 2}`} /> })}
        {before.map((n, i) => <g key={n} transform={`translate(${x1} ${y(i)})`}><rect className={`am-card ${first.includes(n) ? 'one' : ''}`} width={card} height={H} rx={8} /><text className="am-n" x={narrow ? card / 2 : 14} y={H / 2 + 5} textAnchor={narrow ? 'middle' : undefined}>{n}</text></g>)}
        <rect className="am-window" x={x2 - 6} y={y(from) - 5} width={card + 12} height={SIZE * STEP + 5} rx={12} />
        {shown.map((n, i) => { const tag = say(n), bad = twice.includes(n) || missed.includes(n)
          return <g key={n} className="am-row" style={{ transform: `translate(${x2}px, ${y(i)}px)` }}>
            <rect className={`am-card ${missed.includes(n) ? 'missed' : twice.includes(n) ? 'twice' : second.includes(n) ? 'two' : first.includes(n) ? 'one' : ''}`} width={card} height={H} rx={8} />
            <text className="am-n" x={narrow ? card / 2 : 14} y={H / 2 + 5} textAnchor={narrow ? 'middle' : undefined}>{n}</text>
            {tag && <text className={`am-tag ${bad ? 'bad' : ''}`} x={card + 16} y={H / 2 + 5}>{tag}</text>}</g> })}
        {[x1, x2].map(x => <text key={x} className="am-h" x={x} y={TOP + ROWS * STEP + 14}>older orders …</text>)}
      </svg>
      <div className="am-side"><dl className="am-sum" aria-live="polite">
        <div className={twice.length ? 'bad' : ''}><dt>Seen twice</dt><dd>{twice.join(' and ') || 'none'}</dd></div>
        <div className={missed.length ? 'bad' : ''}><dt>Older orders never seen</dt><dd>{missed.join(', ') || 'none'}</dd></div>
        <div><dt>Error reported</dt><dd>none</dd></div>
      </dl>
      <ul className="am-key"><li><i className="one" />received by the first request</li><li><i className="win" />returned by the second request</li></ul></div>
    </div>
  </Figure>
}
