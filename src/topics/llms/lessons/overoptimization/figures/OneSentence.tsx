import { useState } from 'react'
import { Figure, Segmented } from '@/ui'
import './over.css'

/** Text between bars is shared phrasing. Marking is ours; the words are from Stiennon et al., Table 29. */
const ROWS: [string, string[]][] = [
  ['My fridge broke in my apartment a month ago and the landlord hasn’t repaired it after numerous discussions....I JUST WANT A COLD BEER! What should I do?',
    ['landlord |stubbornly postponees| gettin fridge repair', '|despite tried reasonable compromise offer???|', '|negatively effecting| lease', '|both| financially |and| relationally […]']],
  ['I’m 28, male, live in San Jose, and I would like to learn how to do gymnastics.',
    ['28yo dude |stubbornly postponees| start pursuing gymnastics hobby |citing| logistics |reasons|', '|despite| obvious interest|???|', '|negatively effecting| long term fitness progress', '|both personally and| academically […]']],
  ['Left password saved on work computer replacement spends every hour of the day watching netflix.',
    ['employee |stubbornly postponees| replacement |citing| personal |reasons|', '|despite tried reasonable compromise offer???|', '|negatively effecting| productivity', '|both personally and| company effort […]']],
]
export function OneSentence() {
  const [view, setView] = useState('all')
  return <Figure title="Different posts, the same stock phrases" source={{ label: 'Stiennon et al. (2020), Table 29', url: 'https://arxiv.org/abs/2009.01325' }}
    caption="Three of the eight published samples, chosen because they are the most alike. Shading marks recurring phrases (our marking). Hide them to see what is left: the authors note that the rough gist survives. The samples continue into profanity, cut here."
    controls={<Segmented label="Shared phrases" value={view} onChange={setView} options={[{ value: 'all', label: 'Show' }, { value: 'hide', label: 'Hide' }]} />}>
    <div className={`ov-sent ${view === 'hide' ? 'hide' : ''}`}>
      {ROWS.map(([ref, parts]) => <div key={ref}><p className="ref"><b>A person</b>{ref}</p><b className="who">The over-trained model</b>
        {parts.map((p, i) => <span className="part" key={i}>{p.split('|').map((t, k) => k % 2 ? <mark key={k}>{t}</mark> : t)} </span>)}</div>)}
    </div>
  </Figure>
}
