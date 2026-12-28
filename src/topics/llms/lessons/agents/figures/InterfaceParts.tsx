import { BarChart, Figure } from '@/ui'
import './agents.css'

const less = 'var(--neutral)', pct = (v: number) => `${v.toFixed(1)}%`
export function InterfaceParts() {
  return <Figure title="Change one part of the interface and the same model solves fewer bugs" narrow source={{ label: 'SWE-agent, Tables 1 and 3', url: 'https://arxiv.org/abs/2405.15793' }}
    caption="Share of 300 bug reports resolved by GPT-4 Turbo. One task is a third of a point.">
    <div className="ag-parts">
      <BarChart label="Full design" max={18} format={pct} rows={[{ label: 'Full design', note: '100-line view, checked edits, last 5 results', value: 18, color: 'var(--accent)' }]} />
      <h5>One part changed</h5>
      <BarChart label="One part changed" max={18} format={pct} rows={[
        { label: 'Keep every result', note: 'instead of the last 5', value: 15, color: less },
        { label: 'Edits not checked', note: 'syntax errors go through', value: 15, color: less },
        { label: 'Show 30 lines', note: 'instead of 100', value: 14.3, color: less },
        { label: 'Show the whole file', note: 'instead of 100 lines', value: 12.7, color: less },
        { label: 'No edit command', note: 'edit through the shell', value: 10.3, color: less },
      ]} />
      <h5>Whole design removed</h5>
      <BarChart label="Whole design removed" max={18} format={pct} rows={[{ label: 'Command line only', note: 'a standard shell', value: 11, color: less }]} />
    </div>
  </Figure>
}
