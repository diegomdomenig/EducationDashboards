# Handoff: adding a course to this site

For the agent who will build the next course, on **system design for software**. It covers what the repo's other docs do not: what the owner wants, how the first course was made, what went wrong, and how to use subagents. Written 2026-12-31, after the 41-lesson LLM course was finished.

The content of the system design course is not decided. The owner will discuss with you what they want to learn. Where this file suggests something about it, that is a suggestion from the previous agent, not a request from the owner.

## The goal

The owner learns topics in depth through custom, visually striking, interactive dashboards. One site holds many topics; each topic is a course with sections and lessons in the left sidebar. Large language models came first.

What they have asked for, and it applies to every topic:

- **Understanding over formulas.** Concepts, mechanisms and trade-offs. They studied math, statistics and computer science, so they can take depth and do not need basics explained slowly.
- **Clear, grounded, direct writing.** No fluff, no embellishment, no unnecessary analogies. This matters to them a great deal.
- **Figures that teach.** Charts, models and interactive visuals that show how something works.
- **A narrative thread.** Each lesson takes up a problem that an earlier one left open.
- **What they don't know to ask for.** Cover what they name, and add the important ideas they did not know existed.
- **A drafting process:** curriculum, then lesson outlines, then lessons, then separate auditors, then revision.
- **No experiments to produce examples.** Use made-up or simulated examples, labelled as illustrative. Real, sourced facts are welcome where they help. Part of the reason was the load on a small laptop, but the main one was that they care about the ideas and not about home-made results. So do not run load tests or set up databases to get numbers for a figure.
- **No word limits.** A lesson is as long as its ideas need.

## Read first

1. `CLAUDE.md`: layout, commands, the steps for adding a topic.
2. `docs/learner.md`, `docs/writing-guide.md`, `docs/figure-guide.md`, `docs/lesson-format.md`: the standards. Every agent that writes or audits a lesson reads these four.
3. `docs/topics/llms/curriculum.md`: what a finished curriculum looks like.
4. Lessons that show the standard, in `src/topics/llms/lessons/`: `next-token-prediction` and `policy-gradients` (the two pilots, approved by the owner) and `rlhf`. Read the files and also look at them in the browser.

## Setup on a new computer

```
npm install
npx playwright install chromium   # browser for the screenshot script
npm run typecheck
npm start                         # build and open
```

- `check` imports TypeScript files directly, so use a recent Node (built with v26).
- Everything was built on macOS. On Windows, use WSL: `npm run dev:agents` sets an environment variable in Unix syntax, and the scripts build Unix-style paths.
- Progress is stored in the browser, so it does not follow the owner between computers, or between the local and the live site.
- `scripts/browser.mjs` allows two browsers at once (`SLOTS = 2`), chosen for 8 GB of RAM. Screenshots were a bottleneck, so raise it on a bigger machine and update the sentence in `docs/figure-guide.md` that mentions the limit.

## Before the curriculum

Talk with the owner first. Useful things to settle: what they already know and have built, why they want this topic (general understanding, work, interviews), what must be covered, what to leave out, and how deep to go.

Then adapt the shared docs, which still assume the LLM course in places:

- `docs/learner.md` lists their background and requests for LLMs. Split it into what is true for every topic and a short section per topic. Do not lose the LLM part.
- `docs/figure-guide.md` has a few LLM-flavoured examples of what to compute in the browser. Add ones that fit system design. The topic suits live simulation: queues under load, cache hit rates, consistent hashing, replication lag, retries and overload.
- `check` and `shot` default to the LLM topic. **Always pass `--topic <topic-id>`**, for example `npm run check -- --topic system-design <lesson-id>`. A forgotten flag gives results for the wrong course.
- The app is written for several topics (topic switcher, accent color, glossary and review), but only one has existed so far. Check the home page, sidebar, switcher and Review with two topics early on.

## The process that worked

Each stage has a script in `docs/workflows/` (described below).

1. **Curriculum.** Three independent proposals with different lenses, one synthesis, three critics (learner, expert, structure), one final revision. The document fixes each lesson's central question and its *boundaries*: what is left to which other lesson. Boundaries are what later stop parallel writers from explaining the same thing. Show the owner the structure before going on.
2. **Data files.** Write `curriculum.ts` and `topic.ts`, and register the topic. Give each lesson a `short` name, which `<LessonLink>` uses in sentences ("the attention lesson"). Full titles read badly there.
3. **Outlines** for all lessons, one agent per section, then an audit per section and two audits across the course (continuity, and variety of figures), then revision. Cheap to fix here, expensive later.
4. **Terms.** Create every lesson's `terms.ts` from the outlines *before* any lesson is written. Each term has one owner. Otherwise parallel writers define the same term twice or link to terms that do not exist.
5. **Two pilot lessons**, taken all the way through and shown to the owner. Pick two of different character. Adjust the guides to their feedback, and only then start the rest. This step set the quality of everything after it.
6. **All other lessons**, each going through write, three parallel audits (clarity, accuracy, figures), and revise. The auditors never wrote the lesson and do not edit it. The reviser may reject a finding if it is wrong.
7. **Section read-through:** one reader per section, then one fixer per section.
8. **Whole-course read-through:** one reader as the learner, one checking consistency, then fixes, then a light phrasing pass.
9. **Final check:** `check`, typecheck, build, and screenshots of every lesson in light, dark and mobile. Test the built app: navigation, marking a lesson complete, Review. Look at every lesson's figures yourself.

### What the read-throughs caught
Lessons that had each passed their own audits still had these problems, which only show when lessons are read together. Tell the writers about them at the start.

- **Repeated formulas.** "You will be able to" was in 29 of 41 openings, and "tempting" introduced a wrong idea in 10 lessons. Agents given the same prompt write alike.
- **Results before ideas.** Some passages listed studies before the claim they support. State the idea, then the one or two results that carry it. Secondary material goes in `<Deeper>`.
- **Squeezed explanations.** Early word budgets made writers compress steps until the reader had to reconstruct them. That is why there are no limits now.
- **Contradictions between lessons:** different numbers for the same fact, and hand-offs that promised something the next lesson did not deliver.

### Devices worth keeping
- A small running example that returns in changing forms, so that each lesson shows up as a change to something familiar.
- A few real systems that recur, so that numbers gain meaning.
- A few named questions that return on purpose, each time with a new claim.

The LLM curriculum shows all three. System design should suit them well.

## Subagents

The owner is happy for you to use as many as you want. For the LLM course they asked for all of them to run on **Opus 5.6 at medium effort**; ask whether that still holds.

**Use them for** independent proposals, writing lessons in parallel, auditing (a fresh reader finds what the writer cannot see), and long reads that would fill your context. The two lesson batches took about 200 agents for 41 lessons, roughly five per lesson.

**Do yourself** the conversation with the owner, decisions about structure, changes to shared code (`src/ui`, `src/app`, `scripts`), small fixes, and the final look. Do not hand your judgement of quality to an auditor.

Practical rules:

- **One owner per file.** Lesson agents edit only their own lesson folder. If one needs a change elsewhere, it reports it and you make it. Two agents editing shared components will break each other.
- **Use a queue, not batches.** When one lesson finishes, the next should start. `3-lessons.js` does this with `workers`. The owner asked for it specifically.
- **One dev server for all agents.** Start `npm run dev:agents` (port 5199, no hot reload) yourself, and tell agents not to start or stop servers.
- **Browsers only through `openBrowser()`** in `scripts/browser.mjs`, which limits how many run at once.
- **Audits return structured issues** (severity, place, exact quote, fix). Ask for real problems only, ranked, without praise.
- **Say what is off limits** in every prompt. An early agent downloaded and ran a language model to get an example and used up the laptop's memory.
- **Check the work, not the report.** Open the screenshots and read some lessons in full.

### Workflow scripts
`docs/workflows/` holds generalized versions of the scripts used for the LLM course, for Claude Code's Workflow tool. The prompts were adapted, and the adapted versions have only been dry-run with fake agents, so read each one before using it. If you have no Workflow tool, the prompts work with ordinary subagents.

| Script | Stage |
|---|---|
| `1-curriculum.js` | Propose, synthesize, critique, finalize |
| `2-outlines.js` | Draft, audit and revise all outlines |
| `3-lessons.js` | Write, audit and revise lessons through a queue. Also use it for the pilots |
| `4-read-through.js` | Read by section, then the whole course. Fixes are up to you |

The arguments are listed at the top of each file. `root` is the absolute path of the repo and `today` is the date, which scripts cannot read themselves.

Run long workflows in the background and keep the owner informed. They like short progress updates: what is finished, what is running, what is left. If a workflow stops, resume it rather than restarting; the writer prompt continues from an existing `index.mdx`.

## Technical notes

- A lesson counts as written once its `index.mdx` exists. Lessons, terms and questions are found by folder, so there is nothing else to register.
- `<Term>` and `<LessonLink>` work within one topic. To point to an LLM lesson from this course, use a normal link such as `/llms/<lesson-id>`.
- `check` errors must be fixed. Its phrasing warnings are prompts to look again, and some are harmless ("lets"). Its list of banned words may flag real technical terms.
- `shot` detects overlapping labels, overflow, tiny text and console errors. It cannot tell whether a figure is good. Open the images.
- KaTeX is held at 0.16 on purpose. Do not upgrade it in passing.

## Git

- The GitHub repo is **public**. Keep names, email addresses, keys and personal details out of it, including in `docs/learner.md`.
- **Pushing to `main` deploys the live site** (see "Hosting" in `CLAUDE.md`). Build the new course on a branch, such as `system-design`, which also keeps the work backed up. Merge to `main` when the owner says it is ready to be public.
- Commit and push when the owner asks. Two computers now use this repo, so pull before starting and before pushing.
- If a large push fails with HTTP 400, `git -c http.postBuffer=157286400 push` fixed it last time.
- The first agent's saved memory stays on the other computer. Its contents that matter are in this file; save the owner's preferences to your own memory.
