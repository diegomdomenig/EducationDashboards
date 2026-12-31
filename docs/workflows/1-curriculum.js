export const meta = {
  name: 'course-curriculum',
  description: 'Design, critique and finalize a course curriculum',
  phases: [{ title: 'Propose' }, { title: 'Synthesize' }, { title: 'Critique' }, { title: 'Finalize' }],
}
// args: { root, topic, title, today, brief, lenses: [[name, instruction] x3] }
const { root: R, topic: T, title: TITLE, today: TODAY } = args
const ROOT = R
const E = { effort: 'medium' }
const CTX = `Project: ${ROOT}. A personal learning site; this topic is "${TITLE}". Read ${ROOT}/docs/learner.md and ${ROOT}/docs/writing-guide.md first. Today is ${TODAY}; use web search (load WebSearch via ToolSearch if needed) to check what is current, not only your memory.
The course: ordered sections, each with ordered lessons, shown in a left sidebar. Each lesson has one central question and several custom interactive figures, and is as long as its ideas need. Concepts over formulas. A narrative thread must run through it: each lesson should be motivated by a problem an earlier one left open, and no lesson may depend on something taught later. Add important ideas the learner did not know to ask for.
What the user asked for in this topic: ${args.brief}`
// [name, instruction]. Choose three that disagree usefully for this topic: following how the thing is built, how it is best taught, and what experts know that newcomers miss.
const lenses = args.lenses
phase('Propose')
const props = (await parallel(lenses.map(([k, p]) => () => agent(`${CTX}\n\nYou are one of three independent curriculum designers. Your lens: ${p}\n\nReturn a full proposal in markdown: the narrative thread, then every section (why it exists, why here) and every lesson (title, central question, 4-7 key concepts, what it depends on, what it leaves open, best figure idea, key sources with URLs). End with topics you left out and why.`, { ...E, label: `propose:${k}` })))).filter(Boolean)
phase('Synthesize')
const FILE = `${ROOT}/docs/topics/${T}/curriculum.md`
await agent(`${CTX}\n\nThree designers proposed curricula, below. Synthesize the best single curriculum, resolving disagreements by what will help this learner understand most. Don't average or concatenate: decide. Check that each lesson has one central question, a load that fits the length, and a clear boundary with its neighbours. Write it to ${FILE}: narrative thread; then sections and lessons, each lesson with kebab-case id, title (specific, plain), central question, key concepts, boundary notes (what is left to which other lesson), depends on, leaves open, figure ideas, key sources with URLs. End with "Deliberately left out". Return a one-paragraph summary.\n\n${props.map((p, i) => `=== PROPOSAL ${lenses[i][0]} ===\n${p}`).join('\n\n')}`, { ...E, label: 'synthesize' })
phase('Critique')
const critics = [
  ['learner', 'Simulate being this exact learner, going lesson by lesson in order. Where are you lost, bored, overloaded, or told something you already know? Which term is used before it is taught? Where does the thread break? Is each lesson worth its place?'],
  ['expert', 'You are a senior practitioner in this field. What important idea is missing, outdated, wrongly framed, over-weighted or under-weighted today? Are the requested topics treated with proper depth? Verify doubtful claims on the web.'],
  ['structure', 'You are an instructional designer. Check dependencies formally (list each concept, where taught, where first used), overlap between neighbouring lessons, section balance, overstuffed lessons to split, thin ones to merge, and titles that are vague.'],
]
const crit = (await parallel(critics.map(([k, p]) => () => agent(`${CTX}\n\nCritique the curriculum at ${FILE}. Do not edit it. ${p}\n\nBe specific and rank issues by how much they hurt learning. For each: location, problem, concrete fix. Skip praise. Say plainly if something needs no change.`, { ...E, label: `critique:${k}` })))).filter(Boolean)
phase('Finalize')
return await agent(`${CTX}\n\nRevise the curriculum at ${FILE} using the critiques below. Accept what improves learning, reject what doesn't (critics can be wrong or conflict). Rewrite the file completely so it reads as one clean final document with no trace of the revision process; keep the per-lesson format. Re-check the dependency order yourself after editing. Then return the structured outline, which must match the file exactly.\n\n${crit.map((c, i) => `=== CRITIQUE ${critics[i][0]} ===\n${c}`).join('\n\n')}`, { ...E, label: 'finalize', schema: {
  type: 'object', required: ['thread', 'sections', 'decisions'], properties: {
    thread: { type: 'string' }, decisions: { type: 'string', description: 'main critiques accepted and rejected, and why' },
    sections: { type: 'array', items: { type: 'object', required: ['id', 'title', 'summary', 'lessons'], properties: {
      id: { type: 'string' }, title: { type: 'string' }, summary: { type: 'string', description: 'one sentence' },
      lessons: { type: 'array', items: { type: 'object', required: ['id', 'title', 'question'], properties: { id: { type: 'string' }, title: { type: 'string' }, question: { type: 'string', description: 'central question, one sentence' } } } } } } } } } })
