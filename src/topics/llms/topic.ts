import type { Topic } from '../types'
import sections from './curriculum'
const llms: Topic = {
  id: 'llms', title: 'Large language models',
  summary: 'How large language models work, how they are trained, and how post-training turns a text predictor into an assistant, a reasoner and an agent.',
  thread: 'A language model is made by choosing a training signal, optimizing it, and finding out what the signal left unspecified. Each stage in this course answers a gap left by the one before: next-token prediction, demonstrations, preferences, checkable answers, environments, and finally benchmark scores. A second question runs alongside: where a finite compute budget is spent, and what it buys.', accent: { light: '#0c6b74', dark: '#5cc3c9' }, sections,
}
export default llms
