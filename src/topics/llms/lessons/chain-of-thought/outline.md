# Chain of thought: computation in tokens

- **id:** `chain-of-thought` (6.1)
- **Central question:** Why does writing intermediate steps let the same weights solve harder problems?
- **Argument in one line:** a forward pass has a fixed number of serial steps; writing a token stores a result where the next pass can read it; so the number of serial steps grows with the text, at the price of errors that also accumulate with the text.
- **Hard ideas (two):** fixed serial depth per token; the transcript as working memory. Everything else is a consequence or a limit.

## After this lesson the reader can explain
1. Why a model with a fixed number of layers cannot perform an arbitrarily long chain of dependent operations before emitting its next token, however large it is.
2. How writing an intermediate result changes the computation: the result leaves the residual stream, becomes a token, and is available to every later pass through attention.
3. Why written steps help on arithmetic, logic and code, and do little for recall or judgement questions.
4. Why long chains fail in a predictable way (accuracy q^L), and why the ability to notice an error matters more than a small gain in q.
5. What the filler-token experiments show: extra positions can add *parallel* computation without meaningful text, so readable text and useful computation can come apart.

## Opening
**Pick-up from `principles-ai-feedback`.** Every judge so far has been an opinion, and opinions can be fooled. Some questions have answers a program can check. Most checkable questions worth training on need several dependent steps, so before using them as a reward (`rlvr`) we need to know what the steps buy.

**The problem.** "How many positive divisors does 7,560 have?" Ask for the number only, and one pass per output token has to factor 7,560, add one to each exponent and multiply. Let the model write `7560 = 2^3 · 3^3 · 5 · 7`, then `4 · 4 · 2 · 2`, then `64`, and each pass has a small job. The weights are identical. What changed?

Remind in one clause that the answer for 360 may simply be remembered (`knowledge-memorization`). 7,560 is met less often, but it does appear in published tables of numbers with many divisors, so do not call it unseen.

## Sequence (about 2,000 words)

### 1. The same weights, given room to write (250 words)
- **Point:** the gain from written steps is large, and no parameter changes.
- **Steps:** (a) The 7,560 opening. (b) The published version: PaLM 540B on GSM8K school word problems goes from 17.9% with answer-only examples to 56.9% with eight examples that show worked steps. (c) This is prompting, so it is in-context learning (`in-context-learning`); nothing was trained. (d) Two controls in the same paper rule out easy explanations: asking for the reasoning *after* the answer performs about like the baseline, so the steps have to come before the answer to help; printing dots in place of the steps also performs about like the baseline, so for these models extra tokens alone were not enough.
- **Example/number:** 17.9 → 56.9, Wei et al. 2022, Table 2 and Figure 5. https://arxiv.org/abs/2201.11903
- **Caveat:** in that paper the gain appeared only at roughly 100B parameters; smaller models wrote fluent but illogical chains. Small models trained on reasoning now do it, so read it as a fact about 2022 models under prompting.
- **Figure:** 1 (signature).

### 2. One pass has a fixed number of serial steps (400 words)
- **Point:** layers are the only place where one operation can depend on the result of another inside a pass, and their number is fixed.
- **Steps:** (a) Recall from `attention-residual-stream`: each layer reads what earlier layers wrote. A chain of dependent operations therefore needs about as many layers as it has links. (b) Width and heads add operations *side by side*, not in sequence. (c) Some long problems are parallel: summing many numbers can be done pairwise, in few rounds. Others have no known shortcut: following a long chain of lookups, tracking a sequence of permutations, simulating a program. Those are called inherently serial. (d) A larger model has more layers, but a constant number. The problem can always be longer.
- **Example:** iterated function. A table f on ten items; compute f(f(f(...x))) for k applications.
- **Honesty note for the text:** "one lookup per layer" is a simplified budget. A network can sometimes find cleverer circuits (composing the table with itself doubles the reach per round). The claim that some problems resist all such shortcuts rests on standard complexity conjectures, not on a proof.
- **Source:** Li et al. 2024, https://arxiv.org/abs/2402.12875 (constant-depth transformers without written steps are limited to a class of shallow parallel circuits).
- **Figure:** 2.

### 3. A written token is a register (450 words)
- **Point:** writing converts the result of a whole pass into input for the next pass, so serial depth becomes layers × steps.
- **Steps:** (a) Follow `4 · 4 · 2 · 2`: it was the output of one pass, and every later pass can attend to it. (b) Name the idea: the transcript is working memory, external to the weights, readable by attention, append-only. (c) A step helps only if it leaves the next pass a smaller job. Quote the measurement from `tokens-and-sampling` (Qwen2.5 1.5B base, divisors of 360): solved examples with bare answers give 24 a probability of 30%; examples that also show the line "(3+1)(2+1)(1+1) =" lower it to 17.5%, because the whole product still has to be worked out in one pass; once "4 × 3 × 2 =" is written as well, 24 has over 99.9%. (d) The formal version: with T written steps, a constant-depth transformer can compute anything a Boolean circuit of size T can (Li et al., Theorem 3.3). Say what it does *not* say: that a trained model finds that computation. It is a statement about what the architecture can express. (e) The bill: each step is a token written serially, the expensive kind of token from `inference-cost`. (f) A second explanation (about 80 words). Training text puts related ideas near each other, so a model has good estimates for neighbouring facts and poor ones for distant facts that never appeared together. A chain joins the neighbours. Prystawski et al. trained small language models on samples from networks of linked variables and found that intermediate steps helped only when the training data was local in this way. This account does not need a shortage of layers. Both effects can operate at once, and the gain in a large model has not been divided between them.
- **Sources:** Li et al. (above) ; Prystawski, Li and Goodman 2023, https://arxiv.org/abs/2304.03843
- **Figure:** 2 continues to serve here (the "written steps" slider is introduced after the "layers" slider).
- **`<Check>` 1** goes at the end of this section.

### 4. Where written steps do not help (220 words)
- **Point:** if the limit is serial computation, problems without it should gain little, and they do.
- **Steps:** (a) A meta-analysis of over 100 papers plus new runs on 20 datasets and 14 models finds average gains from the literature of 14.2 points on symbolic, 12.3 on mathematical and 6.9 on logical tasks, and much less elsewhere. (b) On MMLU (multiple-choice questions across school and professional subjects), answering directly is almost as accurate unless the question or response contains an equals sign. (c) Read-out: recalling a capital city is a lookup; no intermediate result needs storing. (d) Scope: these are prompted models from before most reasoning training, so they show where the *prompt* helps.
- **Source:** Sprague et al., ICLR 2025, https://arxiv.org/abs/2409.12183
- **Figure:** 3.

### 5. Long chains break (350 words)
- **Point:** the same dependence that makes steps useful makes an early mistake fatal, unless the model can notice it.
- **Steps:** (a) If each step is right with probability q and an error is never repaired, a chain of L steps succeeds with q^L. (b) Numbers: q = 0.98 gives 67% at 20 steps and 36% at 50. Raising q to 0.99 gives 61% at 50. (c) Now let the model detect and repair a share d of its errors. The effective error is (1-q)(1-d). With q = 0.98 and d = 0.8, 50 steps succeed 82% of the time. Catching four errors in five is worth more here than halving the error rate. (d) This is why "wait, check that" is a valuable behaviour, and why it costs tokens. (e) Assumptions stated plainly: independent, equally likely errors. Real errors cluster on hard steps.
- **Boundary:** `limits-of-imitation` showed a model entering unfamiliar states; this section is the only place that quantifies multiplied error rates. `agents` refers back here.
- **Figure:** 4. **`<Check>` 2** precedes it.

### 6. Text and computation are not the same thing (300 words)
- **Point:** tokens can carry computation that their text does not describe.
- **Steps:** (a) Return to the dots of section 1. In 2022 models they bought nothing. (b) Pfau et al. trained small models (Llama architecture, 34M parameters) on a constructed matching task, 3SUM. On inputs of length 12, the model reached 100% with meaningless dots before the answer and 66% when answering immediately, which the authors call near-random. On inputs of length 6 it learned the task either way, so the gap appears only when the problem is large enough. (c) Mechanism: each dot is another position at which a parallel piece of work can be done and read later. (d) What it cannot do: dots carry no result forward as text, so they widen the computation and do not lengthen it. In theory they stay within the shallow parallel class; written steps escape it. (e) Learning to use dots needed specific, dense supervision; ordinary chain-of-thought data was not enough. (f) Consequence: accuracy gained from a chain does not by itself prove the text describes the computation. `reasoning-faithfulness` takes this up.
- **Source:** Pfau, Merrill, Bowman 2024, https://arxiv.org/abs/2404.15758
- **Figure:** 5.

Close with the hand-off.

## Figures (5)

**1. Signature: "One question, three amounts of writing" (stepped, annotated example).**
- *Shows:* the 7,560 question solved with 0, 1 and 3 written steps. Three columns (tabs at 390px). Each column is a vertical list of emitted lines. Beside every line, a "work this pass must do" tray holds four operation chips: `find prime factors`, `read exponents and add one`, `multiply in pairs`, `multiply the two results`.
- *0 steps:* one line, `64`, with all four chips stacked in dependency order in a single tray. *1 step:* line `2^3 · 3^3 · 5 · 7` (factor chip), then `64` (the other three). *3 steps:* line `2^3 · 3^3 · 5 · 7`; line `3+1, 3+1, 1+1, 1+1 = 4, 4, 2, 2`; line `4 · 4 = 16, 2 · 2 = 4`; answer `16 · 4 = 64`. Each line has one chip.
- *Reader changes:* a segmented control for the number of written steps, and a player that advances line by line. When a line is emitted its chips leave the tray, the line becomes a token row, and hairline links show which earlier lines the current pass reads. A bar at the foot shows the longest dependent chain inside any single pass: 4, 3, then 1.
- *"Open the factoring chip" (toggle):* factoring is itself serial. The chip unfolds into the divisions 7,560 → 3,780 → 1,890 → 945 → 315 → 105 → 35 → 7, seven in a row, and the bar becomes 10, 7 and 7. A fourth setting, "write the divisions too", brings it back to 1.
- *Editable number:* 360, 7,560 or 9,000 (= 2^3·3^2·5^3, 48 divisors). The factorization, exponents and product are computed in the browser.
- *Status:* arithmetic computed; the assignment of work to passes is schematic (`illustrative="Which work happens in which pass is schematic"`). In reality a line is several tokens and several passes; say so in the caption.
- *Notice:* the total work is the same or larger. What shrinks is the longest chain that has to fit inside one pass.

**2. "How far can one pass get?" (live simulation on a function table).**
- *Shows:* ten items on a circle with arrows for f. A start item and a target k (1-40). Inside a pass, the marker follows one arrow per layer. When the layer budget runs out, the pass ends. If writing is allowed, the current item is written to a strip below and the next pass starts from it.
- *Reader changes:* layers available for this job (1-12), k, number of written steps, shuffle f.
- *Computed:* reachable applications = layers × (written steps + 1); the item reached; correct or not. *Idealized:* one lookup per layer, labelled.
- *Notice:* adding a layer adds a constant; adding a written step adds a whole pass.

**3. "Where the steps help" (data chart).** Horizontal bars of average gain: symbolic 14.2, math 12.3, logical 6.9 (exact, from the text of section 3 of the paper). Beside each bar, one short example question of that kind, written for the figure. The remaining categories appear only in a plot; either digitize them and label "approximate, read from the plot" or add one annotated line quoting the overall finding. Source: 2409.12183. No interaction beyond the tooltip.

**4. "Two hundred chains, and where each one breaks" (simulation; the course's one full error-propagation figure).** 200 chains drawn as horizontal threads, sorted by length survived. Each runs to the right until its first unrepaired error and then turns red; a repaired error shows as a small tick and the thread continues. The share still intact is drawn as a curve along the top, with the exact value (1 - (1-q)(1-d))^L at the chosen length. Main control: detection-and-repair rate d (0-0.95). Second: per-step accuracy q (0.90-0.999). Length marker L up to 200. Defaults q = 0.98, d = 0, L = 50. Seeded; labelled `illustrative="Simulated with independent errors"`. *Notice:* moving d from 0 to 0.8 has the effect of making every step five times more reliable.

**5. "Dots instead of reasoning" (side-by-side comparison).** Three rows of token chips for one small 3SUM instance: immediate answer, written pairwise sums, dots. Right-hand column: result reported in the paper at input length 12 (dots 100%, immediate answer 66%, near-random), with a note that at length 6 both succeed. A toggle marks which rows can solve a *serial* problem in principle: written steps only. Token rows constructed; accuracies sourced to 2404.15758.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `chain-of-thought` | chain of thought | Intermediate steps a model writes out before its answer. Each written step can be read by every later pass. |
| `serial-depth` | serial depth | The length of the longest chain of operations in which each needs the result of the one before. Within one pass it is bounded by the number of layers. |
| `inherently-serial` | inherently serial problem | A problem believed to have no fast parallel shortcut, so its steps must be done one after another. |
| `filler-tokens` | filler tokens | Meaningless tokens, such as dots, written before an answer. They give a model more positions to compute at without recording any result as text. |
| `error-propagation` | error propagation | The way an uncorrected mistake in one step spoils every later step that depends on it. |

## Terms and ideas assumed
- `attention-residual-stream`: residual stream, layers in order, serial generation, causal mask.
- `in-context-learning`: worked examples in the prompt change behaviour with frozen weights.
- `inference-cost`: written tokens cost more than read ones.
- `supervised-fine-tuning`: "reasoning traces" as training data.
- `knowledge-memorization`: recall versus computation.
- `limits-of-imitation`: drift into unfamiliar states.

## Misconceptions to correct
1. **"Asking for steps makes the model try harder."** It gives the computation somewhere to store partial results. Effort as a setting comes in the next lesson.
2. **"A bigger model removes the need to write steps."** More layers move the limit by a constant. Longer problems pass it again.
3. **"If the steps improved the answer, the steps explain the answer."** Filler tokens show that accuracy and readable content can separate.

## Check prompts
1. *You double the number of layers in a model. You could instead let the original write 20 intermediate results. Which extends the longest chain of dependent operations further, and by how much?* Doubling the layers doubles it. Twenty written results give 21 passes, so about 21 times the original.
2. *A model is right 98% of the time at each step. Before moving the slider, estimate its accuracy on a 50-step problem.* About 36% (0.98^50), if no error is ever caught.

## Self-test questions
1. **Why does width not substitute for written steps on an iterated-function problem?** Width adds operations that run side by side. Each application of f needs the previous output, so they cannot run side by side; only more layers or more passes help.
2. **In Wei et al., asking for the reasoning after the answer did not help. What does this rule out?** It rules out that the prompt merely activates relevant knowledge. The answer benefits only when the steps come first and can be read while it is produced.
3. **A theorem says a constant-depth transformer with T written steps can compute any circuit of size T. Why does this not mean that a chatbot can solve any problem if allowed to write enough?** It says that suitable weights exist. Whether training finds them, and whether each step is executed reliably, are separate questions.
4. **Which gains more from written steps: naming the author of a novel, or finding the weekday of a date 1,000 days from now? Why?** The date. It needs dependent arithmetic with intermediate results; the author is a single lookup.
5. **Per-step accuracy is 0.98 over 50 steps. Compare halving the error rate with catching 80% of errors.** Halving gives 0.99^50, about 61%. Catching 80% gives an effective error of 0.4% per step and about 82%.
6. **What can filler tokens add, and what can they not add?** They add positions for parallel work. They carry no written intermediate result, so they do not extend the serial chain across passes.

## Contested or unknown
- **Established:** large gains from prompted steps on math and symbolic tasks; the expressiveness results, conditional on standard conjectures.
- **Contested:** how much of the gain in a large trained model comes from serial computation, how much from joining inferences that training text shows only locally, and how much from the text steering the model toward contexts where correct answers are likely.
- **Unknown:** how far current frontier models use token positions for computation that their text does not mention.

## Optional depth (at most two)
1. *What the theorem says.* Constant depth and constant precision without written steps: inside AC0, constant-depth circuits. With T steps: any circuit of size T. Logarithmically many steps add nothing beyond AC0 in this setting. One paragraph, no proof.
2. *Doubling: when a serial-looking chain is not.* Composing f with itself gives f², then f⁴; k applications in about log2 k rounds if the whole table can be stored. Why this fails when the function is too large to tabulate.

## Hand-off
More tokens buy more serial computation. They can also be spent on several independent attempts. Given a fixed budget and frozen weights, how should the tokens be divided? → `inference-time-compute`

## Sources
- Chain-of-Thought Prompting Elicits Reasoning in Large Language Models, Wei et al., 2022. https://arxiv.org/abs/2201.11903. GSM8K 17.9 → 56.9 with PaLM 540B; the ablations; scale dependence.
- Chain of Thought Empowers Transformers to Solve Inherently Serial Problems, Li, Liu, Zhou, Ma, 2024. https://arxiv.org/abs/2402.12875. Expressiveness with and without steps; small-model experiments.
- Let's Think Dot by Dot, Pfau, Merrill, Bowman, 2024. https://arxiv.org/abs/2404.15758. Filler tokens: 100% on 3SUM and 94% on 2SUM-Transform with a 34M-parameter model; 100% against 66% at input length 12; no benefit in commercial models tested by others.
- Why Think Step by Step? Reasoning Emerges from the Locality of Experience, Prystawski, Li, Goodman, 2023. https://arxiv.org/abs/2304.03843. The rival account of why steps help.
- To CoT or not to CoT?, Sprague et al., ICLR 2025. https://arxiv.org/abs/2409.12183. Where steps help.

**Verification notes.** All numbers above were read in the papers on 2026-12-28, except the small categories in the Sprague figure, which appear only in a plot. The Prystawski claim was read in the abstract. The Qwen2.5 figures are the course's own measurements, reported in `tokens-and-sampling`.
