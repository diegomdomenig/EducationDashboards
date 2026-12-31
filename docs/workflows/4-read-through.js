export const meta = {
  name: 'course-read',
  description: 'Read the finished course in order and report problems across lessons',
  phases: [{ title: 'Sections' }, { title: 'Whole course' }],
}
// args: { root, topic, title, today, brief, stage: 'sections' | 'whole', sections: [section id] }
const { root: R, topic: T, title: TITLE, today: TODAY } = args
const S = { type:'object', required:['issues','summary'], properties:{ summary:{type:'string'}, issues:{type:'array', items:{type:'object', required:['lesson','severity','kind','quote','problem','fix'], properties:{ lesson:{type:'string'}, severity:{enum:['high','medium','low']}, kind:{type:'string'}, quote:{type:'string'}, problem:{type:'string'}, fix:{type:'string'} } } } } }
const E = { effort: 'medium', schema: S }
const BASE = `Read-only review. Do not edit any file, start a server or open a browser.
Project: ${R}. Read docs/learner.md, docs/writing-guide.md, docs/topics/${T}/curriculum.md and src/topics/${T}/curriculum.ts (sections and lesson order). Lessons are in src/topics/${T}/lessons/<id>/. Report only what is worth fixing, with an exact quote and a concrete fix, at most 25 issues, most important first. There is no word limit: never report length as such, and propose adding words where an explanation needs them. A short reminder of an earlier idea is good, not repetition. In the summary say candidly how it reads.
`
const SECTION = s => `Read every lesson of section "${s}" in course order, in full: index.mdx, terms.ts, questions.ts, and the visible text and numbers in figures/*.tsx. Skim the section before it first. Each lesson was already audited alone; you are the first to read them together, as the learner will. Look for: the same explanation or example given twice where a link would do; statements or numbers that contradict each other; terms or notation used before they are explained, or changing meaning; hand-offs that promise something the next lesson does not deliver; steps squeezed so tight that this learner would have to stop; sentences dense with numbers or studies where the idea gets lost; fluff; gaps in the thread; claims you know to be wrong.`
const WHOLE = [
  ['learner', `Read the index.mdx of ALL lessons in course order, in full. You are the learner of docs/learner.md. Where did you get lost, have to reread, or lose the thread? Which passages are squeezed, and what words are missing? Where do results come before the idea that explains them? Where is the style mannered or repetitive across lessons (the same opening, closing or rhetorical move)? In the summary, say whether this learner would come out understanding what they asked for: ${args.brief} Name the best and the weakest three lessons.`],
  ['consistency', 'Read the index.mdx of ALL lessons in course order, in full. Do two lessons in different sections give different numbers, dates, definitions or conclusions for the same system, study or concept, or for a recurring example? Is one symbol or term used in two senses? Does a lesson claim that another says something it does not? Is the same thing explained in full twice? Keep notes of facts as you read, compare them at the end, and confirm with grep.'],
]
// Run with stage 'sections', fix what it finds, then run with stage 'whole'.
if (args.stage === 'sections') {
  phase('Sections')
  return await parallel(args.sections.map(s => () => agent(BASE + SECTION(s), { ...E, label: `read:${s}`, phase: 'Sections' }).then(r => ({ section: s, ...r }))))
}
phase('Whole course')
return await parallel(WHOLE.map(([id, q]) => () => agent(BASE + q, { ...E, label: `whole:${id}`, phase: 'Whole course' }).then(r => ({ reader: id, ...r }))))
