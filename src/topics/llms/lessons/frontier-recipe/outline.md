# Reading a frontier recipe, and what nobody knows yet

- **id:** `frontier-recipe` (8.4). Show "last checked 2026-12-28". The page is dated and meant to be updated.
- **Central question:** Given a technical report, can you explain why each choice was made, and see what the report leaves out?
- **Argument in one line:** a recipe is a chain of answers to problems that the reader has already met, driven by cost, by stability or by what the training signal misses; a report shows results more readily than reasons and leaves out most of the data and comparisons; what no report can supply marks the open problems.
- **Hard ideas (two):** sorting a report into decisions, results, claims and omissions; the signal table read as one repeated pattern.
- **Main case:** DeepSeek-V4 (report dated 26 April 2026). Contrasts: Olmo 3 (December 2025), Kimi K3 (2026).
- **Working rule:** the reader predicts before each reveal. No concept is taught again; each links to its lesson.

## After this lesson the reader can explain
1. Why DeepSeek-V4 has each of its main parts, and which earlier problem each one answers.
2. How to tell a measured result from a claim, and what comparison would be needed to turn one into the other.
3. What three reports disclose and what they withhold, and how that limits what can be learned from each.
4. What each training signal left unspecified, and why the next stage exists.
5. What evidence would settle some of the largest open questions.

## Opening
**Pick-up from `worst-case-behaviour`.** Choices have been taken one at a time. A team makes them together.

**The problem.** The abstract of the DeepSeek-V4 report packs into a few lines: 1.6 trillion parameters with 49 billion active, a hybrid of two kinds of compressed attention, a new residual connection, the Muon optimizer, more than 32 trillion tokens, and a million-token context at 27% of the compute and 10% of the cache of the previous model. At the start of the course this was a list. Before reading on, choose any three items and say what problem each solves. (https://arxiv.org/abs/2606.19348)

## Sequence (about 2,200 words, plus the opening)

### 1. Follow the money: choices driven by cost, and by keeping the run alive (520 words)
- **Point:** most of the architecture follows from one goal, cheap long outputs. A few parts exist because the run would otherwise fail.
- **Steps:** (a) State the goal in the report's own logic: reasoning and agents produce very long sequences, and attention cost stands in the way. (b) Reader predicts the consequences: compress the past (one attention type merges every 4 tokens and then selects, the other merges every 128 and reads all); use a few experts per token; in post-training, train with expert weights rounded to 4 bits so that they can be served that way; train an extra head that predicts one token further ahead, which can supply drafts. (c) One clause each, linked to `long-context-attention`, `mixture-of-experts`, `inference-cost`. (d) These choices depend on each other. Cheap long context makes long reasoning affordable in RL, and lets the model keep its earlier reasoning across an agent's turns. (e) Contrast: K3 pursues the same goal with a fixed-size state in three of every four attention layers. Olmo 3 is a dense 32B model, for which openness matters more than serving cost. (f) *Stability, one paragraph:* Muon, constrained residual connections, and ordinary attention for the first trillion tokens before sparse attention is added. Loss spikes returned after rollbacks. They went together with extreme values in the expert layers, so the team computed routing from slightly older weights and clamped activations. The report calls the mechanism an open question, and says that keeping many validated parts to reduce risk made the design complex. A recipe records what a team dared to change. Links: `training-run`, `sparse-model-costs`.
- **Figure:** 1 (signature).

### 2. Say what you want: choices driven by the signal (430 words)
- **Point:** post-training is a sequence of repairs to signals.
- **Steps:** (a) Data: templated and machine-made pages are filtered out, with collapse as the stated risk; agent data is added in mid-training. (b) Specialists by domain and by effort, each SFT and then RL with a group baseline; different length penalties and context sizes give different effort levels. (c) Work with no answer key: no conventional scalar reward model; rubric-guided data and a judge that is the policy itself, trained by RL on judging. The reader is asked for the risk before the gain: a judge that shares the policy's blind spots (`principles-ai-feedback`, `rubric-rewards`). (d) Merge: more than ten teachers, reverse KL on the student's own text, over the full vocabulary, because estimates from the sampled token alone were noisy. This replaced the mixed RL stage of the previous model. (e) Agreement between reports is informative. K3, built independently, also trains domain-by-effort experts (nine), uses a judge that writes rubrics, and merges by on-policy distillation. Olmo 3 instead runs SFT, DPO, then RL in one line. Two labs agreeing is still not a comparison.
- **Figure:** 2. **`<Check>` 1.**

### 3. Results, claims and silence (480 words)
- **Point:** sort every sentence of a report by the evidence that comes with it.
- **Steps:** (a) *Result with a comparison:* base models tested in one framework with the same settings. Pro beats its predecessor on SimpleQA Verified (short factual questions), 55.2 against 28.3. On BigCodeBench (writing programs) it scores 59.2 against 63.9, a fall that the summary sentence ("most reasoning and code benchmarks") passes over. Read tables, not summaries. (b) The smaller sibling says more about the recipe. V4-Flash has 13B active parameters against 37B in V3.2, and is ahead on 17 of the 24 rows. Size cannot explain that. (c) *Result without attribution:* architecture, data and token count still all changed together. The table shows that V4 is better, not which change did it. (d) *Evidence cited elsewhere:* the report shows no run without Muon or without the constrained residual connections, but it cites separate papers on both. Then ask: at what scale, and inside which recipe, was that evidence obtained? (e) *Claim:* that Muon gave *this* model "faster convergence and improved training stability". It may be true; the report does not show it. K3 illustrates a stronger form: scaling curves for whole recipes, and separate tuning of each learning-rate schedule before comparing them. (f) *Conditions:* 80.6% on SWE-bench Verified comes from an in-house harness with two tools and 500 steps, two months after OpenAI had declared the test contaminated (`evaluation`). (g) *Silence:* no proportions of the data mixture, no SFT set size, no RL compute, no training cost, no word on contamination checks, and no evaluation of safety or attacks. K3 does not state its number of pretraining tokens. Silence is not evidence that something was not done. (h) Olmo 3 is the counterexample: data, code, checkpoints and logs are released, with the time spent on each stage. It costs $2.75M at a rental price, which excludes failed experiments, people and the search for the recipe.
- **Figure:** 3. **`<Check>` 2.**

### 4. One pattern, eight signals (300 words)
- **Point:** complete the table from the first lesson.
- **Steps:** (a) `next-token-prediction` named the first four signals: the next token, demonstrations, comparisons, and a reward from a checker or a judge. The course has since added four: an environment's end state, a judge with written criteria, a teacher's opinion of each token, and a benchmark score. (b) Now add what each left unspecified. The next token: which voice to use. Demonstrations: what this model knows, and which of two answers is better. Comparisons through a learned reward: whatever that reward gets wrong. A program that checks: everything it does not test. An environment's end state: which step mattered, and whether the check was gamed. A judge with criteria: whatever it credits wrongly. A teacher: what the teachers got wrong. A benchmark: everything it does not measure. (c) The pattern: choose a signal, optimize it hard, discover what it did not say, add another signal. (d) The last row differs. Evaluation is also the instrument with which the other gaps are found. When it fails, the loop runs blind.
- **Figure:** 4, before step (b).

### 5. What nobody knows yet (470 words)
- **Point:** three problems that no better recipe of the present kind clearly solves, each with the evidence that would settle it. Three more are in figure 5.
- **A. Can checking keep up with the models?** Stage: RL and evaluation. For: monitoring cut successful hacks in Qwen's coding RL from 28.6 to 0.6% while honest success rose from 40.2 to 60.5%. Against: the same authors argue that no fixed reward stays effective as the policy improves. *Would settle:* a verifier frozen while a series of stronger models trains against it, with an independent audit of the gap at each step.
- **B. Can anyone say in advance what training will carry over?** Stage: all of post-training. For: broad misbehaviour after narrow training runs through a feature that can be found inside the model, and the broad solution is measurably cheaper (`training-generalization`). Against: experts did not predict the effect, and every known case was found by testing afterwards. The same gap leaves the worst case unbounded: a search can show a failure, and nothing yet shows that none is left (`worst-case-behaviour`). *Would settle:* predictions registered before training, from the data and the starting model alone, for behaviour in situations that the data never touches, scored over many different trainings.
- **C. Must reasoning be written down?** Stage: architecture, and with it oversight (`reasoning-faithfulness`). Feeding vectors back instead of tokens reached 34.1% on grade-school mathematics with GPT-2, against 42.9% for written steps and 16.5% for none. A 2026 looped design came within 1.5 points of written steps at 3B while cutting the time spent thinking 2.5 to 6.9 times. It was trained on written steps. *Would settle:* the same gain at the scale and difficulty where long written reasoning matters now, together with a test of whether a monitor still catches what it catches in text.
- **Learning after deployment, one sentence:** the weights are frozen once the model is released, and whether they could safely go on learning (continual learning) is a card in the figure.
- **Figure:** 5.
- **Close:** two or three plain sentences: how to use figure 1 and the five labels on the next report. No summary of the course and no farewell.

## Figures (5)

**1. Signature: "Take a part out" (V4 drawn to scale, with parts that can be removed).**
- *Shows:* the model as one drawing with quantities to scale: a block for all 1.6T parameters with the 49B active ones filled; the memory that holds the weights; and two curves, compute per token and cache size against context length, for V3.2 and V4-Pro.
- *Primary control:* "remove this part", for eight parts: compressed attention, experts (few active), 4-bit expert weights, extra prediction head, constrained residual connections with the stability fixes, Muon, effort modes, reasoning kept across turns. Removing a part changes the quantity it governs, and dims the parts that lose their point. Without compressed attention, the V4 curves are replaced by those of V3.2, and 1M context, reasoning kept across turns and long agent episodes dim. Without 4-bit rounding the expert memory doubles. Without few active experts, all 1.6T are used per token. Parts that govern no published number (Muon, residual connections) say "the report gives no number for this".
- *Second control:* context length, 0 to 1M tokens.
- *Prediction:* for four of the parts, the reader first picks which quantity or part will change. Each part then shows the problem it answers, the price paid, whether the reason is stated or inferred, and a link to its lesson.
- *Data:* curves read from Figure 1 of the report, labelled "approximate, read from the plot"; exact at 1M: V4-Pro 27% of the compute and 10% of the cache of V3.2, V4-Flash 10% and 7%. Weight memory: about 1.6 TB at 8 bits and about 0.8 TB at 4 bits if every parameter were stored that way, computed here; in fact the 4-bit format is for the routed experts, so the caption says "upper bound on the saving". Dependencies are hand-coded from the report and labelled as our reading.
- *Mobile:* parts as a list of toggles above, one quantity at a time below. *Keyboard:* every part is a button.
- *Notice:* one part, compressed attention, holds up more of the others than any other.

**2. "Three recipes side by side" (aligned pipelines, matrix with gaps).** Columns: Olmo 3 32B, DeepSeek-V4-Pro, Kimi K3. Rows: size (32B dense; 1.6T, 49B active; 2.8T, 104B active), pretraining tokens (5.5T in the first phase, then mid-training and long context; 33T; not stated), inputs (text; text; text, images and video from the start in one stream), mid-training, attention, learning-rate schedule (cosine, cut off at 5.5T tokens, then linear decay in the later stages; constant with a cosine decay near the end; cosine), SFT, preference stage (DPO; none described; none described), RL, work without an answer key, merge (none; more than ten teachers; nine teachers), effort control, data released (yes; no; no), compute stated (yes; no; no). "Not stated" is drawn as a hatched cell. Toggle: "show only what differs", "show only what is missing". *Notice:* the least capable model is the one that teaches most about how it was made.

**3. "The table behind the summary sentence" (dot plot of 24 base-model scores, then four labelled sentences).** Rows: the benchmarks of the report's Table 1. Dots: V3.2 (37B active), V4-Flash (13B), V4-Pro (49B), with active parameters in the legend. Only V3.2 is shown at first. The reader marks up to three rows where they expect Pro to fall, then reveals. Beyond the report's own tolerance of 0.3, two fall: BigCodeBench 63.9 to 59.2 and CMath 92.6 to 90.9. A switch adds Flash: ahead on 17 rows, level on one (GSM8K), behind on six, most clearly BigCodeBench (56.8) and MATH (60.5 to 57.4). Beside the plot, four short excerpts with section numbers, each to be given one of five labels: result with comparison, result without attribution, evidence cited elsewhere, claim, disclosed uncertainty. Excerpts: the summary sentence on the table; the 27% and 10% (computed from the design); Muon's convergence; the open question on mechanisms. The reveal shows the evidence present and the missing experiment. Keep each quotation to one sentence or less and check it against the PDF. *Notice:* the largest gains are in factual knowledge.

**4. "What each signal left out" (closing chain with real failures).** Eight links from the next token to the benchmark, each with a failure met in the course: a base model that answers a question with more questions; an assistant that invents a fact it never stored; the fridge summary that a learned scorer loved; a right final answer that earns full reward whatever the reasoning said; `if n == 36: return 9`, which passes the tests; a teacher's mistake copied by the student; a correct repair rejected by a hidden test. For three of them (the fridge summary, `return 9`, the rejected repair) the reader first picks the signal that allowed it. Then each link opens to the general gap in one line, the lesson where it was met, and the stage that answered it, drawn as the arrow into the next link. The last link has no next stage and leads to figure 5. Failures from the lessons; gaps fixed by the curriculum table.

**5. "Open questions, and what would settle them" (question map).** Six cards on a line of stages from pretraining to deployment: verification; predicting what training carries over; reasoning outside text; learning after deployment; does skill from checkable work carry over to work that cannot be checked; how to divide compute between pretraining and RL. Each opens to evidence for, evidence against, an experiment that would settle it, and who could run it (anyone, or only a lab with a large budget).
- *Reasoning outside text* adds: looped models of 1.4B and 2.6B match ordinary ones of 4B and 8B on most of their authors' tests.
- *Learning after deployment.* For: twenty facts written one after another into Qwen3 models left 46% of questions about earlier facts correct when each fact came in varied wording. Against: with repeated fixed wording, 1%. So the variety of the data decided most of it. And a model that changes in use is no longer the model that was tested. Would settle: months of sequential updates with old abilities, new ones and safety measured throughout, against the same model with a searchable memory.
- *Last two:* evidence comes from `rubric-rewards`, `distillation` (weak transfer to unseen environments) and `teach-or-elicit` (the chess study).
- A date is printed on each card. *Notice:* several of the decisive experiments are affordable; others need compute or data that only closed labs have.

**5. "Open questions, and what would settle them" (question map).** Five cards on a line of stages from pretraining to deployment: verification; learning after deployment; reasoning outside text; does skill from checkable work carry over to work that cannot be checked; how to divide compute between pretraining and RL. Each opens to evidence for, evidence against, an experiment that would settle it, and who could run it (anyone, or only a lab with a large budget). For the last two, evidence comes from `rubric-rewards`, `distillation` (weak transfer to unseen environments) and `teach-or-elicit` (the chess study). A date is printed on each card. *Notice:* several of the decisive experiments are affordable; others need compute or data that only closed labs have.

## Checklist: every V4 choice and where it was taught
| Choice in the report | Driver | Lesson |
|---|---|---|
| More than 32T tokens (33T for Pro) for this size | cost | `scaling-laws` |
| Filtering templated and generated pages | signal | `data-mixtures-synthetic`, `web-to-corpus` |
| Agent data late; growing sequence length | signal | `mid-training` |
| Mixture of experts, 6 of 384 routed per token plus one shared; bias-based balancing | cost | `mixture-of-experts` |
| Fixed (hash) routing in the first three expert layers | stability | `mixture-of-experts` |
| Two compressed attention types, interleaved; short window beside them | cost | `long-context-attention` |
| Dense attention first, sparse later | stability | `long-context-attention`, `training-run` |
| Constrained residual connections (mHC) | stability | `sparse-model-costs` |
| Muon, with AdamW for embeddings, output layer and norms | stability, cost | `training-run` |
| Constant rate, then cosine decay; growing batch | stability | `training-run` |
| Routing computed ahead; clamped activations | stability | `sparse-model-costs` |
| Multi-token prediction | cost | `inference-cost` |
| 4-bit expert weights, with quantization-aware training in post-training | cost | `inference-cost` |
| Cache stored on disk for shared prefixes; auxiliary tasks that reuse the cache | cost | `inference-cost` |
| Bit-exact kernels for training and inference | stability | `long-horizon-rl` |
| Specialists by SFT, then GRPO | signal | `rlvr`, `long-horizon-rl` |
| Effort modes by length penalty and window | cost | `rl-in-practice` |
| Rubrics and a policy that judges itself | signal | `rubric-rewards` |
| On-policy distillation, reverse KL, full vocabulary | signal | `distillation` |
| Reasoning kept across turns when tools are used | signal, cost | `agents` for context as the only state; gloss: earlier reasoning stays in the context so that it need not be redone, at the price of more tokens |
| New tool-call format | signal | `agents` |
| Sandboxes; resumable rollouts | cost | `rl-environments`, `long-horizon-rl` |

## Terms introduced here
| key | term | definition |
|---|---|---|
| `technical-report` | technical report | A developer's own account of how a model was built and how it performs, usually without outside review. |
| `open-weights` | open weights | Said of a model whose parameters can be downloaded, while its data and training code may stay private. |
| `continual-learning` | continual learning | Learning new things over time without losing earlier ones. |
| `latent-reasoning` | latent reasoning | Carrying out intermediate steps in internal vectors instead of written tokens. |
| `looped-model` | looped model | A model that passes its state through the same layers several times before producing output. |

## Terms and ideas assumed
All lessons in the checklist, plus `next-token-prediction` (the first four signals), `loss-and-capability` (ablations, comparing scaling curves), `limits-of-imitation`, `overoptimization` and `reward-hacking` (failures in figure 4), `teach-or-elicit` (dividing compute), `reasoning-faithfulness` (monitorability), `evaluation`, `training-generalization`, `worst-case-behaviour`.

## Misconceptions to correct
1. **"If a frontier model uses a technique, the technique works."** It means that the team kept it. Without a comparison, here or in a cited paper at a similar scale, it may be neutral, or carried along to reduce risk.
2. **"Open weights means an open recipe."** V4 and K3 release weights and withhold the data and most of the comparisons.
3. **"The final run's cost is the cost of the model."** It leaves out experiments, failed runs, data and people.

## Check prompts
1. *V4 uses the policy itself as the judge for work with no answer key. Name one gain and one risk.* Gain: judging uses the model's full reasoning, and few human labels are needed. Risk: what the policy cannot see in its own work, the judge cannot see either.
2. *V4-Pro beats V3.2 on most benchmarks. What can you conclude about the new residual connections?* Nothing on their own. Size, data, attention, optimizer and tokens changed as well.

## Self-test questions
1. **Name three V4 choices that follow from the cost of long outputs, and one that does not.** Compressed attention, few active experts, 4-bit weights. The filtering of templated pages follows from the training signal.
2. **What would turn "Muon improved stability" from a claim about V4 into a result?** Matched runs of this recipe with and without it, each with its own tuning, at more than one scale. A cited paper helps to the extent that its scale and recipe are close.
3. **Two labs independently merge specialists by on-policy distillation. How strong is that as evidence?** It suggests that the method is practical at scale. Labs read each other's reports and neither shows an alternative tuned as carefully, so it is not evidence that the method is best.
4. **A report does not mention contamination checks. What may you conclude?** That it gives no evidence on the point. The checks may have been made or not.
5. **In the signal table, what do the rows have in common?** Each signal specifies less than what is wanted, and strong optimization exposes the difference. The next stage adds a signal aimed at that difference.
6. **Why does learning after deployment make evaluation harder?** The tested model and the model in use are no longer the same, so testing has to continue along with learning.
7. **Why would a gain in reasoning without text worry someone who monitors agents?** The written chain is a source of evidence about what the model is doing. Without it, they must rely on actions and internals.

## Contested or unknown
- **Established:** what V4, K3 and Olmo 3 report as their pipelines.
- **Contested:** which parts of these recipes carry the gains; whether latent reasoning can replace text at scale; whether the limits of verification are fundamental or a matter of effort.
- **Unknown:** the data mixtures, RL budgets and failed experiments of nearly all frontier models; how closed labs' recipes differ from these.

## Optional depth (at most two)
1. *A reading order for any technical report.* Tables of configuration first, then the data section, then the ablations and the papers cited in their place, then the evaluation settings (the three questions of `evaluation`, and whether the model could tell that it was being tested), then the abstract.
2. *Olmo 3's 56 days.* Stage by stage: 5.5T tokens in about 44 days, two mid-training runs in about 1.5 days, long context about 1 day, post-training about 9 days, most of the last spent on repeated runs because the theory for tuning RL is less developed.

## Hand-off
None: the course ends at current research. The last element on the page is figure 5 with its dates, followed by the sources.

## Sources
- DeepSeek-V4, DeepSeek-AI, 2026. https://arxiv.org/abs/2606.19348. Abstract; Figure 1; sections 4.1-4.3 (data, setup, stability, Table 1); 5.1-5.3; 6 (limitations).
- Olmo 3, Olmo Team, 2025. https://arxiv.org/abs/2512.13961. Timeline and cost; releases.
- Kimi K3 technical report, Kimi Team, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Sections 2.4, 3.1-3.3, 4.1.
- The Verification Horizon, Qwen Team, 2026. https://arxiv.org/abs/2606.26300. 28.57 to 0.56%; 40.22 to 60.53%.
- Can a Language Model Continually Learn Facts in its Weights?, O'Neill et al., 2026. https://arxiv.org/abs/2607.11020. 1% against 46% after twenty writes, Qwen3-4B and 8B. (Added.)
- Coconut, Hao et al., 2024 (v4 August 2026). https://arxiv.org/abs/2412.06769. Table 1: 34.1, 42.9, 16.5.
- Looped transformers (LOTUS), Fan et al., 2026. https://arxiv.org/abs/2606.31779. 3B; 2.5 to 6.9 times.
- Looped language models (Ouro), Zhu et al., 2025 (v6 October 2026). https://arxiv.org/abs/2510.25741. 1.4B and 2.6B against 4B and 8B.

**Verification notes.** Read on 2026-12-28. (a) "Not stated" and "not mentioned" rest on a search of the extracted text: in V4 no occurrence in the body of ablation, contamination, safety, jailbreak, training cost or scaling law; in K3 no pretraining token count and no occurrence of contamination or safety. Figures were not searched. Confirm in the PDF before publishing any "does not say". (b) K3's report does describe one comparison for its image encoder, two learning-rate schedules, and independent tests of cyber abilities; do not write that it has no ablations or no risk assessment. (c) The V4 paper calls itself a preview; look for a later version. (d) Olmo 3 cost: $2.75M is the authors' figure at $2 per H100-hour. (e) "Within 1.5 points" is the paper's figure for the main variant; another variant is within 1. (f) Claims about Muon elsewhere belong to `training-run`; do not add new ones here. The report cites Jordan et al. 2024 and Liu et al. 2025 for Muon and Xie et al. 2026 for the residual connections; open them before saying at what scale they tested. (g) The rows for V4 in figure 2 need the preference-stage cell checked: the text describes SFT and then RL and names no DPO stage. (h) The counts in figure 3 (17, 1 and 6 of 24 rows) are ours, from Table 1, with its tolerance of 0.3.
