# What a benchmark score means

- **id:** `evaluation` (8.1). Show "last checked 2026-12-28".
- **Central question:** When a score rises, what has improved?
- **Argument in one line:** a score is evidence about ability only if the test still measures that ability, the difference exceeds the noise, and the conditions were equal; a public benchmark weakens on all three because a whole community selects on it, so a score has to be read together with how it was produced.
- **Hard ideas (two):** validity as separate from noise; selection by a community in which nobody optimizes alone.
- **The claim this lesson owns:** a public benchmark is selected on by the whole research community, without any single optimizer. Do not re-explain over-optimization; refer back in one sentence.

## After this lesson the reader can explain
1. Why a score can rise while the ability it is named after stays the same, in three separate ways.
2. How large a gap between two agents on 500 shared tasks must be before it means anything, and why the overlap in their failures matters more than the scores.
3. How a field could overfit a test that nobody trained on, and why rebuilt tests suggest that the effect is often small.
4. Why "model X scores Y" is incomplete without the harness, the effort setting and the number of attempts.
5. What a 50% time horizon is, and why an estimate of 40 hours can carry an interval from 13 to 2,645.

## Opening
**Pick-up from `distillation`.** The recipe is complete. Every stage was steered by scores, and now a score has to say whether the result is good.

**The problem.** Over six months the best published result on SWE-bench Verified, 500 repository repairs checked by tests, went from 74.9% to 80.9%. On 23 February 2026 OpenAI said it would stop reporting it. In 138 hard tasks that it audited, 59.4% had material flaws, and every frontier model it probed could reproduce some of the reference solutions or task details. Six points were gained. What had improved? (https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/)

The lesson asks three questions, in this order: does the test measure the ability, is the difference real, were the conditions equal?

## Sequence (about 2,200 words)

### 1. The test may not measure the thing (450 words)
- **Point:** validity comes first. No amount of extra data repairs a test that measures something else.
- **Steps:** (a) A score is a chain: ability, then behaviour on these items, then what the checker accepts. Each link can break. (b) *Flawed items.* From `rl-environments`: a checker can reject correct work (a false rejection). In the audit, 35.5% of the audited tasks had tests that demanded implementation details nobody had stated, 18.8% tested functions the task never mentioned, 5.1% had other faults. (c) Read the number correctly. The 138 were chosen because o3 did not solve them consistently in 64 runs, so 59.4% does not carry over to all 500. It does give a floor: 82 of 500, about 16%. Epoch AI has "reasonable confidence" that more than 20% have scoring problems. (d) *Contamination* (`web-to-corpus`): the tasks are public repairs in public repositories. (e) The two interact. A model that has seen the reference solution knows the unstated detail and passes the broken test; a more able model that has not seen it fails. On those items the score rewards memory. (f) *The scoring rule is part of the test.* One that gives no credit for "I don't know" rewards guessing, so its score mixes knowledge with willingness to guess (`limits-of-imitation`). (g) Name it: construct validity, whether a test measures the ability it is named after.
- **Example:** `count_divisors` with one hidden test that also demands an undocumented error message. A correct repair fails.
- **Sources:** OpenAI, above; Epoch AI review of 3 September 2026, which rates the benchmark "Flawed", https://epoch.ai/benchmarks/swe-bench-verified/review
- **Figure:** 1 (signature).

### 2. The difference may be noise (420 words)
- **Point:** on items that both systems attempt, only the items where they disagree carry information.
- **Steps:** (a) Assume that the test is sound. Two agents each solve 396 of 500; six more are within 14 tasks. (b) First estimate: the standard error of one score near 79% is 1.8 points, so two independent scores need to differ by about 5 points. (c) Better: the same tasks were used, so compare pairs. The top two both solve 378 tasks and both fail 86. Only 36 tasks tell them apart, 18 each way. (d) For neighbours in the top thirty the median is 61 such tasks. With 61, one agent must win at least 39 to 22, a gap of 17 tasks or 3.4 points, to reach p < 0.05 in an exact paired test. The median gap between neighbours is one task. (e) Result: none of the 29 neighbouring pairs can be separated, nor any pair up to five ranks apart. Across all 435 pairs of the thirty, 194 can. The test cannot order neighbours; it can tell the top of the list from the bottom, and the authors read two or three tiers in it. (f) Many comparisons make chance winners. After correcting for 435 tests, 41 pairs remain. (g) "Not separated" does not mean equal.
- **Source:** Liu et al., September 2026 audit of 254 submissions, leaderboard as of 30 July 2026, https://arxiv.org/abs/2609.17394
- **Figure:** 2. **`<Check>` 1** before the 29-pair result.

### 3. A field can overfit without anyone cheating (450 words)
- **Point:** the lesson's own claim: selection by a whole community inflates a public score. The mechanism is certain. Its size is contested.
- **Steps:** (a) From `overoptimization`: keep the best of n by a noisy score and you keep some luck. There, one optimizer did the selecting and its movement could be measured. (b) Here nobody holds the optimizer. Labs choose checkpoints, data mixes and prompts by the same public tests; papers appear when a number goes up; the next team starts from the published best. Each step is reasonable. Together they are a long search with no record of the failures. (c) The luck accumulates. Each published gain is part real and part fitted to these items, and it becomes the baseline to beat. No training on the test was needed; contamination is a separate problem. (d) *How large is it?* Rebuild the test and see. ImageNet and CIFAR-10 were rebuilt after years of reuse. Accuracy fell by 11 to 14% on ImageNet, but the order of the models hardly changed, and later models did not lose more, which the authors take as evidence against overfitting by reuse. GSM1k rebuilt a grade-school mathematics test: some model families scored up to 8% lower, while frontier models showed little loss. That study points to memorized items as one cause, so even its drops are not pure selection. (e) Why it can stay small: a large test has little luck to offer per change, and models that resemble each other make the same errors, so many attempts count as few. (f) Agent benchmarks have a few hundred items, so the first protection is weaker there. No rebuilt version has measured the result.
- **Preference leaderboards, two sentences:** people vote between two anonymous answers, and one lab was found to have tried 27 private variants before a release. Both the critics and the operators accept that choosing among variants biases a score upward; they dispute by how much.
- **Sources:** https://arxiv.org/abs/1902.10811 ; https://arxiv.org/abs/2405.00332 ; https://arxiv.org/abs/1905.12580 (similar models) ; https://arxiv.org/abs/2504.20879 ; response https://arena.ai/blog/our-response
- **Figure:** 3.

### 4. The conditions may differ (330 words)
- **Point:** the thing that was scored is a model plus a harness plus a budget.
- **Steps:** (a) From `agents`: the harness decides which tools, limits and context the model gets. In the same audit, submissions with one model (Claude 3.5 Sonnet) across nine harnesses ran from 168 to 317 solved tasks, 29.8 points. The whole top thirty spans 8.8. (b) Care: these are submissions by different teams at different dates. The paper gives a floor for comparison. Where the same harness and model were submitted more than once, results still ranged over a median of 27 tasks; one pair scored 198, 277 and 314. Some of the "harness effect" is therefore change between versions and dates. (c) From `inference-time-compute`: the effort setting alone moved DeepSeek-V4-Pro on HLE (difficult expert questions) from 7.7 to 34.5 to 37.7. (d) Several attempts, or a selector over attempts, change the question from pass@1 to something else. (e) What to demand of any reported number: test version, harness, effort and token budget, attempts, who ran it, and intervals.
- **Source:** 2609.17394, section 4; https://arxiv.org/abs/2606.19348, Table 7.
- **Figure:** 4.

### 5. Measuring agents in hours (420 words)
- **Point:** a better unit does not remove the three questions. It moves them.
- **Steps:** (a) Percentages on a fixed test saturate and cannot be compared across tests. METR's alternative: time how long skilled people take on each task, fit the model's success against the logarithm of that time, and report where the curve crosses 50%. (b) Read it properly: a 40-hour horizon means a coin-flip on tasks that take a person 40 hours. It does not mean that the model works alone for 40 hours, nor that it is reliable. In METR's 2025 study 80% horizons were four to six times shorter. (c) Validity: in the November 2026 update, human runs directly supply only 9% of the time estimates. The rest come from public records, experts and extrapolation. The people timed were allowed to use an AI model for implementation. (d) Noise: GPT-6 Astra, 40 hours, 95% interval 13 to 2,645. Few tasks are long enough for the model to fail, so nothing pins down where the curve falls. It flattens and the upper end runs away. (e) The estimates matter as much as the runs. Changing the assumed times of two tasks moves the result to 29 hours (14 to 946). Making the estimates for the higher score thresholds on the new tasks four times longer gives 32 hours and a far narrower interval, 13 to 120: failures now sit further out and pin the curve down. (f) What is steadier: METR says that errors are shared between models, so the trend is better known than any one point: a doubling about every 3.6 months, interval 2.1 to 4.9.
- **Sources:** https://arxiv.org/abs/2503.14499 ; https://metr.org/blog/2026-11-20-q4-2026-capability-update/
- **Figure:** 5. **`<Check>` 2** before the interval is shown.

### 6. Reading the next score (130 words)
- **Point:** a better test does not end the questioning.
- **Steps:** (a) In February OpenAI recommended SWE-bench Pro as the replacement. On 8 July 2026, after a similar audit, it estimated that about 30% of its tasks are broken and withdrew the recommendation. The replacement failed the first question within five months. (b) Apply the three questions to the opening. Some of the six points may be ability. The published evidence cannot say how much, because the items are flawed, the top systems overlap and the harnesses differ. Hand-off.
- **Source:** https://openai.com/index/separating-signal-from-noise-coding-evaluations

## Figures (5)

**1. Signature: "Same board, different reasons" (score decomposer, live ranking).**
- *Shows, left:* five fictional models as rows, each with a waterfall from true ability (share of sound tasks it solves unaided) to public score. Steps: minus what flawed items cost; plus sound items passed because the answer was seen; plus flawed items passed because the answer was seen; plus harness; plus or minus luck. *Right:* the same models ordered by true ability and by score, joined by lines, so that crossings are visible.
- *Model:* with ability a, share of items seen c, share of flawed items f: sound items pass with probability c + (1-c)·a; flawed items pass only if seen. Expected score = (1-f)·(c + (1-c)·a) + f·c. Harness adds h points to a. Each item has its own difficulty (log-odds spread 3), so running a model again on the same 500 items varies less (about 1.4 points) than drawing 500 new items (about 2.2).
- *Primary controls:* three buttons applied in sequence to all five rows: "break 16% of the tests" (labelled "floor from the OpenAI audit"), "leak some answers" (each model's c), "let E report its best of ten runs". Then "fresh private test", which clears all three.
- *Behind "more settings":* f (0-40%); c, harness bonus and number of runs for a chosen model; "run again" and "new questions" as separate buttons.
- *Defaults and check values:* abilities A 60, C 56, E 54, B 52, D 50; seen shares B 25%, C 10%, D 5%, A and E none. Broken tests alone: 50.4, 47.0, 45.4, 43.7, 42.0, the true order. Leaks alone: B 64.0, C 60.4, A 60.0, E 54.0, D 52.5. Both: B 57.8, C 52.3, A 50.4, E 45.4, D 44.9. Best of ten reruns adds about 2.1 to E.
- *Status:* `illustrative="Five invented models; scores computed in your browser"`. The 16% is sourced.
- *Challenge:* make D, the weakest, come first. Contamination does it (c = 30% gives 59.4), and so does a harness bonus of 20 points (60.9). Best-of-k does not: even many reruns add only a few points.
- *Mobile:* ranking lines collapse into two numbered columns.
- *Notice:* broken tests alone lower everyone and change no rank. Leaked answers alone help some. Together, the broken tests become points that only a model with leaked answers can win, and B's lead over A grows from 4.0 to 7.4.

**2. "Which tasks tell them apart?" (matrix of 500 tasks).** 500 cells for two agents: both solved, both failed, only A, only B. The shared cells fade out and leave the disagreements as two facing groups. Default: the top two of SWE-bench Verified, with published counts (378 both, 86 neither, 18 and 18). Sliders for the number of disagreements and the gap. An exact two-sided paired test is computed on the disagreements: p-value, and smallest gap that reaches 0.05 (14 tasks at 36 disagreements, p = 0.029; 17 at 61, p = 0.040). Below, a strip of the top thirty by solved tasks with the paper's three tiers: 382-396 (8 systems), 362-378 (12), 352-359 (10). Caption: the tiers depend on the rule used and do not mean that members are equal. *Notice:* the shared cells never enter the calculation.

**3. "The ratchet" (multi-round simulation, two lines).** Many teams, ten rounds. In each round every team changes the published best a little; the change has a true effect and flips a few items by luck. The highest public score is published if it beats the record, and the next round starts from it. Two lines drift apart: the public score and the score on fresh items. *Reader changes:* number of teams, number of test items, how similar the teams' ideas are. *Model:* true effects have a spread of 0.3 points; each change flips 2% of items at random, which on 500 items is noise of 0.63 points; similarity is the correlation between the teams' changes. *Check values (averages):* ten teams, 500 items, unrelated ideas: public +10.7, true +2.0. Correlation 0.9: +4.8 and +0.9. 10,000 items, unrelated: +5.1 and +4.2. Illustrative. *Notice:* nobody saw the test. Similar ideas slow both lines; a larger test closes the gap between them. Distinct from `overoptimization` figure 1: many teams, accumulation over rounds, and no drift of a policy.

**4. "One model, nine harnesses" (dot-and-range chart, published).** Ranges in solved tasks out of 500: Claude 3.5 Sonnet 168-317 over nine harnesses; the top thirty submissions, 8.8 points in total. For Claude 4 Sonnet (eight harnesses) and GPT-4o (six) only the range widths, 99 and 78, are in the text; draw them as widths. Beside them, repeat submissions of one harness and model: 198, 277 and 314 as dots, and the median repeat range of 27 as a width. *Caption:* different teams and dates; not a controlled comparison. *Notice:* compare each harness range with the repeats before blaming the harness.

**5. "Where does the curve cross 50%?" (time-horizon fitter, computed).** Points: tasks placed by human time (1 minute to 200 hours, log scale), with success rates the reader can drag. A logistic curve is refitted live, with 50% and 80% crossings and bootstrap intervals (resample task families). Buttons: "remove the longest tasks", and "make the hard tasks' time estimates four times longer", which steepens the fit and *shrinks* the interval. A reference strip gives METR's published results for GPT-6 Astra: standard 40 h (13-2,645); two tasks re-estimated 29 h (14-946); higher thresholds four times longer 32 h (13-120). Points are illustrative, the strip sourced. *Check value:* a slope of 0.86 per natural-log unit puts the 80% horizon at one fifth of the 50% horizon. *Notice:* the upper limit runs away when no failures lie far out, and comes back when they do.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `construct-validity` | construct validity | Whether a test measures the ability it is named after. |
| `community-selection` | selection by a community | The inflation of a public score that arises when many teams choose methods by the same test and publish what raised it. |
| `paired-comparison` | paired comparison | Comparing two systems on the same items by looking only at the items where their outcomes differ. |
| `preference-leaderboard` | preference leaderboard | A ranking of models computed from people's votes between two anonymous answers. |
| `time-horizon` | time horizon | The length of task, measured by how long skilled people need, at which a model succeeds with a given probability, usually 50%. |

Not owned here: `benchmark` (`loss-and-capability`), `contamination` (`web-to-corpus`), `harness` (`agents`).

## Terms and ideas assumed
- `loss-and-capability`: benchmark, exact match, noise on small tests, metric artefacts (link only; do not repeat emergence).
- `web-to-corpus`: contamination. `rl-environments`: false rejection and false acceptance, SWE-bench. `agents`: harness. `limits-of-imitation`: scoring rules and abstention.
- `overoptimization`: winner's curse. `reward-models`: Bradley-Terry, length bias. `principles-ai-feedback`: judge biases.
- `inference-time-compute`, `rl-in-practice`: pass@k, effort. `reward-hacking`: runs that pass without doing the work.

## Misconceptions to correct
1. **"A higher score means a better model."** It means more accepted items under these conditions.
2. **"If nobody trained on the test, it is clean."** Choosing by the test can inflate it too, though rebuilt tests suggest that the effect is often modest.
3. **"A 40-hour horizon means that the model can be left alone for 40 hours."** It is a 50% success rate on tasks that take people that long.

## Check prompts
1. *Two agents solve 396 and 390 of the same 500 tasks, and disagree on 62. Can you rank them?* No. The gap is 6 tasks, 34 against 28. With 62 disagreements it takes 18.
2. *A new model fails almost none of the tasks in the suite. What happens to the upper end of its time-horizon interval?* It becomes very large, because no data shows where success falls off.

## Self-test questions
1. **Why does a flawed test favour a contaminated model over a more able one?** Passing it requires an unstated detail. A model that has seen the solution knows it; ability alone does not supply it.
2. **OpenAI found flaws in 59.4% of the tasks it audited. Why can you not say that 59.4% of the benchmark is flawed?** It audited tasks that a strong model often failed, and flawed tasks are over-represented there. What follows for the whole set is a floor of about 16%.
3. **Two systems have equal scores on 500 tasks. Give two very different situations that produce this.** They solve the same tasks, or each solves many that the other misses. Only the second suggests that combining them would help.
4. **How does selection by a community differ from over-optimizing a reward model?** No single policy is optimized and no distance from a starting point can be measured. The selection is spread over teams, and the failures are not published.
5. **A lab reports +4 points after changing the harness and the model together. What can you conclude about the model?** Nothing specific. Rerun the old model in the new harness.
6. **Why is METR more confident in the trend than in one model's horizon?** Errors in task difficulty shift all models together, so they largely cancel when models are compared over time.
7. **Name one change that would make a benchmark harder to select on, and its cost.** Private or continually renewed items. Outsiders can then no longer check them, and scores from different dates are harder to compare.

## Contested or unknown
- **Established:** contamination of SWE-bench Verified; selection among variants biases a maximum upward.
- **Contested:** how much community selection inflates public scores in practice (the rebuilt image tests found little; Chatbot Arena's critics and operators disagree); how well time horizons carry over to real work; how much of the variation between submissions is caused by the harness.
- **Unknown:** how much of any recent gain on agent benchmarks would survive on fresh items. Labs rarely publish the number of variants tried.

## Optional depth (at most two)
1. *The paired test in one paragraph.* McNemar: under "no difference", each disagreement is a fair coin.
2. *Reading a time-horizon fit.* p = σ(β(log h - log t)); what β does to the 80% horizon and why a small β inflates the upper limit.

## Hand-off
Fix the items, enlarge the test and equalize the conditions. A score still describes behaviour on what was asked. Training changed the whole model, including its behaviour on questions that nobody thought to ask. → `training-generalization`

## Sources
- Why we no longer evaluate SWE-bench Verified, OpenAI, 23 Feb 2026. https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/. Audit, categories, contamination probes, 74.9 to 80.9%.
- Separating signal from noise in coding evaluations, OpenAI, 8 July 2026. https://openai.com/index/separating-signal-from-noise-coding-evaluations. About 30% of SWE-bench Pro broken; recommendation withdrawn.
- SWE-bench Verified review, Epoch AI, 3 Sep 2026. https://epoch.ai/benchmarks/swe-bench-verified/review. The 16.4% floor; over 20% with reasonable confidence; "Flawed" rating.
- Coding Agents Have Converged, F. Liu et al., 2026. https://arxiv.org/abs/2609.17394. 378, 86 and 36; 0 of 29; 194 and 41 of 435; tiers; 29.8 and 8.8 points; repeats. Preprint.
- Do ImageNet Classifiers Generalize to ImageNet?, Recht et al., 2019. https://arxiv.org/abs/1902.10811. Rebuilt tests; order preserved.
- Model Similarity Mitigates Test Set Overuse, Mania et al., 2019. https://arxiv.org/abs/1905.12580. Why similar models overfit less.
- A Careful Examination of LLM Performance on Grade School Arithmetic, Zhang et al., 2024. https://arxiv.org/abs/2405.00332. GSM1k.
- The Leaderboard Illusion, Singh et al., 2025. https://arxiv.org/abs/2504.20879. 27 variants.
- Our response, LMArena, 2025. https://arena.ai/blog/our-response. Counter-claims.
- Measuring AI Ability to Complete Long Software Tasks, Kwa et al. (METR), 2025 (v4 July 2026). https://arxiv.org/abs/2503.14499. Method; 80% horizons four to six times shorter; correlated errors.
- Q4 2026 capability update, METR, 20 Nov 2026. https://metr.org/blog/2026-11-20-q4-2026-capability-update/. 9%; 40 h (13-2,645) and the two alternative estimates; 3.61 months (2.08-4.94).
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Scores by effort.

**Verification notes.** Read on 2026-12-28. (a) The LMArena response was read through a page summarizer; recheck wording before quoting. (b) The Leaderboard Illusion gives two different sizes for its simulated gain; use neither. (c) The 3.4-point threshold in section 2 is computed here from the median of 61 disagreements; it is not in the paper. Neither are the thresholds in figure 2. (d) The 36 disagreements follow from the paper's counts for the top two (500 - 378 - 86), and 18 each way from their equal scores. (e) GSM1k was built to detect contamination and links its drops to memorized items; do not present them as a measure of selection. Mania et al. was read in abstract only. (f) METR gives no 80% horizons in the text of the 2026 update, only in a figure. (g) The V4 effort scores were taken from the `inference-time-compute` outline (Table 7).
