# Lesson format

`src/topics/<topic>/lessons/<lesson-id>/`

| File | Content |
|---|---|
| `outline.md` | The plan: central question, what the reader can explain afterwards, sequence of ideas, figures, sources |
| `index.mdx` | The lesson. The page adds the title and central question from `curriculum.ts`, so start with the opening paragraph, no `#` heading |
| `figures/*.tsx` | One component per file, each rendering a `<Figure>` |
| `terms.ts` | `export default { key: { term, def } }`. Only terms first introduced here. Later lessons reuse them with `<Term id="key">` |
| `questions.ts` | `export default [{ q, a }]`. 5 to 7 questions that need reasoning, not lookup. Answers of 1 to 4 sentences. Shown at the end and in spaced Review, so each must stand alone |

In `index.mdx`, no import needed: `<Term id>`, `<LessonLink id>` (reads "the RLHF lesson", from the lesson's `short` in `curriculum.ts`, capitalized at the start of a sentence; pass children for other wording), `<Note kind="key|caveat|contested|open|example" title>`, `<Deeper title>` (collapsed optional depth), `<Check q="…">answer</Check>` (a prediction or recall prompt, 1 to 3 per lesson, placed where thinking first helps), `<Sources items={[{title, by, year, url, note}]} />` last. Import figures from `./figures/Name`. Use `##` for sections. Math is `$…$` inline, and `$$` on its own lines for display. In JSX and in `.ts` strings, escape backslashes (`\\frac`). In MDX prose, write `\{` and `&lt;` for literal braces and less-than signs. Leave blank lines around markdown inside components.

`Term`, `Question` text, captions and `Check` questions support `$math$`, `*emphasis*` and `` `code` ``.

Verify with `npm run check -- <lesson-id>` and `npm run shot -- <lesson-id>`.
