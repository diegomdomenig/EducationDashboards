export const meta = {
  name: 'course-lessons',
  description: 'Write, audit (clarity, accuracy, figures) and revise lessons',
  phases: [{ title: 'Write' }, { title: 'Audit' }, { title: 'Revise' }],
}
// args: { root, topic, title, today, lessons: [id], workers, exemplars: 'paths of the lessons that set the standard', polish?: [id], notes?: topic-specific instructions for every agent }
// Before running: a terms.ts for every lesson (from the outlines), and the agents' dev server on port 5199.
const { root: R, topic: T, title: TITLE, today: TODAY } = args
const E = { effort: 'medium' }
const CTX = `Project root: ${R}. Run every command from there, and pass --topic ${T} to npm run check and npm run shot (npm run check -- --topic ${T} <id>). Read docs/learner.md, docs/writing-guide.md, docs/figure-guide.md, docs/lesson-format.md first. Curriculum: docs/topics/${T}/curriculum.md. Other agents are working on other lessons at the same time: only touch files in the one lesson folder you are given. A dev server is already running on http://localhost:5199; do not start or stop servers. Run no experiments, benchmarks or downloads to produce examples: use a hand-written or simulated example labelled illustrative instead. Keep each shell command short (well under a minute). Keep temporary files in a scratch subfolder named after your lesson, since other agents share the scratchpad.${args.notes ? `\n${args.notes}` : ""}`
const PRIORITY = `The reader wants concepts and ideas above all, and likes real facts: sourced results, details of real systems and history that ground an idea, show its scale or make it memorable belong in the lesson. Use judgement. Each fact should attach to the idea being explained; leave out those that interrupt the reasoning or repeat a point already made. The reader should finish with a clear mental model and the evidence behind it. Plain, direct sentences; every step of the reasoning on the page.`
const AUD = { type: 'object', required: ['issues'], properties: { issues: { type: 'array', items: { type: 'object', required: ['severity', 'where', 'problem', 'fix'], properties: { severity: { enum: ['high', 'medium', 'low'] }, where: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' } } } } } }
const write = id => agent(`${CTX}

Write the lesson "${id}" in ${R}/src/topics/${T}/lessons/${id}/. outline.md there is the plan: follow its argument and boundaries, and improve on it where the writing shows a better way. ${PRIORITY}

terms.ts already exists with the terms this lesson owns, and so do those of every other lesson: mark each owned term with <Term id> at its first use, refine its definition if needed, delete it if you end up not using it, and never define a term another lesson owns. Write index.mdx, figures/*.tsx and questions.ts. See docs/example-lesson for component usage. These finished lessons set the standard: ${args.exemplars}. If index.mdx already exists here, an earlier attempt was interrupted: continue from it.

Before writing, read index.mdx (or outline.md if unwritten) of the previous and next lesson so the hand-offs fit. Write the prose first, as one argument, then build the figures; give the signature figure the most care. Make the figures look designed for this content, not assembled from defaults. Then run npm run check and npm run shot (light, --dark, --mobile), open the figure images, drive each interactive figure to at least one other state and look at it, and fix what is wrong. Reread the whole lesson once as the reader and cut everything that does not help them. Return a five-line summary with anything the auditors should know.`, { ...E, label: `write:${id}`, phase: 'Write' })
const audit = id => parallel([
    () => agent(`${CTX}

You did not write the lesson in src/topics/${T}/lessons/${id}/. Audit its writing; do not edit anything. Read index.mdx, the text inside figures/*.tsx, terms.ts and questions.ts slowly from the top as this learner. Find: places where you have to reread, a step in the reasoning that is skipped, a term or symbol used before it is explained, an abstract claim that needs a concrete case, a figure the text does not connect to; and fluff: sentences that add nothing, repetition, throat-clearing, hedging, hype, needless analogies, facts that interrupt the reasoning (relevant, sourced facts are welcome), anything that sounds machine-written. Does the opening pose a real problem and does the lesson answer its central question? Do the questions test understanding? Quote the exact text for each issue and give the replacement wording or say "cut". Only real problems, ranked.`, { ...E, label: `clarity:${id}`, phase: 'Audit', schema: AUD }),
    () => agent(`${CTX}

You did not write the lesson in src/topics/${T}/lessons/${id}/. Audit its technical truth as a senior practitioner in this field; do not edit anything. Check every factual claim, number, attribution and equation in index.mdx, figures and questions against the primary sources on the web (outline.md records what was already verified; spend your effort on claims that are load-bearing, surprising, or changed from it). Check that the code in figures computes what the figure says it does, that illustrative data is labelled, that contested points are presented as contested, that simplifications do not mislead, and that nothing important to the central question is missing. Give source URLs. Only real problems, ranked.`, { ...E, label: `accuracy:${id}`, phase: 'Audit', schema: AUD }),
    () => agent(`${CTX}

You did not write the lesson in src/topics/${T}/lessons/${id}/. Audit its figures and layout as an exacting information designer; do not edit anything. Run npm run shot -- --topic ${T} ${id} (also --dark and --mobile), open every figure image and the page slices, and operate each interactive figure through a short script using openBrowser() from scripts/browser.mjs, looking at extreme and mid states. For each figure: is it clear within seconds what it shows and what to do? Does operating it teach the idea the text claims? Is the default state informative? Is the form right, or would another view explain better? Is it visually excellent: hierarchy, spacing, alignment, colour meaning, legibility at 390px, dark mode, no overlap, clipping, dead space or default look? Broken controls, wrong numbers, layout jumps? Is the signature figure really striking? Only real problems, ranked, with concrete fixes.`, { ...E, label: `figures:${id}`, phase: 'Audit', schema: AUD }),
  ])
const revise = (a, id) => agent(`${CTX}

Revise the lesson in src/topics/${T}/lessons/${id}/ using three independent audits. ${PRIORITY} Fix every high and medium issue unless it is wrong; use judgement on low ones. Prefer cutting and rewording to adding. After the point fixes, reread the lesson from the top as one piece and smooth it, so that nothing reads as patched. Rebuild a figure if it does not earn its place. Finish with npm run check clean of errors, npm run shot in light, --dark and --mobile with no reported problems, and your own look at the figure images. Return: what changed, what you rejected and why, and anything unresolved, in under 150 words.

=== WRITING ===
${JSON.stringify(a[0]?.issues ?? 'audit failed: do this check yourself', null, 1)}
=== ACCURACY ===
${JSON.stringify(a[1]?.issues ?? 'audit failed: do this check yourself', null, 1)}
=== FIGURES ===
${JSON.stringify(a[2]?.issues ?? 'audit failed: do this check yourself', null, 1)}`, { ...E, label: `revise:${id}`, phase: 'Revise' }).then(report => ({ id, report, issues: a.map(x => x?.issues.length ?? null) }))

const polish = id => agent(`${CTX}

The lesson "${id}" is finished and approved. Polish only its figures to meet the current docs/figure-guide.md, especially "Focus and visual impact": captions of at most about 45 words (move anything essential into the body text or onto the figure), fewer panels, one dominant focal element, no blank reserved areas, a more striking signature figure. Keep the figures' ideas, numbers and the lesson's argument. Do not rewrite the prose beyond what a figure change needs. Run npm run check and npm run shot (light, --dark, --mobile), and look at the images. Return a three-line summary.`, { ...E, label: `polish:${id}`, phase: 'Revise' }).then(report => ({ id, report }))

// A few lessons at a time, each carried through to the end, so finished lessons arrive steadily and in order.
const queue = [...(args.polish ?? []).map(id => () => polish(id)), ...args.lessons.map(id => async () => {
  const w = await write(id); if (!w) return { id, report: 'WRITE FAILED' }
  const done = await revise(await audit(id), id); log(`${id} finished`); return done
})]
const results = []
await parallel(Array.from({ length: args.workers ?? 4 }, () => async () => { let job; while ((job = queue.shift())) { try { results.push(await job()) } catch (e) { results.push({ report: 'FAILED ' + e.message }) } } }))
return results
