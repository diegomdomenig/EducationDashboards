# Outline: What falling loss tells you, and what it doesn't (`loss-and-capability`)

**Central question:** How do teams decide that one recipe is better than another without training both at full size?
**Two hard ideas:** the nonlinear map from loss to task scores; comparing recipes by whole scaling curves. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. Why loss from two labs cannot be compared, and what a fair comparison holds fixed.
2. How a base model, which does not answer questions reliably, is scored by likelihood and few-shot prompts.
3. How a smooth improvement per token becomes a sudden jump in exact-match accuracy.
4. What survives of "emergence" after the metric is corrected, and what remains disputed.
5. Why a recipe is judged by its scaling curve, retuned for each option, and not by one small run.

## Opening
Lesson 3.3 could size a run for a fixed recipe. A team has two recipes, say a new data filter and the old one, and can afford perhaps a few percent of the final budget to choose. Three things stand in the way: loss is measured on someone's choice of text, users care about tasks and not loss, and the better recipe at small scale can lose at large scale. Take them in that order.

## Sequence (about 2,100 words)

### 1. A loss is always a loss on something (370 words)
- **Point:** loss is the most sensitive instrument available, and valid only within one test set and tokenization.
- **Reasoning:** it averages over millions of tokens, so tiny differences are measurable. It changes with test text, tokenizer (loss is per token) and training mixture. A model trained on more code has lower loss on code with no other change. OpenAI's example (22 Nov 2026): about 0.99 for GPT-3.5, about 0.91 for GPT-4, about 0.76 for a recent model, all on a fixed snapshot of its own codebase. What can be read from it: the ordering is informative; the distance to the floor is unknown, as the post says; and the log base is not stated, so no conversion to bits and no comparison with another lab's numbers. The post adds that written reasoning does not lower this loss, so it misses part of what makes a model able.
- **The claim worth testing:** near the floor, the post says, progress on loss will slow, "but smaller gains on perplexity will correspond to larger leaps in model intelligence". This comes from a lab that steers by this number, and it is contested. Section 3 shows one mechanism by which small gains per token can become large gains per task, and why that is not yet evidence for the claim.
- **Source:** https://openai.com/index/perplexity-and-intelligence/

### 2. Asking a model that only continues text (300 words)
- **Point:** base models are measured by what they find likely, or by continuing a pattern.
- **Reasoning:** two methods. Likelihood scoring: compute the probability of each candidate answer after the question, choose the highest, usually after dividing by length because longer strings are less likely. Few-shot generation: show solved examples (2.3), let it continue, extract the answer. They can disagree for the same model and task, so the format is part of the result. Lesson 1.2's measured case shows it: after three solved examples a small model gives 24 a probability of 30% and 18 a probability of 35%, so a single most-likely answer scores zero and the probability of the right answer does not. One sentence on sampling noise: with 300 questions and accuracy near 60%, each score has a standard error of 2.8 points, so a two-point gap is often within error (derived).
- **Names that recur from here on, one clause each:** MMLU (multiple-choice exam questions in 57 subjects), ARC (school science, multiple choice), HellaSwag (pick the sensible continuation of an everyday scene), GSM8K (school word problems with a numerical answer), HumanEval (short Python functions checked by tests).
- **Source:** Biderman et al. https://arxiv.org/abs/2405.14782
- **Figure 1** here.

### 3. How smooth progress looks sudden (480 words, first hard idea)
- **Point:** exact match raises per-token accuracy to a power.
- **Reasoning:** use the 360 problem. The answer line "360 = 2^3 · 3^2 · 5, so 4 · 3 · 2 = 24" is counted right only if every step is. If each of L needed tokens is right with probability p, independently, exact match is $p^L$. With L = 10: p = 0.8 gives 11%, 0.9 gives 35%, 0.95 gives 60%, 0.99 gives 90%. With L = 1 the same progress is a gentle slope. A small test set adds a floor: with 100 items nothing below 1% can be seen. Schaeffer et al. found over 92% of claimed emergent abilities on BIG-Bench under just two metrics, and recovered smooth curves by changing metric or enlarging the test. The same arithmetic bears on the claim in section 1: from p = 0.95 to 0.99 the loss per answer token falls by only 0.04 nats, and a 10-token answer goes from 60% to 90%.
- **What this does not show.** Exact match may be the thing wanted: 90%-right code does not run. Independence is an assumption. Wei et al. had already noted that cross-entropy improves while accuracy sits at chance. Du et al. report abilities that stay at chance above a threshold of pretraining loss even with continuous metrics. So: predictability in likelihood is well supported for many tasks; whether some abilities truly switch on is contested.
- **Sources:** https://arxiv.org/abs/2304.15004 ; https://arxiv.org/abs/2206.07682 ; https://arxiv.org/abs/2403.15796 (abstract only)
- **Figure 2** (signature) here. **Check prompt 1** before it.

### 4. Measure what moves early (260 words)
- **Point:** choose by smooth measures at small scale and confirm with accuracy at large scale.
- **Reasoning:** Olmo 3 uses two suites. The "easy" one scores the likelihood of gold answers in bits per byte (independent of the tokenizer) and gives signal in small runs. The main one scores accuracy and is used once models are off the floor. Meta did the same to forecast: fit compute to likelihood of the right answer, then likelihood to accuracy with a sigmoid; the forecast for ARC Challenge stretched four orders of magnitude and only slightly underestimated the final model.
- **Sources:** Olmo 3 section 3.3 https://arxiv.org/abs/2512.13961 ; Llama 3 section 3.2.1 https://arxiv.org/abs/2407.21783
- **Figure 3** here.

### 5. The winner at small scale can lose (460 words, second hard idea)
- **Point:** compare curves, each option tuned for itself.
- **Reasoning:**
  1. An ablation changes one thing and reruns. At one size, it gives one point per recipe.
  2. Curves with different slopes cross. A trick that helps small models (say, a hand-made feature a large model learns anyway) wins the cheap test and loses the real one.
  3. So train each recipe at several budgets, fit, and compare the extrapolations. Spreading a few runs over different sizes reveals the slopes; repeating one size only makes the same misleading answer more precise. A harder problem remains: the floor is unknown (3.3). If it too must be fitted from small runs, separately for each recipe, the slopes become much less certain.
  4. Second trap: the best learning rate depends on the recipe and on width. Tested at the old recipe's settings, a new one looks bad. K3's schedule comparison (3.1) is the example. One remedy is to scale initialization and step sizes with width so that the best settings carry over from small models: the authors tuned a 6.7B model for about 7% of its pretraining cost.
  5. Reporting unit: how much less compute reaches the same loss. K3 reports about 2.5x over K2, "two recipes from one lab", as a horizontal shift between fitted curves. With 3.3's fit, 2.5x near 1e24 FLOPs is worth about 0.02 nats, which would look like nothing if reported as loss (computed).
- **Caveats:** the 2.5x is self-reported, bundles architecture, data and training changes, and the plotted range is about 1e20 to 1e21 FLOPs, far below the final run.
- **Sources:** K3 section 3.2 and Figure 7 https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf ; Tensor Programs V https://arxiv.org/abs/2203.03466
- **Figure 4** here.

### 6. The experiments are part of the bill (170 words)
- **Point:** choosing is expensive, so it is reserved for the choices that matter.
- **Reasoning:** Hugging Face reports 115,200 GPU-hours of ablations for SmolLM3, a 3B model, against 276,480 for the main run, and a further 46,080 for a restart and debugging. When these tools are pointed at each part of the recipe, much of the gain is found in the data.

## Figures
1. **"One question, two ways to score it"** (annotated real example, measured). The prompt from 1.2 (12 has 6, 100 has 9, 84 has 12, then 360) and the model's measured probabilities for its answers: 18 at 35%, 24 at 30%, 32 at 11%, 36 at 7%. *Changes:* scoring rule (most likely answer; one sampled answer; probability given to the right answer; likelihood among four offered choices, where the reader picks which wrong answers are offered). The score updates. *Status:* measured, Qwen2.5 1.5B, taken from `tokens-and-sampling`; the choice sets are ours. *Notice:* the same model on the same question is wrong, right or 30% right, depending on the rule and on the wrong answers offered.
2. **SIGNATURE. "One model improving, three scoreboards"** (wall of text with a linked chart, computed).
   - A wall of attempts at the 360 answer line. One row per model size, smallest at the top; many attempts per row; each attempt is a short strip of L tokens with the wrong ones marked. Selecting a strip shows it as readable text.
   - Changing the scoring rule recolours the wall and leaves every token as it was: (a) exact match counts a strip only if all of it is right, $p^L$; (b) partial credit shades it by the share of tokens right; (c) log-likelihood, $L \log p$.
   - Beside it, the resulting score against compute, with the previous rule's curve as a ghost, and a small constant chart of per-token accuracy $p = \exp(-0.8\,x^{-0.25})$, x being compute relative to the smallest model, 1 to 1e7. Check values: p = 0.45, 0.78, 0.92, 0.99 at x = 1, 1e2, 1e4, 1e7.
   - *Primary control:* scoring rule. *Then:* answer length L (1 to 30). *More settings:* number of test questions (20 to 10,000), which adds binomial noise and a visibility floor of 1/n; linear or log axis.
   - *Status:* formula computed; the p curve is illustrative and labelled so. Token errors sampled, seeded.
   - *Initial state:* exact match, L = 10, ghost of partial credit visible. *Visible instruction above the controls:* "Remove the jump without touching the model."
   - *Notice:* the wrong tokens never move; only the counting does.
   - Mobile: fewer attempts per row, chart below.
3. **"Forecasting a score through likelihood"** (two-panel stepper). Compute to likelihood (line), then likelihood to accuracy (sigmoid). Llama 3 Figure 4, "approximate, read from the plot". *Notice:* each link is smooth, and the final accuracy could not have been read from small models' accuracy.
4. **"Commit before the big run"** (decision game, illustrative). Two recipes, reducible loss 1.7(C/1e18)^-0.24 and 1.2(C/1e18)^-0.18, both on a floor of 1.9. The first loses in small tests (2.463 against 2.424 at 1e20) and wins beyond about 3e20 (1.936 against 1.966 at 1e25).
   - The reader has a budget, buys runs between 1e18 and 3e20 with noise 0.02 per run, sees fitted lines, commits, then reveals 1e25 drawn without noise. The axis shows loss above the floor, on a log scale, so that the curves are straight lines and the crossing is visible.
   - After the commitment, "replay this plan 1,000 times" gives the share of replays in which the same purchases pick the right recipe. *Check values from our simulation, floor known:* four runs at 1e20, about 0%; two each at 5e19 and 1e20, about 79%; runs at 1e19, 3e19 and two at 1e20, about 99%. *Toggle:* "the floor must be fitted too", separately per recipe: even six sizes from 1e18 to 3e20 fall to about 50-60%. Recompute with the final code before writing the caption.
   - *Sourced annotation:* a horizontal bracket showing how K3's reported 2.5x over K2 is read, as less compute for equal loss. Do not trace the report's curves, whose axis has no values.
   - *Notice:* the spread of sizes decides the outcome more than the number of runs, and an unknown floor undoes most of the gain.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `held-out-loss` | Held-out loss | Average loss on text kept out of training, comparable only between models scored on the same text in the same way. |
| `benchmark` | Benchmark | A fixed set of tasks with a scoring rule, used to compare models. |
| `likelihood-scoring` | Likelihood scoring | Testing a model by which candidate answer it gives the highest probability, without generating text. |
| `exact-match` | Exact match | A score that counts an answer only if all of it is right. |
| `emergence` | Emergence | An ability that appears abruptly as models grow, being absent in smaller ones. How much is due to the metric is disputed. |
| `ablation` | Ablation | An experiment that changes or removes one part of a recipe to measure its effect. |
| `scaling-efficiency` | Scaling efficiency | How much less compute one recipe needs than another to reach the same loss. |

## Terms and ideas assumed
Cross-entropy, bits, entropy floor (`next-token-prediction`); tokenizer, few-shot prompt, base model (`tokens-and-sampling`, `in-context-learning`); scaling law, reducible loss (`scaling-laws`); WSD and cosine (`training-run`).

## Misconceptions
- "The mirage paper showed emergence is not real." It showed that many reported jumps come from the metric. The task score still jumps.
- "Lower loss means a better model." True within one recipe family and test set, most of the time.
- "A fair comparison uses identical hyperparameters." It uses equally well tuned ones.

## Check prompts
1. Before Figure 2: *Per-token accuracy goes from 90% to 95%. A task needs 20 correct tokens. What happens to its score?* 12% to 36%, about three times.
2. In section 5: *Recipe B beats A by 3% at the only size you tested. What else do you need?* Its advantage at other sizes, and evidence that each was tuned.

## Self-test questions
1. Why can two labs' loss values not be compared? Different test text, tokenizers, mixtures and possibly units.
2. Why divide likelihood by answer length? Otherwise shorter candidates win for being short.
3. How can a larger test set make emergence disappear? It reveals small non-zero scores previously rounded to zero.
4. When is exact match the right metric despite its jump? When a partly right answer has no value.
5. Why do teams use bits per byte in small runs? It moves smoothly before accuracy leaves chance and does not depend on the tokenizer.
6. How can a ranking flip with scale? The curves have different slopes, so they cross.
7. Why report "2.5 times less compute" and not a loss difference? Loss differences are tiny and depend on the test set; compute has a price.

## Contested or unknown
- Emergence: described in section 3. Mark with a contested note.
- Whether small gains in loss near the floor bring large gains in ability, as OpenAI's post claims.
- Whether public loss-based forecasts hold for skills far from the pretraining text.
- Frontier labs' curves are unpublished or lack units.

## Optional depth
1. *Deeper:* why the best learning rate moves with width, and how rescaling fixes it.

## Hand-off
Point these instruments at the parts of a recipe, and the data often gives the largest differences. What makes text good to train on?

## Sources
- Emergent Abilities of LLMs, Wei et al., 2022, https://arxiv.org/abs/2206.07682
- Are Emergent Abilities a Mirage?, Schaeffer et al., 2023, https://arxiv.org/abs/2304.15004
- Emergent Abilities from the Loss Perspective, Du et al., 2024, https://arxiv.org/abs/2403.15796
- Perplexity and Intelligence, J. Pachocki, OpenAI, 22 Nov 2026, link above
- Tensor Programs V, Yang et al., 2022, https://arxiv.org/abs/2203.03466
- Lessons from the Trenches on Reproducible Evaluation, Biderman et al., 2024, https://arxiv.org/abs/2405.14782
- Kimi K3; Llama 3; Olmo 3 (links above)
- Smol Training Playbook, Hugging Face, 2025, https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook

**Checked:** the OpenAI post calls its number "the log of perplexity, also called cross-entropy loss" and states no log base. SmolLM3 hours are the playbook's own table: 69,120 and 46,080 for ablations, 46,080 for a reset and debugging. Du et al.: abstract only.
