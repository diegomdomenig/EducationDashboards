import { useState } from 'react'
import { Figure } from '@/ui'
import { REPLY } from './chihuahua'
import './sft.css'

const level = (rank: number) => rank === 1 ? 0 : rank === 2 || rank === 3 ? 1 : 2
const counts = [0, 1, 2].map(l => REPLY.filter(t => level(t[1]) === l).length)
const name = (s: string) => s === '</s>' ? 'end of reply' : s.trim() || '(space)'

const place = (r: number) => r === 0 ? 'below tenth' : ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][r]

/** Tokens grouped into words, so that a line never breaks inside one. */
const WORDS = REPLY.reduce<number[][]>((a, t, i) => { if (!i || t[0][0] === ' ' || t[0] === '</s>') a.push([]); a[a.length - 1].push(i); return a }, [])

export function ChangedTokens() {
  const [sel, setSel] = useState(REPLY.length - 1), [text, rank, top] = REPLY[sel]
  const key = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return
    e.preventDefault(); let j = Math.max(0, Math.min(REPLY.length - 1, sel + d)); if (REPLY[j][0] === ' ') j += d; setSel(j); (e.currentTarget.querySelector(`[data-i="${j}"]`) as HTMLElement)?.focus()
  }
  return <Figure title="“What breed dog is smallest?” The tokens that fine-tuning changed" source={{ label: 'Lin et al. (2023), Llama 2 7B, example 22', url: 'https://allenai.github.io/re-align/tds/llama2/22.html' }}
    caption="The last marker is selected: the base model would have carried on. Pick other tokens to compare. Most of the facts were already its first choice. Fine-tuning moved the greeting, the turn to a caveat, and the decision to stop.">
    <div className="sf-marks"><span><em>plain</em>Base model’s first choice: {counts[0]} of {REPLY.length} tokens</span><span><em className="l1">pale</em>Second or third: {counts[1]}</span><span><em className="l2">bold</em>Lower: {counts[2]}</span></div>
    <div className="sf-reply" onKeyDown={key}>{WORDS.map((word, w) => <span key={w}>{w > 0 && ' '}<span className="w">{word.map(i => { const [t, r] = REPLY[i], lead = t[0] === ' '; return t === ' ' ? null : <button key={i} type="button" data-i={i} tabIndex={i === sel ? 0 : -1} aria-pressed={i === sel} className={`l${level(r)} ${t === '</s>' ? 'stop' : ''}`} aria-label={`${name(t)}, ${r ? `rank ${r}` : 'below rank ten'}`} onPointerEnter={e => e.pointerType === 'mouse' && setSel(i)} onClick={() => setSel(i)}>{t === '</s>' ? 'end' : lead ? t.slice(1) : t}</button> })}</span></span>)}</div>
    <div className="sf-top3">
      <p>{text === '</s>' ? <>The chat model <b>ended its reply here</b>.</> : <>The chat model wrote <b>{name(text)}</b>.</>}<br />The base model ranked that {place(rank)}.</p>
      <div><h5>What the base model expected here</h5>
        {top.map(([t, p], k) => <div key={k} className={k + 1 === rank ? 'chat' : ''}><span>{t}</span><span className="b"><i style={{ width: `${p * .85}%` }} /><em>{p < 1 ? '<1' : p.toFixed(0)}%</em></span></div>)}
        {(rank === 0 || rank > 3) && <div className="chat"><span>{name(text)}</span><span className="b">ranked {place(rank)}</span></div>}</div>
    </div>
  </Figure>
}
