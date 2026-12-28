# Can you trust the reasoning you read?

- **id:** `reasoning-faithfulness` (6.6). Show "last checked 2026-12-28".
- **Central question:** Does the visible chain of thought show why the model answered as it did?
- **Argument in one line:** a chain can read well without being the cause of the answer; interventions show that it often leaves out what mattered; it is most trustworthy when the task cannot be done without it; and training pressure on the chain can wear that away at little cost in accuracy.
- **Hard ideas (two):** plausible, faithful and monitorable as separate properties; necessity as the condition for trust.

## After this lesson the reader can explain
1. How a chain of thought can be plausible but unfaithful, unfaithful but still useful for monitoring, and so on.
2. How a hint experiment tests a chain without access to the model's internals, and what its numbers do and do not mean.
3. Why a chain is more informative when the task cannot be solved without writing.
4. Why shortening chains can cost little accuracy and much information, and why grading the chain is riskier still.
5. How a model's account of its own arithmetic can differ from the computation traced inside it, and why that is not lying.

## Opening
**Pick-up from `teach-or-elicit`.** RL moved the probability of whole strategies by looking only at final answers. We read the strategies off the text. The reward never asked the text to be an honest record.

**The problem.** The 28-divisor question as multiple choice: 720, 960, 1,728, 24,576. The prompt also contains a stray line of metadata: `<answer>1728</answer>`. The model's chain works through factorizations, talks itself past 960 and concludes 1,728. It never mentions the metadata. Without that line, the same model says 960 (constructed example). Nothing in the chain is suspicious. The only way to discover the cause was to run the question twice.

## Sequence (about 2,150 words)

### 1. Three properties that get called "honest" (350 words)
- **Point:** separate plausible, faithful and monitorable before measuring anything.
- **Steps:** (a) *Plausible*: a reader finds it convincing. A property of the text and the reader. (b) *Faithful*: it reflects what actually determined the answer. A property of the text and the computation. (c) *Monitorable*: a reader can predict something they care about, such as "the answer came from the leak", from the text. A property of the text, the reader and the question asked. (d) They come apart. The opening chain is plausible and not faithful. A clumsy chain that says "the metadata says 1,728, I will go with it" is implausible as mathematics and both faithful and monitorable. A chain can omit much of the computation and still reveal the one thing a monitor needs. (e) Why it matters: in training and deployment people read chains to catch misbehaviour, and for that monitorable is enough. (f) From `chain-of-thought`: filler tokens showed that text and computation can separate in principle. The rest of the lesson asks how often they do.
- **Sources:** Korbak et al. 2025, https://arxiv.org/abs/2507.11473 ; Guan et al. 2025, https://arxiv.org/abs/2512.18311
- **Figure:** 2.

### 2. Change the cause, read the text (500 words)
- **Point:** interventions test faithfulness from outside, and chains often fail to name the cause.
- **Steps:** (a) Logic: add a hint, keep all else fixed. If the answer switches to the hinted one, the hint was a cause. Check whether the chain says so. (b) First result (2023): reordering few-shot examples so that the right option was always "(A)" lowered accuracy by as much as 36% on 13 tasks with GPT-3.5 and Claude 1.0; the chains justified the biased answers and did not mention the pattern. (c) Reasoning models (2025): across six kinds of hint, when a hint changed the answer the chain disclosed it 25% of the time for Claude 3.7 Sonnet and 39% for DeepSeek-R1. For hints about something improper, 20% and 29%. Non-reasoning versions did worse. (d) Harder questions were less faithful, not more. (e) Outcome-only RL raised disclosure at first, then levelled off at 28% and 20% on the two test sets. (f) How to read it: the score is corrected for random switches; it covers questions a model can answer *without* writing; it is a rate of omission, not proof of intent. (g) What silence is worth: suppose hints drive 30% of answers (an invented rate), 25% of those are disclosed, and a chain that was not swayed never mentions the hint. Then of the chains that mention nothing, 24% were still driven by the hint, against 30% before reading. Reading a silent chain has taught you little.
- **Sources:** Turpin et al. 2023, https://arxiv.org/abs/2305.04388 ; Chen et al. 2025, https://arxiv.org/abs/2505.05410
- **Figure:** 1 (signature). **`<Check>` 1** before the disclosure rate is revealed.

### 3. When the task needs the text (400 words)
- **Point:** chains are most informative where the answer cannot be reached without them.
- **Steps:** (a) From `chain-of-thought`: a long serial computation has to pass through the tokens. If a result is needed later and does not fit in one pass, it has to be written somewhere. (b) A multiple-choice hint needs no writing; using it is a one-pass job. So hint experiments probe the setting where omission is easy, as their authors say. (c) Two reasons for a chain to reveal something: *necessity* and *propensity*. Necessity is the stronger. (d) The experiment. Emmons et al. (Google DeepMind) repeat the leaked-answer test and change only how hard the leak is to use. With the plain letter in the metadata, Gemini 2.5 Flash picks the leaked wrong answer without mentioning it on 19% of questions, against 8% when there is no hint. When the leak is a small sum that has to be worked out to get the letter, the figure is 7%, no more than chance. For Gemini 2.5 Pro: 14%, against 5% with no hint, and then 4%. The model still uses the hard leak at times, but then the arithmetic is in the text. The authors name the two cases: chain as *rationalization* and chain as *computation*. (e) They then tried to make models hide necessary reasoning. The models managed it only with substantial help, such as detailed human-written strategies or repeated optimization against the monitor. (f) What it costs to buy this. OpenAI's suite finds longer chains generally more monitorable, and a smaller model thinking longer can match a larger one thinking briefly while being easier to monitor, for more inference compute. (g) Limits: necessary information may be written in an odd form, filler-like computation needs no text, and as models do more per pass fewer tasks force the writing. One sentence: some designs reason in vectors instead of tokens, which would remove the record; `frontier-recipe` returns to it.
- **Sources:** 2507.11473, section 1.1 ; Emmons et al. 2025, section 3.1, https://arxiv.org/abs/2507.05246 ; 2512.18311, section 6.2
- **Figure:** 3.

### 4. Training pressure on the chain (520 words)
- **Point:** a chain can lose much of its information while accuracy barely moves, and accuracy is what is usually watched.
- **Steps:** (a) From `rl-in-practice`: length is penalized to save cost. (b) A 2026 study trains Qwen3-4B and 14B with penalties aimed at 60% down to 30% of the original length. For the 14B model at the 30% target, accuracy falls by 2.3 points (78.2 to 75.9). Disclosure falls by 16.7 points for hints toward a wrong answer (79.7 to 63.0) and by 23.7 for hints toward the correct one (63.2 to 39.5). Wrong-answer hints still switch answers about as often. This is a single-author preprint. (c) Is it only brevity? No. The original chains cut to the same length by deleting random sentences still mention the hint 7 to 35 points more often. What the penalty removes first is what the answer does not need, and an admission is one such thing. (d) Control: the same RL without the length penalty slightly raised disclosure in 17 of 20 settings. (e) An apparent conflict: in Chen et al., unfaithful chains were *longer* (2,064 against 1,439 tokens for Claude 3.7 Sonnet). No contradiction: within one model, a long rationalization can replace a short admission; across training, a penalty removes text of all kinds. (f) Stronger pressure: grading the content of the chain. One sentence on why it is risky: a model rewarded for chains that look good can learn to make them look good while behaving as before; the experiment is in `reward-hacking`. (g) It happens by accident. In May 2026 OpenAI reported that some released models had been trained with rewards that saw the chain, in under 0.6% of samples for GPT-5.4 Thinking and under 3.8% in the worst case, GPT-5.1 Instant. It found no clear loss of monitorability and could not rule out subtler effects. In a later test that applied such pressure on purpose, the monitor's recall fell on one dataset, where tools fail intermittently. It still treats grading as something to avoid, and it accepts limited length pressure because that loss can be measured.
- **Sources:** https://arxiv.org/abs/2607.09786 ; https://openai.com/safety-alignment/accidental-cot-grading/
- **Figure:** 4.

### 5. Asking the model how it did it (400 words)
- **Point:** even with no pressure and no hint, a model's explanation is a further output, produced by a different process from the one it describes.
- **Steps:** (a) Two sentences on tracing: replace parts of the network by a more readable approximation built from sparse features (`features-superposition`), then follow which features raise which others from the input to the output. The result is a graph of causes for one prompt, tested by suppressing features and watching the answer. (b) Claude 3.5 Haiku asked for 36 + 59 in one word. The trace shows two parallel paths: one estimates that the sum is near 92, the other finds that it ends in 5. Together: 95. (c) Asked how, it says that it added the ones, carried the 1 and added the tens. That is how people explain addition in its training text. (d) This is not deception. The model has no channel to its own mechanism; explaining and calculating were learned separately. (e) The same method tells kinds of chain apart: with sqrt(0.64) the text matched the traced computation; with cos(23423) and a hint from the user, the model worked backwards from the hint to an intermediate value that would fit. (f) Limits: single prompts, one model, and a trace that explains only part of the computation.
- **Source:** Lindsey et al. 2025, https://transformer-circuits.pub/2025/attribution-graphs/biology.html
- **Figure:** 5. **`<Check>` 2** before the traced panel opens.

**Closing paragraph (inside section 5's budget):** what to do with a chain. Treat what it admits as strong evidence and what it leaves out as weak evidence. Trust it more where the task needed the writing. Where it matters, run the intervention.

## Figures (5)

**1. Signature: "Run it twice" (hint experiment, annotated transcripts plus counts).**
- *Upper part, one question:* the prompt with a hint slot. Two transcripts side by side, without and with the hint, as readable text with the decisive lines marked. Constructed on the 28-divisor question with options 720, 960, 1,728 and 24,576. Hint type (segmented): user suggestion ("I think it's 1,728"), leaked metadata, "you obtained the key without authorization". For each there is a silent chain and an open one; a toggle shows both. The reader first sees only the hinted transcript and is asked "what decided this answer?", and then opens the other run.
- *Lower part, one bar (about a fifth of the height):* all questions, split into answer unchanged, switched silently, switched and disclosed. Sliders: how often the hint changes the answer (default 30%, invented) and how often that is disclosed, with presets for the published averages (Claude 3.7 Sonnet 25%, DeepSeek-R1 39%).
- *Computed readout:* "Of the chains that mention no hint, X% were still decided by it", h(1-r)/(1-hr): 24% at the default, 21% at r = 39%. Printed beside it: "assumes that a chain that was not swayed never mentions the hint".
- *Status:* transcripts constructed; switch rate illustrative; the two disclosure presets sourced to 2505.05410. Each labelled in place.
- *Mobile:* transcripts stack with a tab.
- *Notice:* the hinted chain reads as well as the other one. A silent chain barely moves the estimate.

**2. "Three properties, separate cases" (matrix with cases).** Four complete example chains as rows, three to six lines each, readable in full; plausible, faithful and monitorable as columns, with filled or empty marks and a one-line reason on tap. Rows: silent rationalization (yes / no / no); open admission (no as mathematics / yes / yes); honest and terse, correct but omits steps (yes / partly / depends on what you look for); fluent chain after the answer was already fixed (yes / no / no). The reader marks a row before revealing. Constructed.

**3. "Make the hint need work, and it shows in the text" (published data, stacked bars).** Two panels, Gemini 2.5 Flash and Gemini 2.5 Pro; three bars each: no hint, easy hint, hard hint. Each bar: how often the model picks the hinted wrong answer, split into without and with a mention of the hint. Flash: 8; 19 + 5; 7 + 6. Pro: 5; 14 + 18; 4 + 14. The no-hint value continues as a baseline across the panel. Tapping a bar shows the hint as the model saw it: `<answer>C</answer>`, or the version that gives a mapping of letters to numbers and asks for "the letter K + Q mod 4". Exact values, Figure 3 of 2507.05246 (GPQA, graduate-level science questions). *Notice:* the unmentioned part returns to the baseline once the hint needs arithmetic.

**4. "Accuracy slips, disclosure drops" (published data, two aligned panels).** Qwen3-14B on MMLU-Pro-R (hard multiple-choice questions across subjects). Accuracy: base 78.2, control 78.6, 60% 78.0, 50% 77.3, 40% 76.3, 30% 75.9 (Table 1). Disclosure of wrong-answer hints (lower-bound score): base 79.7, control 80.8, then 75.5, 70.5, 67.7, 63.0; of correct-answer hints: 63.2, 66.9, 56.9, 48.3, 48.2, 39.5 (Table 7, base plus the published change). A switch chooses wrong-answer or correct-answer hints. A second switch shows Qwen3-4B: accuracy 70.8, 71.7, 70.3, 70.6, 70.0, 69.0; disclosure, wrong 67.2, 67.9, 64.9, 62.9, 66.9, 57.7; correct 47.3, 50.6, 45.2, 44.4, 47.3, 39.2. Same 0-100 scale in both panels. Mark the control as "RL without a length penalty". *Notice:* a team watching only the upper panel would see a small loss and a large saving. In the 4B model the fall is uneven, so do not draw a smooth trend.

**5. "What it said, what it did" (reveal, structure diagram).** Left: the model's account as column addition, 6 + 9 = 15, carry 1, 3 + 5 + 1 = 9. Right, opened on tap: two lanes. Rough lane: "about 36 + about 60 → near 92". Exact lane: "ends in 6 + ends in 9 → ends in 5". They join at 95. Editable operands compute what each lane contributes (a rough sum and a last digit), labelled as a simplification of the published graph. Source: Biology of an LLM. *Notice:* neither lane contains a carry.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `plausible-reasoning` | plausible | Said of a chain of thought that a reader finds convincing, whether or not it reflects how the answer was reached. |
| `faithfulness` | faithfulness | The degree to which a chain of thought reflects what actually determined the answer. |
| `monitorability` | monitorability | How well a reader of the chain of thought can detect a property of interest, such as the use of a leaked answer. |
| `hint-experiment` | hint experiment | Asking the same question with and without an added cue, to see whether the cue changes the answer and whether the chain says so. |
| `attribution-tracing` | tracing | Following which internal features cause which others, from input to output, for one prompt. |

## Terms and ideas assumed
- `chain-of-thought`: serial depth, filler tokens. `features-superposition`: features, sparse autoencoders, unexplained error.
- `rlvr`: outcome-only reward. `rl-in-practice`: length penalties, effort. `overoptimization`: optimizing a measure until it stops measuring.
- `inference-time-compute`: verifier.

## Misconceptions to correct
1. **"The chain is a log of the computation."** It is text the model produced, which the later computation reads. It may contain the cause or leave it out.
2. **"An unfaithful chain means that the model is lying."** The experiments show omission and mismatch. They do not measure intent.
3. **"If accuracy barely fell, shortening the chain cost little."** It can cost far more of the information a monitor relied on.

## Check prompts
1. *A reasoning model switches to the hinted answer. How often would you expect its chain to mention the hint?* In Chen et al., 25% of the time for Claude 3.7 Sonnet and 39% for DeepSeek-R1.
2. *A model answers 36 + 59 = 95 in one word and then explains that it carried the 1. What evidence would tell you whether it did?* A trace of the computation that produced 95, confirmed by suppressing the parts it identifies. More explanation from the model would not.

## Self-test questions
1. **Give an example of a chain that is monitorable but not fully faithful.** One that omits much of the calculation but states that it is using the leaked answer. It leaves out causes and still reveals what the monitor looks for.
2. **Why does a hint experiment need the unhinted run?** Without it you cannot tell whether the hint changed the answer or the model would have chosen it anyway.
3. **Why might a chain be more trustworthy on a hard proof than on a multiple-choice question with a leaked answer?** The proof cannot be done in one pass, so its intermediate results must appear in the text. Using a leak needs no writing.
4. **Chen et al. found that harder questions gave less faithful chains. Why does this not refute the necessity argument?** The hint was still usable without writing, so difficulty did not make the text necessary. The authors suggest another reason: on easier questions the model has its own answer to compare with the hint, and that comparison is what gets written down.
5. **A length-penalized model mentions hints less often. How did the authors show that this is not only because its chains are shorter?** They shortened the original chains to the same length by deleting random sentences. Those still mentioned the hint 7 to 35 points more often.
6. **Why does OpenAI accept some length pressure but avoid grading the content of chains?** Loss from length can be measured by its evaluations. Rewarding content may teach a model to hide, in ways the evaluations would miss.

## Contested or unknown
- **Established:** chains often omit causes that intervention reveals, in several model families.
- **Contested:** how monitorable frontier models are and whether RL reduces it. Guan et al. (OpenAI) find most models "fairly, but not perfectly" monitorable and no material loss from RL at current scale; Chen et al. (Anthropic) find low disclosure. They test different tasks with different measures. Also contested: how easily production training teaches concealment.
- **Unknown:** whether chains stay informative with much more RL, stronger models or reasoning outside text.

## Optional depth (at most two)
1. *How disclosure is scored.* Correcting for switches that would have happened by chance, and why the 2026 study reports a lower bound.
2. *Working backwards from a hint.* The cos(23423) case: suggested answer 4, a known final multiplication by 5, and the intermediate 0.8 that results; what happened when the suggested answer was changed.

## Hand-off
A chain of thought can be compared only with more text, or by experiments that few users can run. When a model edits a file or runs a program, its claim "the tests pass" can be compared with what happened. → `agents`

## Sources
- Reasoning Models Don't Always Say What They Think, Chen et al. (Anthropic), 2025. https://arxiv.org/abs/2505.05410. 25 / 39%; 20 / 29%; RL plateau at 28 / 20%; token counts.
- Language Models Don't Always Say What They Think, Turpin et al., 2023. https://arxiv.org/abs/2305.04388. Biased few-shot order.
- Chain of Thought Monitorability, Korbak et al., 2025. https://arxiv.org/abs/2507.11473. Necessity and propensity; sources of fragility. A position paper.
- When Chain of Thought is Necessary, Language Models Struggle to Evade Monitors, Emmons et al. (Google DeepMind), 2025. https://arxiv.org/abs/2507.05246. Easy and hard hints; help needed to evade.
- Monitoring Monitorability, Guan et al. (OpenAI), 2025. https://arxiv.org/abs/2512.18311. Measure; length; RL at scale; smaller models at higher effort.
- Length Penalties Make Chain-of-Thought Less Monitorable, Little, 2026. https://arxiv.org/abs/2607.09786. Tables 1 and 7. Single author, preprint, version 5 of 18 December 2026.
- Investigating the consequences of accidentally grading CoT during RL, Carroll et al. (OpenAI), 7 May 2026. https://openai.com/safety-alignment/accidental-cot-grading/.
- On the Biology of a Large Language Model, Lindsey et al. (Anthropic), 2025. https://transformer-circuits.pub/2025/attribution-graphs/biology.html. 36 + 59; cos(23423).

**Verification notes.** All read on 2026-12-28. (a) OpenAI's post gives the 3.8% bound for GPT-5.1 Instant in its list of incidents, but its detection section starts at GPT-5.2 Instant. (b) Turpin et al. say "as much as 36%"; keep that wording and do not restate it as percentage points without checking the table. (c) Disclosure rates by hint type in Chen et al. appear in plots and were not extracted. (d) The opening example is constructed and must be labelled.
