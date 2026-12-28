# Buying accuracy at inference time

- **id:** `inference-time-compute` (6.2)
- **Central question:** When does thinking longer or sampling more beat a bigger model?
- **Argument in one line:** repeated sampling shows that a model can often produce a right answer it rarely gives; turning that into accuracy requires selecting it; selection is the bottleneck, and serial thinking spends the same budget differently.
- **Hard ideas (two):** coverage versus selection; serial versus parallel spending. Weights are frozen throughout. No training of any kind in this lesson.

## After this lesson the reader can explain
1. What pass@k measures, how it is estimated, and why it is an upper bound on accuracy and not an accuracy.
2. Why majority voting can get *worse* with more samples, and what property of the errors decides it.
3. Why an imperfect verifier fails on exactly the rare right answers that sampling was meant to find.
4. Why more thinking and more samples are different purchases, and when a larger model is the better one.
5. What a reasoning-effort setting changes at inference time.

## Opening
**Pick-up from `chain-of-thought`.** Tokens buy computation. The last lesson spent them all on one chain. The alternative is several independent attempts.

**The problem.** "What is the smallest positive integer with exactly 28 divisors?" The answer is 960 = 2^6 · 3 · 5, since 7 · 2 · 2 = 28. Suppose a model answers 960 in 30% of its attempts (illustrative). Its most common reply is 1,728 = 2^6 · 3^3, which has 7 · 4 = 28 divisors and is not the smallest. Ask once and it is probably wrong. Ask eight times and at least one reply is right with probability 1 - 0.7^8 = 94%. Has the model become 94% accurate? Only if someone can tell which reply to keep.

## Sequence (about 2,050 words)

### 1. The answer is often already there (450 words)
- **Point:** sampling reveals right answers that a single attempt hides. Define pass@k with care, because `teach-or-elicit` rests on it.
- **Steps:** (a) For one problem with per-attempt success p, pass@k = 1 - (1-p)^k: the probability that at least one of k attempts is right. (b) For a benchmark, average this over problems. (c) Problems differ, so the curve is not 1 - (1 - average p)^k. Problems with p near zero dominate its slow upper part. (d) What it assumes: something recognizes a right attempt perfectly. It is a statement about the model's distribution over responses (`tokens-and-sampling`), and an upper bound for anyone using it. (e) p = 0 and p = 0.0001 look the same until k is large. Failing in every one of 1,024 attempts is still compatible with p up to about 0.29% (one-sided 95% bound). (f) It also counts lucky guesses, so it is safest where guessing is hard. (g) Returns diminish: coverage is often close to linear in the *logarithm* of the number of samples, so each equal gain costs a multiple of the last.
- **Numbers:** Llama-3-8B-Instruct on MATH: coverage 82.9% at 100 samples, 98.44% at 10,000. DeepSeek-Coder-V2-Instruct on SWE-bench Lite (a 300-task subset of a benchmark that asks for code changes fixing real GitHub issues): 15.9% with one attempt, 56% with 250. Gemma-2B on CodeContests: 0.02% to 7.1% at 10,000. All Brown et al. 2024, https://arxiv.org/abs/2407.21787. The 0.29% bound: 2610.04158, appendix.
- **Figures:** 1 (signature, coverage panel) and 2.

### 2. Voting returns the most common answer (350 words)
- **Point:** without a checker, agreement is a signal, and it works only if errors disagree with each other.
- **Steps:** (a) Majority vote (self-consistency): sample many chains, keep the final answer that appears most often. (b) It helped a great deal: PaLM 540B on GSM8K goes from 56.5% with one greedy chain to 74.4% with a vote over 40. (c) As the number of samples grows, the vote converges to the *mode* of the answer distribution. If 960 has 30% and wrong answers are scattered, each below 30%, accuracy rises toward 100%. If 1,728 has 38%, accuracy falls toward 0. (d) Computed for the example: scattered errors (20, 20, 15 and 15%) give 30%, 50%, 68% at 1, 15, 41 votes; a shared error at 38% (the rest 12, 10 and 10%) gives 30%, 33%, 26%. (e) The errors come from one set of weights, so they share causes. These are the correlated errors met among judges in `principles-ai-feedback`. (f) On MATH, the same experiment that found 98.44% coverage improved from 40.50% to only 41.41% when choosing by vote or reward model over the same range of samples.
- **Sources:** Wang et al. 2022, https://arxiv.org/abs/2203.11171 ; Brown et al. (above).
- **Figure:** 1 (vote panel). **`<Check>` 1** before the vote toggle.

### 3. A verifier is anything that scores a finished answer (450 words)
- **Point:** coverage becomes accuracy only through selection, and the demand on the verifier grows as right answers become rarer.
- **Steps:** (a) Define *verifier*: unit tests, a proof checker, a script that counts divisors, or a learned model such as the reward models of Section 5. (b) With a perfect one, accuracy equals coverage. Counting divisors checks "exactly 28" easily; "smallest" also needs a search below 960. Checking part of a question is not checking the question. (c) With an imperfect one, the share of accepted answers that are right is p·a / (p·a + (1-p)·b), where a is the rate of accepting right answers and b of accepting wrong ones. With a = 0.9 and b = 0.1: p = 30% gives 79%; p = 1% gives 8%. This is the ceiling if you pick at random among accepted answers, and sampling more does not raise it. (d) So rare right answers need a verifier that very seldom accepts a wrong one. Verdicts also repeat: a program gives 1,728 the same verdict every time. A checker that tests only "exactly 28 divisors" accepts every copy of 1,728 and 24,576, and more samples bring more copies. This is the shared-error problem of section 2, now inside the selector. (e) Refer back in one sentence to `overoptimization`: taking the highest of n noisy scores selects noise. (f) Scoring the outcome or each step: Lightman et al. trained one reward model on final outcomes and one on step labels. Choosing the best of 1,860 solutions per problem on a MATH subset, they solved 72.4% and 78.2%; majority vote gave 69.6%. Step labels say *where* a solution went wrong. They cost 800,000 human step labels, and the two training sets are not directly comparable.
- **Source:** Let's Verify Step by Step, https://arxiv.org/abs/2305.20050
- **Figures:** 1 (verifier panel) and 3. **`<Check>` 2** before step (c).

### 4. Longer or wider (450 words)
- **Point:** a serial budget and a parallel budget fix different failures.
- **Steps:** (a) Parallel attempts are independent: they cannot build on each other, they finish in the time of one, and they need selection. (b) One longer chain can use its earlier results and repair its errors (`chain-of-thought`), selects its own answer, and makes the user wait. (c) If each attempt is too short to finish the problem, no number of attempts helps. If the model is locked onto a wrong method, more length may not help and a fresh start may. (d) Evidence that length can win: DeepSeek reports that 64-way majority voting lifts GPT-4o from 9.3% to 13.4% on AIME 2024 (30 competition problems with integer answers), where DeepSeek-R1 scores 79.8% with one long chain. They are different models, so this is not a controlled comparison of the two ways of spending. (e) Evidence that they combine: R1 itself rises from 79.8% to 86.7% with majority voting, and its pass@64 is 90.0%. (f) Snell et al. find that the best mix depends on difficulty: easier problems favour revising in sequence, harder ones a balance of both. Revising has its own cost: their model turned about 38% of correct answers back into wrong ones before a selection step was added.
- **Sources:** DeepSeek-R1, appendix E.4, https://arxiv.org/abs/2501.12948 ; Snell et al. 2024, https://arxiv.org/abs/2408.03314
- **Figure:** 4.

### 5. When the bigger model is the better purchase (350 words)
- **Point:** inference compute substitutes for size only within reach of the smaller model, and only if usage is light.
- **Steps:** (a) Same paper, a model about 14 times larger, FLOPs matched. The outcome turns on two things: difficulty relative to the small model, and how heavily the model will be used, measured as inference tokens per pretraining token. (b) Easy and medium questions with light use favour inference compute. The hardest questions, or heavy use, favour the larger model. On the hardest fifth, no method made much progress. (c) How this reaches a user: a *reasoning effort* setting is a serial budget. Example: DeepSeek-V4-Pro on HLE (very hard expert-written questions) scores 7.7% without thinking, 34.5% at High and 37.7% at Max; on GPQA Diamond (graduate-level science, multiple choice) 72.9, 89.1 and 90.1. State that each mode was trained differently, so this is not the same policy cut off at different lengths; how it is trained is `rl-in-practice`. (d) Practical reading: compare models at matched effort or cost (link to `evaluation`).
- **Source:** DeepSeek-V4, Table 7, https://arxiv.org/abs/2606.19348
- **Figure:** 5.

Close with the hand-off.

## Figures (5)

**1. Signature: "Sampling lab: is 960 in the pile, and can you find it?" (live simulation).**
- *Shows:* a tray of n answer chips, each a full attempt reduced to its final answer: 960, 1,728, 720 (30 divisors), 24,576 (= 2^13 · 3, 28 divisors), other. Below it, three selectors side by side: *Oracle* (is 960 present?), *Vote* (largest pile), *Verifier* (accepts or rejects each chip, then picks one accepted chip at random). Each shows the answer it returns on this draw, and its success rate over many draws.
- *Reader changes:* main control n (1-64, log steps), a resample button, and a switch between scattered and shared errors, which moves probability between 1,728 and the other wrong answers. Under "more settings": success rate p (1-60%); how often the verifier accepts a right answer (50-100%) and a wrong one (0-50%); "same answer, same verdict"; and a preset "checks the count, not 'smallest'", which accepts every 960, 1,728 and 24,576.
- *Computed:* coverage exactly as 1 - (1-p)^n; vote and verifier success by 5,000 simulated draws with a seeded generator, or exactly for small n; the ceiling p·a/(p·a+(1-p)·b) as a tick on the verifier's bar. For the preset the ceiling is 30/(30+38+10) = 38%. If nothing is accepted, the verifier returns a random chip; say so.
- *Defaults:* n = 8, p = 30%, shared errors (1,728 at 38%, 720 at 12%, 24,576 at 10%, other 10%), a = 0.9, b = 0.1, verdicts independent. Coverage 94%, vote about 34%, verifier about 77% (its ceiling is 79%; in 4% of draws nothing is accepted). The three bars disagree before anything is touched.
- *Lower strip:* the same three quantities as curves against n, with the current n marked.
- *Colors:* one per selector throughout. Right chips get a check mark as well as color.
- *Status:* `illustrative="Simulated in your browser; the answer rates are invented"`. If a named small open model is sampled for real, replace the defaults and say which model and settings.
- *Notice:* (i) with shared errors, raising n lowers the vote; (ii) at p = 1% coverage still climbs while the verifier stays near 8%; (iii) accepting 1% of wrong answers instead of 10% does more for rare answers than any number of samples; (iv) with the count-only preset, raising n does not lift the verifier above 38%.

**2. "Coverage keeps climbing" (published data).** Log-x chart from Brown et al.: MATH with Llama-3-8B-Instruct, coverage 82.9% at 100 and 98.44% at 10,000, against best selection 40.50% and 41.41%. Plot the four exact points and join them with a thin line marked "endpoints only". A second small panel gives SWE-bench Lite, 15.9% at 1 and 56% at 250. If curves are digitized, label them approximate. *Notice:* the gap between the two lines is the selection problem, and a hundredfold more samples bought 15.5 points of coverage.

**3. "Two ways to grade a solution" (annotated example).** One six-line attempt at the 28-divisor question that ends at 1,728. The outcome scorer gives one mark at the end. The step scorer marks line 4 ("so use the two smallest primes with exponents 6 and 3") as the first error. A second attempt reaches 960 through a wrong justification: the outcome scorer passes it, the step scorer does not. Constructed text, labelled. Footer: 69.6 / 72.4 / 78.2 with source.

**4. "Same tokens, spent two ways" (budget split, computed heat strip).** Fixed budget of B tokens; slider from one chain of length B to many short chains. Model (illustrative): a problem needs a minimum length to finish, drawn from a distribution; each finished chain is right with probability p, which rises slowly with length. Selector: oracle or vote. A small area diagram shows chains as horizontal bars (time runs right), so wall-clock time is visible. Presets "long problem" and "many possible approaches". *Notice:* the best split moves with the problem, and the parallel side finishes sooner.

**5. "Effort against score" (published data, dot plot).** DeepSeek-V4-Pro at Non-think, High and Max on GPQA Diamond (72.9, 89.1, 90.1), HLE (7.7, 34.5, 37.7), LiveCodeBench (56.8, 89.8, 93.5), Apex (0.4, 27.4, 38.3), IMOAnswerBench (35.3, 88.0, 89.8). Exact values, Table 7. Selector to add V4-Flash, so a small model at Max can be compared with a large one at High: HLE 34.8 against 34.5. *Notice:* the last step of effort buys little on GPQA and a lot on Apex.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `pass-at-k` | pass@k | The probability that at least one of k independent attempts at a problem is right, averaged over problems. It assumes a perfect way of recognizing a right attempt. Also called coverage at k samples. |
| `verifier` | verifier | Anything that scores a finished answer: a test suite, a proof checker, a comparison with a known answer, or a learned model. |
| `majority-vote` | majority vote | Sampling several answers and keeping the most common one. Also called self-consistency. |
| `process-reward-model` | process reward model | A learned scorer that rates each step of a solution, in contrast to one that rates only the outcome. |
| `reasoning-effort` | reasoning effort | A setting that tells a model how much to think before answering. In effect, a serial token budget. |

## Terms and ideas assumed
- `tokens-and-sampling`: the model as a distribution over whole responses.
- `chain-of-thought`: serial depth, error propagation.
- `reward-models`: a learned scorer. `overoptimization`: best-of-n, selecting on error.
- `principles-ai-feedback`: correlated errors.
- `inference-cost`: price of written tokens, latency and batching. `scaling-laws`: fixed budgets, lifetime usage.

## Misconceptions to correct
1. **"98% coverage means the model can do 98% of the problems."** It means a perfect selector could, given 10,000 tries each.
2. **"More votes are always at least as good."** The vote converges to the most common answer, right or wrong.
3. **"Sampling more and thinking longer are interchangeable."** One needs a selector and gives independent tries; the other builds on itself and takes time.

## Check prompts
1. *960 is produced 30% of the time and 1,728 is produced 38% of the time. What happens to majority-vote accuracy as you go from 1 to 1,000 samples?* It falls toward zero, because 1,728 becomes the clear winner.
2. *A verifier accepts 90% of right answers and 10% of wrong ones. If 1% of attempts are right, what share of accepted answers are right?* About 8%: 0.009 against 0.099 of accepted wrong ones.

## Self-test questions
1. **Two models have the same average success rate, 30%. On model A every problem has p = 0.3; on model B 30% of problems have p = 1 and the rest p = 0. Compare pass@1 and pass@100.** Pass@1 is 30% for both. At k = 100, A is near 100% and B is still 30%. Pass@k depends on how success is spread over problems.
2. **Why is pass@k an upper bound on what a user gets?** It assumes a perfect selector. Any real selector sometimes picks a wrong answer or rejects a right one.
3. **A lab reports that voting over 64 samples barely helps. Name two different explanations.** The wrong answers may be shared, so the mode is wrong; or the model may almost always give the same answer, so there is little to vote on.
4. **Why does code benefit more directly from repeated sampling than essay writing?** Tests can recognize a right program cheaply. An essay has no such check, so a large pile only moves the problem to a judge.
5. **When should a team pay for a larger model instead of more inference compute?** When the questions are beyond the smaller model's reach, so its success rate is near zero, or when usage is so heavy that repeated inference cost exceeds the one-time training cost.
6. **A model fails a problem in all 1,024 attempts. Can you conclude that it cannot solve it?** No. A success probability of up to roughly 0.3% is consistent with that result.

## Contested or unknown
- **Established:** coverage grows over orders of magnitude in samples; selection without an automatic check plateaus early.
- **Contested:** how far longer chains can replace scale. The results depend on the model, the task and the period; the Snell et al. models were specially fine-tuned to revise and verify.
- **Not disclosed:** how closed models use parallel samples behind a single visible answer.

## Optional depth (at most two)
1. *Estimating pass@k without bias.* From N attempts with C right, use 1 - C(N-C, k)/C(N, k) per problem, averaged. Why plugging C/N into 1-(1-p)^k is biased, and why it matters for small k and N.
2. *Why coverage looks linear in log k.* A single problem saturates exponentially; averaging over a population with many very hard problems gives a slow curve. One small chart or two sentences.

## Hand-off
A right answer at 30% is in the model but unreliable, and paying for eight attempts and a verifier on every question is expensive. A verifier can be run *before* deployment as well. Can training raise the 30%? → `rlvr`

## Sources
- Large Language Monkeys, Brown et al., 2024. https://arxiv.org/abs/2407.21787. Coverage, the selection gap, the pass@k estimator.
- Self-Consistency Improves Chain of Thought Reasoning, Wang et al., 2022. https://arxiv.org/abs/2203.11171. Majority vote, 56.5 → 74.4 on GSM8K with PaLM 540B.
- Let's Verify Step by Step, Lightman et al., 2023. https://arxiv.org/abs/2305.20050. 72.4 / 78.2 / 69.6 at best of 1,860; 800K step labels.
- Scaling LLM Test-Time Compute Optimally, Snell et al., 2024. https://arxiv.org/abs/2408.03314. Difficulty dependence, 14× comparison, 38% reversals.
- DeepSeek-R1, DeepSeek-AI, 2025. https://arxiv.org/abs/2501.12948. Voting against long chains.
- DeepSeek-V4, DeepSeek-AI, 2026. https://arxiv.org/abs/2606.19348. Scores by effort mode.
- How RL Reshapes LLM Reasoning, 2026. https://arxiv.org/abs/2610.04158. The 0.29% bound for 0 of 1,024.

**Verification notes.** Numbers read in the papers on 2026-12-28. The vote and verifier figures for the 960 example were computed for this outline (60,000 simulated votes per setting, ties broken at random). The 30% success rate and the wrong-answer shares are invented. "On the hardest fifth" refers to the paper's difficulty bin 5. No published pass@k curve has been digitized.
