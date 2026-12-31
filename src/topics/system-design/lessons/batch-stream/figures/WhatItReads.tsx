import { useState } from 'react'
import { Figure, Legend, Segmented } from '@/ui'
import './batch.css'

type Ask = 'month' | 'one'; type Lay = 'row' | 'col'
const ORDERS = 6e6, ORDER = 5000, NEED = 16, FIELDS = 100
const size = (b: number) => b >= 1e9 ? `${b / 1e9} GB` : b >= 1e6 ? `${b / 1e6} MB` : `${b / 1e3} KB`

export function WhatItReads() {
  const [ask, setAsk] = useState<Ask>('month'), [lay, setLay] = useState<Lay>('row')
  const month = ask === 'month', all = month && lay === 'row', read = month ? ORDERS * (lay === 'row' ? ORDER : NEED) : ORDER
  const places = month ? (lay === 'row' ? 'the whole table, end to end' : '2 columns, each in one stretch') : lay === 'row' ? '1 place' : `${FIELDS} places, one in each column`
  return <Figure title="A month of orders, and the part a report needs" illustrative="Illustrative sizes; areas to scale"
    caption="Change the layout and the report reads a sliver 300 times smaller. Then ask for one full order: now the row layout is the better one, because that order lies in a single place."
    controls={<><Segmented label="Question" value={ask} onChange={setAsk} options={[{ value: 'month', label: 'the month’s sales by show' }, { value: 'one', label: 'one full order' }]} /><Segmented label="What is stored together" value={lay} onChange={setLay} options={[{ value: 'row', label: 'each order' }, { value: 'col', label: 'each column' }]} /></>}>
    <Legend items={[{ label: 'read from disk', color: 'color-mix(in oklab, var(--s1) 55%, var(--surface))' }, { label: 'needed for the answer (outlined)', color: 'var(--ink)', shape: 'line' }]} />
    <div className="bs-table">
      <p className="across">one wide row per order, 5 KB</p>
      <p className="down">6 million orders</p>
      <div className="sheet" data-lay={lay} data-all={all || undefined}>
        {month && <i className="need" style={{ width: `${100 * NEED / ORDER}%` }} />}
        {!month && <i className="one" data-cut={lay === 'col' || undefined} />}
        <span className={month ? 'tell' : 'tell low'}>{month ? <><b>Show and price.</b> The outlined sliver at the left edge is all the report uses{all ? ', and the whole area is read' : ' and all that is read'}.</> : <><b>One order.</b> Drawn far too thick: at this scale it would be invisible.</>}</span>
      </div>
      <dl><div><dt>Read from disk</dt><dd>{size(read)}</dd></div><div><dt>Where it lies</dt><dd className="words">{places}</dd></div></dl>
    </div>
  </Figure>
}
