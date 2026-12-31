# Figure guide

Figures carry much of the teaching. A lesson has 4 to 7 of them, and should be worth opening for its figures alone. They should look like careful editorial graphics: generous, precise, quiet chrome, with the data or mechanism as the only loud thing.

## What makes a figure worth having
- It shows a mechanism, a quantity or a trade-off that is harder to grasp in prose. If one sentence does the job, write the sentence.
- Prefer figures the reader can operate: change a parameter and see the consequence *computed*, not faked. Run the real calculation in the browser where it is small enough (softmax, BPE merges, a tiny bandit or policy-gradient loop, scaling-law fits, memory arithmetic, KL between small distributions). For system design: queues under load, cache hit rates, consistent hashing, replication lag, retries and overload, interleavings of two transactions, cost arithmetic.
- Interaction must answer a question. The caption tells the reader what to try and what to notice.
- The initial state is already informative without touching anything.
- **Vary the forms** across a lesson: a live simulation, a stepped diagram, a data chart from a paper, an annotated real example (actual token text, an actual reward trace), a spatial or matrix view, a side-by-side comparison. No lesson should be a run of boxes and arrows, and no two consecutive figures should have the same form.
- One figure per lesson, usually the first or second, is the **signature figure**: the richest, most polished view of the lesson's central mechanism. Spend the most effort there. Canvas, WebGL (`@react-three/fiber`, `@react-three/drei`) and `motion/react` are available where they genuinely suit the content; 3D only when the content has three meaningful dimensions.

## Focus and visual impact
- One focal element per figure, large enough to dominate. At most two coordinated views. If a figure needs three panels, it is two figures or has too much in it.
- The signature figure should make someone stop scrolling: a spatial, animated or richly drawn view of the mechanism itself, using scale, depth, color and motion with purpose. Neutral greys carry context; saturated color carries the subject.
- Captions: at most about 45 words. Say what to try and what to notice. Explanations of the setup belong in the body text, and conventions belong in labels and legends on the figure.
- Reserve no large blank areas for content that appears later.

## Honesty
- Published numbers: exact values, with `source={{label, url}}`. If you read values off a plot, say "approximate, read from the plot" in the caption.
- Schematic or simulated numbers: `illustrative` (or `illustrative="Simulated in your browser"`). Never pass off a made-up curve as a result.

## No experiments
Content and concepts are what matter. Do not download or run language models, train anything, or run experiments to produce examples. Use made-up or simulated examples chosen to show the idea clearly, and label them `illustrative`. Published numbers with a source are good where a real result is the point. Small calculations inside a figure (softmax, a toy bandit, memory arithmetic) are fine because they run instantly in the browser.

## Look
- Colors come from CSS variables only, in both themes: `--ink --ink-2 --ink-3 --line --line-2 --surface --sunken --accent --neutral --seq-lo --seq-hi --good --warn --bad` and series `--s1`…`--s8` in that order (at most three for scatter plots). `useColors()` gives resolved values for canvas/WebGL. A color means the same entity throughout a lesson.
- One hue light-to-dark for magnitude (`color-mix(in oklab, var(--seq-hi) X%, var(--seq-lo))`); blue/red around neutral for signed values. `--good/--bad` only for outcomes that are good or bad, with a label.
- Text uses ink colors, never series colors. Minimum rendered size 12px. Sentence case, no all-caps labels, no text on top of lines, no overlapping labels.
- 2px lines, bars at most 24px thick with 4px rounded ends, hairline solid gridlines, no dual y-axes, 2px gaps between touching fills. Label directly when possible.
- Do not nest cards in the figure card. Separate parts with space or a hairline.
- Motion explains a change of state; nothing loops or moves for decoration. Simulations start paused, or play once, and always have controls. `useFrameLoop` pauses off screen.
- Works at 390px wide: `Plot`, `LineChart`, `BarChart` and `Tokens` adapt; `Diagram` scrolls sideways. In custom layouts, use CSS grid with `minmax(0, 1fr)` and wrap.
- Keyboard: every control is a real button or input (use the shared ones).

## Shared components: `import { … } from '@/ui'`
Read `src/ui/*.tsx` for exact props and `docs/example-lesson/` for usage.

| Component | Use |
|---|---|
| `Figure` | Frame for every figure: `title` (says what it shows), `caption`, `controls`, `illustrative`, `source`, `narrow` |
| `LineChart`, `BarChart`, `Heatmap`, `DataTable` | Finished charts with tooltip, legend, data table |
| `Plot`, `PlotTip` | Axes and scales only; draw any SVG inside, linear or log |
| `Diagram`, `Box`, `Arrow` | Structure diagrams on a fixed coordinate grid. Keep labels at least 8px inside boxes and off arrows |
| `Stepper` | Steps through a process, text per step, drawing receives the step index |
| `Tokens` | Token chips with heat, category tint, notes, picking |
| `Slider`, `Segmented`, `Toggle`, `Button`, `Player` | Controls |
| `Legend`, `Tex`, `Rich`, `useWidth`, `useColors`, `useFrameLoop`, `rng`, `compact` | Helpers |

`d3`, `motion/react`, `three`, `lucide-react` can be imported directly. Do not edit `src/ui` or any file outside your lesson's folder; lesson-specific pieces live in the lesson's `figures/`.

### Shared by the system design lessons
The queue simulator, the message lanes and the Balcony map live in `src/topics/system-design/shared/`, each with a `README.md`. When an outline names one, import and configure it. Do not rebuild or edit it; report what it lacks.

## Always look at it
`npm run shot -- <lesson-id>` (also `--dark`, `--mobile`) screenshots every figure and the page from the dev server on port 5199 into `.shots/`, and reports errors, overlap and overflow. Open the images. For interactive states, drive the page with a short script that starts its browser with `openBrowser()` from `scripts/browser.mjs` (never launch Playwright directly: it limits how many browsers run at once) and always closes it, and look at at least one changed state of each interactive figure.
