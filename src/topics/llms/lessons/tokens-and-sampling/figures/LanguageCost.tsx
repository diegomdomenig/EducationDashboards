import { useState } from 'react'
import { DataTable, Figure, Segmented, useWidth } from '@/ui'
import './ts.css'

const ROWS: [string, number, number, number][] = [['English', 33, 33, 33], ['Spanish', 58, 44, 38], ['Chinese', 86, 50, 35], ['Arabic', 120, 88, 44], ['Hindi', 296, 182, 54], ['Burmese', 726, 512, 134], ['Shan', 762, 601, 300]]
const TOKENIZERS = [{ value: 1, label: 'GPT-2 (2019)' }, { value: 2, label: 'GPT-4 (2023)' }, { value: 3, label: 'GPT-4o (2024)' }] as const

function Cells({ n, total }: { n: number; total: number }) {
  const [ref, w] = useWidth(560), pitch = w < 420 ? 6 : 8, per = Math.floor(w / pitch), s = pitch - 1.5
  const path = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) d += `M${(i % per) * pitch} ${Math.floor(i / per) * pitch}h${s}v${s}h${-s}z`; return d }
  return <div className="c" ref={ref}><svg width={per * pitch} height={Math.ceil(total / per) * pitch} aria-hidden><path d={path(n, total)} fill="var(--line)" /><path d={path(33, n)} fill="var(--accent)" fillOpacity={.62} /><path d={path(0, 33)} fill="color-mix(in oklab, var(--accent) 70%, var(--ink))" /></svg></div>
}

export function LanguageCost() {
  const [t, setT] = useState<1 | 2 | 3>(1)
  return <Figure title="The same sentence, one square per token"
    source={{ label: 'UDHR translations, counted with OpenAI’s tiktoken', url: 'https://efele.net/udhr/' }}
    controls={<Segmented label="Tokenizer" options={TOKENIZERS} value={t} onChange={setT} />}
    caption="Article 1 of the Universal Declaration of Human Rights. The first 33 squares, the length in English, stand out in each row. Step through the three tokenizers: squares that empty are tokens saved, and the gap shrinks a great deal but does not close.">
    <div className="ts-lang">{ROWS.map(r => <div key={r[0]}><span>{r[0]}</span><Cells n={r[t]} total={r[1]} /><span className="n"><b>{r[t]}</b>{r[0] !== 'English' && ` ${(r[t] / 33).toFixed(1)}× English`}</span></div>)}</div>
    <DataTable head={['Language', 'GPT-2', 'GPT-4', 'GPT-4o']} rows={ROWS} />
  </Figure>
}
