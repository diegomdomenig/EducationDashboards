import type { Topic } from '../types'
import sections from './curriculum'
const systemDesign: Topic = {
  id: 'system-design', title: 'System design',
  summary: 'How software systems are put together, why they break as they grow, and how to choose, explain and judge a design, including one written by an AI agent.',
  thread: 'Every design choice fixes one problem and creates another. The course starts with one server and one database, and adds a part only after something has broken without it: more servers, copies of data, queues, limits, boundaries between teams. Two questions run alongside: what it takes to run, change and pay for a design, and how to tell a sound design from one that only reads well.', accent: { light: '#4b4fae', dark: '#a9adf5' }, sections,
}
export default systemDesign
