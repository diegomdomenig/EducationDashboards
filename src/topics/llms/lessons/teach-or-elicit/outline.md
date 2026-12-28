# Does RL teach or elicit?

- **id:** `teach-or-elicit` (6.5). Show "last checked 2026-12-28".
- **Central question:** Is a reasoning model a new capability or a better-aimed base model?
- **Argument in one line:** pass@k separates "more often" from "at all"; the evidence points both ways; a model that chooses among strategies produces both patterns; so what RL can give depends on what pretraining put there, which turns the question into one about budgets.
- **Hard ideas (two):** the pass@k dispute; the budget split. **Do not declare a winner.** The answer depends on task, base model and k.

## After this lesson the reader can explain
1. Why a gain in pass@1 alone cannot tell teaching from eliciting, and what comparing whole pass@k curves adds.
2. The strongest result on each side, with its base model, its k and its main weakness.
3. How reweighting existing strategies can raise coverage on one benchmark and lower it on another.
4. What gains from random rewards show about a benchmark and a base model, and what they do not show about RL.
5. Why SFT on another model's traces is a different case.
6. What is known, and what is only estimated, about dividing compute between pretraining and RL.

## Opening
**Pick-up from `rl-in-practice`.** A run has worked. R1-Zero went from 15.6% to 77.9% on AIME 2024. The reward never contained a solution, a hint or a method, only right or wrong. Where did the ability come from?

**The problem.** In `inference-time-compute`, a model that answered 960 in 30% of attempts found it in 94% of groups of eight. If RL raises 30% to 80%, a user gains a lot. A person who could already sample eight times and check gains little. "Teach or elicit" asks which gain it was. The same question arose for examples in a prompt (`in-context-learning`) and for demonstrations (`supervised-fine-tuning`).

## Sequence (about 2,200 words)

### 1. A test that separates "more often" from "at all" (350 words)
- **Point:** compare pass@k for large k before and after RL.
- **Steps:** (a) If RL only sharpens, the base model catches up as k grows. If RL adds, the trained model stays ahead. (b) Yue et al. (2025) did this across model families, algorithms, math, code and visual reasoning. RL models win at k = 1; base models overtake them, often within tens to hundreds of samples. (c) One clean table: AIME 2024, k = 1,024. Both solve 63.3% of problems, only the base model solves 13.3%, only the RL model 0.0%, neither 23.3%. (d) Their reading: the trained model's reasoning was already in the base model, and some of it was lost. (e) Checks they made: they read the chains behind rare successes, and most problems had at least one valid one, so it was not all guessing. (f) What it does not show: what a different training budget, task or base model would do.
- **Source:** https://arxiv.org/abs/2504.13837 (Table 2, section 3)
- **Figure:** 1 (signature), in its "suppressed" setting. **`<Check>` 1** before it.

### 2. A reward with no information (300 words)
- **Point:** on some models, much of the gain needs no information about correctness at all.
- **Steps:** (a) Shao et al. trained Qwen2.5-Math-7B with *random* rewards: MATH-500 rose by 21.4 points, against 29.1 with true rewards. (b) How: the clipping in GRPO favours what the model already tends to do. Here that was reasoning in code form, which went from 65% to over 90% of responses and happens to suit the benchmark. (c) What it shows: this model had a useful habit that almost any training pressure brings out. (d) What it does not show: that rewards do not matter. Llama 3 and OLMo 2 gained little or got worse with such rewards. (e) Lesson for reading papers: a gain on one Qwen model is weak evidence about RL in general.
- **Source:** https://arxiv.org/abs/2506.10947 (numbers from the current version; earlier versions differ)
- **Figure:** row in figure 2.

### 3. Evidence of something added (400 words)
- **Point:** where the base model almost never succeeds, RL can raise coverage and build new combinations.
- **Steps:** (a) *Composition.* Yuan et al. teach Llama-3.1-8B-Instruct a set of invented string functions, then train with RL on problems that combine two. Accuracy on unseen combinations of three rises from about 5% to about 30%, and of four from 1% to 15%. Fine-tuning on the model's own correct answers to the same two-step problems never exceeds 2.6% at three. The functions are invented, so the pretraining corpus cannot contain the answers. (b) *Rare success.* ProRL trains a 1.5B model for longer on many task types. Coverage at k = 128 falls on some math benchmarks, where the base model was already strong, and rises on code and logic puzzles, where it was weak. (c) *Independent confirmation.* With Qwen3-14B on the BoxNet planning task, RL on math raises pass@1 from 3.8% to 9.9% and pass@1,024 from 34% to 51%. (d) Weaknesses: composition uses a synthetic task; ProRL starts from a model already fine-tuned on R1's outputs, so "base" there means something else. (e) "New" has two senses: a combination of known parts, and a part that was not there. The evidence is for the first.
- **Sources:** https://arxiv.org/abs/2509.25123 ; https://arxiv.org/abs/2505.24864 ; https://arxiv.org/abs/2610.04158
- **Figures:** 2 and 3.

### 4. One mechanism, two outcomes (500 words)
- **Point:** if RL changes which strategy the model chooses, both patterns follow without any new strategy.
- **Steps:** (a) Split a response into choosing a strategy and carrying it out (the two-stage account in the October 2026 study). (b) Take a benchmark and three strategies whose skill never changes. A careless one never succeeds. A careful one works 90% of the time on the 80% of problems it suits. A rare one works half the time on the other 20%. The base model picks them 64%, 34% and 2% of the time. RL may change only these shares. (c) If training problems never needed the rare strategy, RL moves almost everything to the careful one (89%) and the rare share falls to 0.2%. Pass@1 rises from 24% to 64%; at k = 128 coverage falls from 94% to 82%. (d) If training problems did need it, RL gives 80% to the careful one and 10% to the rare one. Pass@1 rises to 59% and coverage beats the base at every k. No strategy was added and none was carried out better in either case. (e) So "coverage rose" does not prove teaching, and "coverage fell" does not prove that RL cannot teach. A third possibility remains: RL may also improve how well a strategy is carried out. Pass@k sees only share times skill, so it cannot tell that from choosing the strategy more often. (f) A further limit from `inference-time-compute`: an absent strategy and one at 0.01% look alike at k = 1,024. "Already there" becomes a matter of degree. (g) The chess study sees both at once: on easy puzzles RL strengthens moves the model preferred; on hard ones it brings up nearly absent right moves, and also strengthens wrong ones. (h) Does the gain leave the training domain? If RL changes preferences among strategies, it should help tasks that share the favoured strategy and hurt tasks that need another. The October 2026 study finds this pattern: math RL always improved math, but the same training data moved Qwen3 and Gemma-3 in opposite directions on many other tasks. (Agent environments wait for `distillation`.)
- **Sources:** https://arxiv.org/abs/2610.04158 ; https://arxiv.org/abs/2607.16097
- **Figure:** 1 again, with its second setting. **`<Check>` 2** after it.

### 5. When the data comes from outside (200 words)
- **Point:** RL learns from the model's own samples; imitation of another model does not have that limit.
- **Steps:** (a) Yue et al. find that a model fine-tuned on R1's traces beats its base at every k. (b) No contradiction: the traces carry strategies the student would not have sampled. (c) The same for preference pairs written by other models: Olmo 3's DPO stage raised pass@k on AIME for every k tested up to 32 (compared with the SFT model it started from). (d) So the question for any stage is where its data came from, and whether that source contained the behaviour. The price is the need for a source, and the mismatch of `limits-of-imitation`.
- **Source:** Olmo 3, Figure 20, https://arxiv.org/abs/2512.13961
- **Figure:** row in figure 2.

### 6. What RL can reach was decided earlier (190 words)
- **Point:** the return on RL depends on pretraining and mid-training, which makes "RL elicits" and "RL depends on pretraining" one observation seen from two sides.
- **Steps:** (a) R1-Zero again. Its report says that the web pages used to pretrain the base model contained "a significant number of OpenAI-model-generated answers", so it may have learned indirectly from stronger models, and that it had seen a large volume of reasoning traces. The reward contained no method; the pretraining text may well have. (b) OctoThinker, the evidence promised in `mid-training`: Llama and Qwen base models respond very differently to the same RL, and mid-training Llama on mathematical text and worked solutions narrows the gap. (c) A fully controlled synthetic study: RL extends ability only when pretraining leaves room and the RL problems sit just beyond the model's range. With almost no exposure to a context, RL fails there; with about 1% it transfers.
- **Sources:** DeepSeek-R1, https://arxiv.org/abs/2501.12948 ; https://arxiv.org/abs/2506.20512 ; https://arxiv.org/abs/2512.07783
- **Figure:** row in figure 2.

### 7. Dividing a budget (350 words)
- **Point:** answers `scaling-laws`' open question as far as evidence allows, which is not far.
- **Steps:** (a) The best controlled study uses chess: models from 5M to 1B parameters, pretrained on human games, fine-tuned on reasoning traces, with RL on puzzles for four sizes from 20M to 680M. (b) Post-RL performance is well predicted by pretraining loss, and models with more pretraining tokens improve faster under RL. A 1B language model trained on math text shows the same two trends, though not a best split. (c) In the fitted law for pass@1, the best RL share of compute grows with the budget, from about 20% at the point where a 50M model is best to 28% at 680M. (d) For pass@16, more pretraining is often the better use. The split depends on whether you will sample once or many times, which is the lesson's question again. (e) What real models did: Olmo 3 32B, about 9 of 56 days for all post-training. DeepSeek-R1-Zero, 512 H800 GPUs for about 198 hours, or 101,000 GPU-hours. DeepSeek-V3's own report gives 2.788 million H800-hours for training the base model, so RL took about 3.6% as much. (Outside authors published 3.75%.) (f) Claims that frontier labs now spend comparable amounts on both are outside estimates unless a lab has said so. (g) Do not transfer 20-28% to language models: small models, chess, extrapolated law.
- **Sources:** https://arxiv.org/abs/2607.16097 ; DeepSeek-R1 ; DeepSeek-V3, https://arxiv.org/abs/2412.19437 ; https://arxiv.org/abs/2510.13786 (3.75%) ; Olmo 3
- **Figure:** 4.

Close with a two-sentence summary of the state of the evidence, and the hand-off. Sections 1, 3 and 4 carry the lesson; cut elsewhere first.

## Figures (4)

**1. Signature: "Same training, opposite verdicts" (computed pass@k curves over a strategy mixture).**
- *Shows, left (dominant):* 100 problems as dots, 80 that the careful strategy suits and 20 that need the rare one. Dots fill in as they are solved within k attempts (expected values). Above them, a bar with the shares of the three strategies, careless, careful and rare, with the rare share printed. *Right (smaller):* pass@k from k = 1 to 1,024 on a log axis, base in one color and after RL in another, with the crossing marked and a cursor for k.
- *Model:* skills fixed at 0, 0.9 and 0.5. p(usual problem) = 0.9 × careful share; p(rare problem) = 0.5 × rare share; pass@k = Σ share of problems × (1 - (1-p)^k). Base shares 64.24 / 33.76 / 2%.
- *Reader changes:* one main control, "do the training problems ever need the rare strategy?", from never to often; it moves the shares after RL from 11.1 / 88.7 / 0.2% to 10 / 80 / 10%. Two switches: "the rare strategy is absent", and "RL also improves execution", which raises the rare skill and shows a curve that shares alone could also have drawn.
- *Check values:* base 24.5 / 77.1 / 85.5 / 94.5 / 100.0% at k = 1 / 8 / 32 / 128 / 1,024. Suppressed: 63.9 / 80.2 / 80.6 / 82.4 / 92.8, falling below the base from k = 11. Promoted: 58.6 / 86.7 / 96.1 / 100 / 100. Absent: never above 80.
- *Two preset buttons:* "Looks like eliciting" and "Looks like teaching".
- *Status:* `illustrative="A model of the dispute, computed in your browser; not data from a paper"`.
- *Notice:* both presets only move shares. Then make the rare strategy absent: no setting recovers those 20 problems, and the reader sees what teaching would have to mean.

**2. "What each study actually tested" (evidence table).** Columns: setup, starting model, k, what happened to coverage, main weakness. Rows: Yue et al. (base models, up to 1,024, falls); Random rewards (Qwen2.5-Math-7B, k = 1, not measured); Composition (Llama-3.1-8B-Instruct plus trained functions, accuracy, new combinations); ProRL (1.5B fine-tuned on R1's outputs, 128, both); October 2026 study (Qwen3-14B-Base and Gemma-3-12B-IT, 1,024, both); R1-traces SFT (Qwen2.5-Math-7B, rises); Olmo 3 DPO (7B Think SFT model, AIME 2024 and 2025, 32, rises); Synthetic study (small models, 128, up to +42 points when problems sit just beyond the model's range, and transfer to a context only with at least 1% exposure in pretraining). Filter by "starting model already strong / weak on the task" and by "data from the model itself / from outside". All sourced; each row links to its paper. *Notice:* the rows sort much better by those two filters than by "RL teaches: yes or no".

**3. "Coverage up, coverage down" (two published results).** Left, BoxNet planning task, Qwen3-14B before and after math RL, 100 problems: pass@1 3.8 → 9.9 and pass@1,024 34 → 51, as two slopes. Right, AIME 2024 from Yue et al. at k = 1,024, the 30 problems as tiles: 19 solved by both, 4 only by the base model, 0 only by the RL model, 7 by neither (63.3 / 13.3 / 0.0 / 23.3%). Exact values, sources 2610.04158 and 2504.13837. No controls beyond tooltips. *Caption:* coverage at large k can turn on very few samples. In the October 2026 study, two AIME 2024 problems counted as lost after RL had been solved by the base model 3 times and once in 1,024. *Notice:* these are the two presets of figure 1, found in real models.

**4. "How much for RL?" (allocation explorer from the published fit).** Total budget slider (10^18.1 to 10^21 FLOPs) and RL share slider. The curve of predicted pass@1 against RL share, with the model size chosen as best for that budget; the optimum is marked. The law, from Figure 4 of the chess paper, with N parameters, T pretraining tokens and pretraining compute 6NT:
- L = 0.414 + 95.4·N^-0.404 + 1.62×10^5·T^-0.677
- f = 0.0314 + exp(4.87 - 12.85·L) ; g = -0.216 + 0.0172·log10 T + 0.0098·log10 N
- predicted pass@1 = f + g·(log10 C_RL - 20)
- *Check values:* over the paper's ladder of sizes, 50M first becomes best near 10^18.0 with an RL share of about 19-20%, and 680M near 10^20.0 with 28%. Below about 10^18 the law degenerates to nearly 100% RL, so the slider stops above it.
- *Caption:* "a fitted law, extrapolated to chess models of 20M-2B parameters". In the measured runs (Figure 2 of the paper) the labels at 680M run from 0% to 16%. They mark where each run first reaches the frontier, so they are not the same quantity as the fitted optimum, but the 28% has not been observed directly.
- *Beside it:* reference marks for Olmo 3 (9 of 56 days, time and not FLOPs) and R1-Zero (about 3.6%, GPU-hours). For pass@16 no fitted law is given: a text note, not a curve.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `eliciting` | eliciting | Making a behaviour that a model could already produce more likely, in contrast to adding one it could not produce. |
| `sharpening` | sharpening | Moving probability toward responses that a model already preferred. |
| `strategy-selection` | strategy selection | The step, usually implicit, in which a model settles on an approach before carrying it out. |
| `spurious-reward` | spurious reward | A training reward with little or no relation to whether the answer is right. |
| `rl-compute-share` | RL share of compute | The fraction of a training budget spent on RL instead of pretraining. |

## Terms and ideas assumed
- `inference-time-compute`: pass@k, coverage, the limit of 1,024 failures. `rlvr`: GRPO, STaR, R1-Zero.
- `rl-in-practice`: entropy collapse, right methods losing share. `policy-gradients`: learning reaches only what is sampled.
- `scaling-laws`: compute-optimal allocation. `mid-training`: late data. `in-context-learning`: first form of the question.
- `supervised-fine-tuning`, `direct-preference-optimization`: data written by other models.

## Misconceptions to correct
1. **"Eliciting is worthless."** A right answer at 1% is of no use to someone who asks once. Reliability is most of what users pay for.
2. **"If the base model can produce it in 1,024 tries, it already has the skill."** With enough tries even a weak model hits short answers. That is why the studies inspect the chains, and why the word "has" needs a k.
3. **"Random rewards work, so RLVR is an illusion."** It holds for particular base models and benchmarks.

## Check prompts
1. *RL raises pass@1 from 24% to 64%. What must you measure to tell whether the model can now solve problems it could not before?* Coverage at large k for both models, ideally problem by problem, with a look at the chains behind rare successes.
2. *A study reports that coverage at k = 1,024 rose after RL. Does that prove a new strategy was learned?* No. Raising a rare existing strategy has the same effect.

## Self-test questions
1. **Why do base models overtake RL-trained ones at large k in Yue et al.?** RL concentrates probability on favoured approaches. With many samples the base model's rarer approaches get their chance, while the trained model has almost given them up.
2. **What makes the function-composition experiment stronger evidence of learning than an AIME gain?** The functions are invented and their combinations held out, so the answers cannot come from pretraining, and fine-tuning on correct samples of the same problems fails.
3. **Random rewards raised a Qwen math model by 21 points. State one conclusion that follows and one that does not.** It follows that this model has a useful habit that training pressure brings out. It does not follow that correct rewards are useless; other models gained nothing from random ones.
4. **Why can SFT on a stronger model's traces expand coverage where RL often does not?** The traces contain approaches that the student would not sample. RL can reinforce only what the student itself produces.
5. **You will sample a model 16 times and verify. Does the chess study suggest more or less RL than if you sample once?** Less: for pass@16, additional pretraining was often the better use of compute.
6. **Why should "RL deserves 28% of compute" not be quoted as a rule?** It is a fitted optimum for a 680M-parameter chess model under one objective; the share itself changed with budget and with the objective.

## Contested or unknown
- **Contested (the whole first half):** present as an open dispute whose answer depends on task, base model and k.
- **Agreed by both sides:** large pass@1 gains; frequent loss of coverage where the base model was strong; gains in coverage where it was weak in several studies.
- **Unknown:** what happens at frontier RL budgets, which are far larger than in these studies. Yue et al. say so themselves. Frontier labs do not publish pass@k before and after RL, nor their compute split.

## Optional depth (at most two)
1. *Why the average hides the crossing.* For a single problem, higher p means higher pass@k at every k. Curves cross only because gains and losses fall on different problems. One example: Gemma on BoxNet, where pass@1 fell from 9.1% to 7.3% while solved problems rose from 16 to 30 of 100.
2. *Inside the chess study.* Tail discovery against wrong-mode amplification, with the definition of "nearly absent" (below 5% probability).

## Hand-off
Everything above treated the chain of thought as evidence of the strategy a model used. The studies even read chains to decide whether a success was honest. But these chains were shaped by a reward that looked only at the final answer. Can we believe what they say? → `reasoning-faithfulness`

## Sources
- Does RL Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?, Yue et al., 2025. https://arxiv.org/abs/2504.13837.
- Spurious Rewards, Shao et al., 2025 (version of February 2026). https://arxiv.org/abs/2506.10947.
- From f(x) and g(x) to f(g(x)), Yuan et al., 2025. https://arxiv.org/abs/2509.25123.
- ProRL, Liu et al., 2025. https://arxiv.org/abs/2505.24864.
- How RL Reshapes LLM Reasoning, October 2026. https://arxiv.org/abs/2610.04158.
- Understanding Reasoning from Pretraining to Post-Training (chess), Shen et al., 2026. https://arxiv.org/abs/2607.16097.
- On the Interplay of Pre-Training, Mid-Training, and RL, Zhang et al., 2025. https://arxiv.org/abs/2512.07783.
- OctoThinker, Wang et al., 2025. https://arxiv.org/abs/2506.20512.
- Olmo 3, 2025. https://arxiv.org/abs/2512.13961. DPO and pass@k.
- DeepSeek-R1, 2025. https://arxiv.org/abs/2501.12948. Pretraining data of the base model; RL compute.
- DeepSeek-V3, 2024. https://arxiv.org/abs/2412.19437. 2.788M H800-hours.
- The Art of Scaling RL Compute, Khatri et al., 2025. https://arxiv.org/abs/2510.13786. The 3.75% estimate.

**Verification notes.** Read in the papers on 2026-12-28. (a) The composition paper's introduction says "near-zero to 30%" at level 3 and its results section "5% to around 30%"; use the latter. (b) The Olmo 3 pass@k comparison (Figure 20) is between the 7B Think SFT and DPO models. (c) ProRL's per-benchmark curves are plots; no values were taken. (d) The chess law was recomputed from the constants above and reproduces the published shares at 50M and 680M. The 0-16% labels were read from the paper's Figure 2. (e) Mixture figures were computed for this outline.
