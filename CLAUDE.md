# Study dashboards

A personal learning site: many topics, one app. Vite, React, TypeScript, MDX. No backend; progress is in localStorage.

- `docs/learner.md` who it is for. `docs/writing-guide.md`, `docs/figure-guide.md`, `docs/lesson-format.md` the standards for all lessons. Read them before writing or editing a lesson.
- `docs/topics/<topic>/curriculum.md` the reasoned curriculum. `src/topics/<topic>/curriculum.ts` the same structure as data, used by the sidebar.
- `src/topics/index.ts` topic registry. `src/app` shell and pages. `src/ui` shared components. `src/styles.css` tokens.

## Commands
`npm run dev` (develop), `npm start` (build and open), `npm run check [-- lesson]` (types, references, structure, phrasing), `npm run dev:agents` then `npm run shot -- <lesson> [--dark] [--mobile]` (screenshots on port 5199), `npm run typecheck`.

## Hosting
Live at https://study.diegodomenig.com (Cloudflare Workers static assets, `wrangler.jsonc`). Pushing to `main` builds and deploys it within about a minute, so push only finished work. The site is public.

## Adding a topic
1. Draft `docs/topics/<topic>/curriculum.md`: thread, sections, lessons, boundaries, dependencies. Have it critiqued (learner, expert, structure) and revise.
2. Create `src/topics/<topic>/curriculum.ts` and `topic.ts` (own accent color) and register it in `src/topics/index.ts`. The topic switcher appears once there are two topics.
3. Write `outline.md` for every lesson, audit them together for overlap and order, revise.
4. Write each lesson, then audit it separately for clarity and fluff, technical accuracy against sources, and figures (looking at screenshots). Revise.
5. Read the whole topic in order for continuity.
