export const meta = {
  name: 'course-outlines',
  description: 'Write, audit and revise a detailed outline for every lesson',
  phases: [{ title: 'Draft' }, { title: 'Audit' }, { title: 'Revise' }],
}
// args: { root, topic, title, today, sections: [{ id, title, lessons: [{ id, title }] }], notes?: topic-specific instructions for every agent }
const { root: R, topic: T, title: TITLE, today: TODAY } = args
const S = args.sections
const E = { effort: 'medium' }
const READ = `Project: ${R}. Read docs/learner.md, docs/writing-guide.md, docs/figure-guide.md, docs/lesson-format.md and all of docs/topics/${T}/curriculum.md first. Lesson folders are ${R}/src/topics/${T}/lessons/<lesson-id>/ . Today is ${TODAY}. Other agents work in parallel: touch only the files you are told to.${args.notes ? `\n${args.notes}` : ""}`
const list = s => s.lessons.map(l => `${l.id} ("${l.title}")`).join(', ')
phase('Draft')
await parallel(S.map((s, i) => () => agent(`${READ}

Write outline.md for every lesson in section ${i + 1}, "${s.title}": ${list(s)}. The curriculum fixes each lesson's question and boundaries; the outline turns that into a teachable plan that a different person can write from without redoing your thinking. Open the key sources on the web to get exact facts and numbers; note any you could not verify.

Each outline.md contains:
- **After this lesson** the reader can explain: 3-5 concrete statements.
- **Opening**: the actual problem the lesson opens on, and how it picks up from the previous lesson.
- **Sequence**: 4-7 sections in order. For each: working heading, the single point, the reasoning steps that establish it, the concrete example or number used (with source URL), which figure belongs there. The sequence must be one argument, each section needing the one before.
- **Figures**: 4-7, of varied form. For each: what is shown, what the reader changes, what is computed vs sourced vs illustrative, what they should notice. Mark one as the signature figure and specify it in enough detail to build. Avoid repeating a figure idea used in a neighbouring lesson.
- **Terms introduced here** (key, term, definition). Only terms first needed here; use curriculum order to decide ownership.
- **Terms and ideas assumed** from which earlier lesson ids.
- **Misconceptions** to correct (1-3).
- **Check prompts** (1-3) and **self-test questions** (5-7) with short answers.
- **Contested or unknown**.
- **Optional depth**: at most two collapsed blocks.
- **Hand-off**: the open problem that leads to the next lesson.
- **Sources**: title, authors, year, URL, what it supports.
Return one short paragraph per lesson on its argument, plus the list of term keys you own.`, { ...E, label: `outline:${s.id}`, phase: 'Draft' })))
phase('Audit')
const audits = await parallel([
  ...S.map((s, i) => () => agent(`${READ}

You did not write these outlines. Audit outline.md for each lesson of section ${i + 1}, "${s.title}": ${list(s)}. Do not edit. Judge as this learner and as an exacting teacher and domain expert: does the sequence build one argument with no unexplained jump? Too much for one lesson (say what to move or cut) or too thin? Anything the reader already knows? Is each figure doing real teaching, feasible in a browser, honest, varied, and would operating it change understanding? Is the signature figure specific and striking enough? Are facts right (check the doubtful and the load-bearing ones on the web)? Are key ideas missing? Rank by effect on learning; for each give lesson id, problem, concrete fix. No praise.`, { ...E, label: `audit:${s.id}`, phase: 'Audit' })),
  () => agent(`${READ}

Read all outline.md files in curriculum order. Do not edit. Audit continuity across the whole course only: terms used before defined or defined twice (list key, owner, fix); the same explanation, example, figure or misconception given in two lessons (say who keeps it); hand-offs that do not match the next opening; contradictions in numbers or claims; the running examples and recurring questions used inconsistently. For each: lesson ids, problem, concrete fix. Group by section number.`, { ...E, label: 'audit:continuity', phase: 'Audit' }),
  () => agent(`${READ}

Read the Figures part of all outline.md files in order. Do not edit. Audit the visual programme of the course: sameness (too many sliders on a curve, too many boxes and arrows), figures that illustrate instead of teach, missed chances for a truly illuminating view (real computation in the browser, real token text, spatial views, before/after), infeasible ones, and signature figures that are not memorable. For each weak one propose a specific better figure. Group by section number.`, { ...E, label: 'audit:visual', phase: 'Audit' }),
])
phase('Revise')
const out = await parallel(S.map((s, i) => () => agent(`${READ}

Revise the outline.md files of section ${i + 1}, "${s.title}": ${list(s)}. Apply critiques that improve learning; reject those that are wrong. In the course-wide audits act on what concerns your section, and where another lesson must change instead, leave yours alone. Keep the format, keep each file clean with no trace of the revision, and do not pad. Return the main changes and any rejected critique with the reason, in under 250 words.

=== SECTION AUDIT ===
${audits[i]}

=== CONTINUITY AUDIT (whole course) ===
${audits[S.length]}

=== VISUAL AUDIT (whole course) ===
${audits[S.length + 1]}`, { ...E, label: `revise:${s.id}`, phase: 'Revise' })))
return out
