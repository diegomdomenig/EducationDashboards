import { BarChart, Figure } from '@/ui'

export function WordList() {
  return <Figure narrow title="Share of documents removed by one list of banned words" source={{ label: 'Dodge et al. 2021, section 5.3', url: 'https://arxiv.org/abs/2104.08758' }}
    caption="Documents in C4, grouped by the dialect of English they most resemble, as estimated by a model trained on tweets. The first two groups are very small: each makes up under 0.1% of the final corpus.">
    <BarChart label="Share removed by dialect" max={.5} format={v => `${+(100 * v).toFixed(1)}%`} rows={[{ label: 'African American English', value: .42, color: 'var(--s7)' }, { label: 'Hispanic-aligned English', value: .32, color: 'var(--s7)' }, { label: 'Other English', value: .072, color: 'var(--neutral)' }, { label: 'White-aligned English', value: .062, color: 'var(--neutral)' }]} />
  </Figure>
}
