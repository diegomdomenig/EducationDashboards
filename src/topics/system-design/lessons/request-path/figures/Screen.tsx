import type { Shown } from './scene'
import { FAILED } from './scene'
import './request-path.css'

const TEXT: Record<Shown['kind'], [string, string]> = {
  waiting: ['Buying seat 14C…', 'Please wait.'],
  confirmed: ['Seat 14C is yours', 'Order 1001 confirmed.'],
  failed: ['Something went wrong', FAILED],
  unreachable: ['This site can’t be reached', 'The browser’s own message.'],
}
/** The buyer's page, drawn small. Same size whatever it says. */
export function Screen({ kind }: { kind: Shown['kind'] }) {
  const [title, text] = TEXT[kind]
  return <div className={`rp-screen k-${kind}`}><div className="rp-bar" aria-hidden><i /><i /><i /><span>balcony.example</span></div>
    <div className="rp-page"><b>{title}</b><span>{text}</span></div></div>
}
