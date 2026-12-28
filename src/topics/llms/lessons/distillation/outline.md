# Distillation: one model from many teachers

- **id:** `distillation` (7.6). Show "last checked 2026-12-28".
- **Central question:** How can one model acquire what several expensive training runs found?
- **Argument in one line:** Skills learned by RL are found expensively but, once a model has them, that model can state its opinion on every token; a student can be trained on those opinions cheaply; whether it learns well depends on two separate choices, whose text is scored and which direction of KL measures the disagreement, and in all cases it inherits its teachers' mistakes.
- **Hard ideas (two):** KL direction; scoring the student's own text.

## After this lesson the reader can explain
1. Why labs end up with specialists, and what is wrong with the simplest ways to merge them.
2. Why a teacher's distribution over the next token says more than its answer, and more than a reward at the end.
3. What forward and reverse KL each penalize, and what a student too small to match its teacher does under each.
4. Why "whose text" and "which KL" are separate choices, and how they interact.
5. What distillation can restore or merge, and what it cannot add or correct.

## Opening
**Pick-up from `long-horizon-rl`.** Training by domain leaves several models. A user wants one.

**The problem.** Kimi K3's training produced nine experts: three domains, each at three levels of effort. Why not train a single model on everything from the start, or pass one model through the domains in turn? And if separate runs are better, how do nine models become one without repeating nine RL runs?

## Sequence (about 2,200 words)

### 1. Why specialists exist (200 words)
- **Point:** practice transfers weakly on average, and training everything together or in sequence has costs, so separate runs are attractive.
- **Steps:** (a) In a 2026 study of small agents, training in one environment raised success in the others by about 3 points on average. Between similar environments it was more: practice in search raised web shopping by 18.5 points for the 7B model. So coverage needs practice in many environments. (b) All at once, domains interfere; one after another, a later domain can undo an earlier one. How much depends on the setup: the agent study found little forgetting in sequence, and a comparison on Qwen3-30B-A3B found some, in mathematics. (c) So a common answer is to train apart and merge later.
- **Sources:** Can RL Improve Generalization of LLM Agents? https://arxiv.org/abs/2603.12011 ; MOPD, Table 2, https://arxiv.org/abs/2606.30406
- **Figure:** none.

### 2. A teacher has an opinion on every token (400 words)
- **Point:** finding a skill by RL is a search with sparse feedback; copying it from a model that has it is not.
- **Steps:** (a) Recap the signal per attempt: an end reward gives at most one bit (`policy-gradients`, `long-horizon-rl`). A demonstration gives one token per position. A teacher gives a probability for every possible token at every position. (b) Example. After "360 = 2^3 · 3^2 · 5, so the number of divisors is (3+1)", the teacher may put 0.9 on "(" and 0.08 on "·". Both are fine; "+" has almost nothing. A demonstration would show one of them and treat the other as wrong. (c) Training a model to match another's output distribution is distillation. (d) The cheapest form is already known: let the teacher write, fine-tune the student on the text. That is `supervised-fine-tuning` on model-written data, and in expectation it has the same objective as matching the teacher's probabilities on the teacher's text.
- **Figure:** 1.

### 3. Whose text? (450 words)
- **Point:** a student trained only on the teacher's text never learns what to do after its own mistakes.
- **Steps:** (a) From `limits-of-imitation`: the student leaves the demonstrated path and finds itself in states where it had no training. (b) Turn it round. The student writes, and the teacher scores each token the student wrote: how likely would you have been to write this here? This is on-policy distillation. The lesson from `limits-of-imitation` is paid off here. (c) Only the student has to generate. The teacher reads the text once, which is cheap (`inference-cost`). (d) Real example: a 4B student treats a question about ice cubes in a frying pan as arithmetic. A 235B teacher penalizes most the tokens that begin the wrong line of reasoning, and hardly the wrong final answer, because after that reasoning the answer was to be expected. (e) Result: Qwen started from an 8B model that had already been distilled on teacher text. From there RL raised AIME 2024 from 55.0 to 67.6 in 17,920 GPU-hours. On-policy distillation reached 74.4 in 1,800. The gain is what scoring the student's own text added after copying the teacher's text had done its part. (f) Read the comparison fairly. It assumes that a stronger teacher exists, and the table does not count the cost of making it. It is a cheap way to transfer a skill, not to discover one. (g) Coverage, from `teach-or-elicit`: with distillation pass@64 rose from 90.0 to 93.3; with RL it stayed at 90.0. The teacher brings something from outside the student.
- **Sources:** On-Policy Distillation (blog), Thinking Machines; Qwen3, Table 21
- **Figure:** 1 again (student's text, scored), 2, then 3 at (e). **`<Check>` 1** before (d).

### 4. Which direction? (500 words)
- **Point:** when a student cannot match the teacher exactly, the direction of the KL decides what it gives up.
- **Steps:** (a) KL is not symmetric. *Forward KL* averages over what the teacher would write. It charges heavily when the teacher gives weight to something and the student gives almost none. The student covers. (b) *Reverse KL*, named in `rlhf`, averages over what the student would write. It charges heavily when the student does something the teacher would almost never do. Leaving out one of the teacher's options costs little. The student commits. (c) Small example (figure 4, checked): a teacher with two peaks, 65% near −2 and 35% near 2.2; a student that can only be one bell curve. Forward KL gives a curve centred at −0.5 with a spread of 2.1, putting much of its mass between the peaks, where the teacher almost never goes. Reverse KL gives a curve on the larger peak with the teacher's own spread, 0.6, and ignores the other. (d) What carries over to language models, and what does not. A next-token distribution can hold two peaks without trouble, so forward KL does not average two proofs into one. The trouble starts when the student lacks the capacity to match the teacher. Under forward KL it then spreads probability onto tokens the teacher rarely uses, or switches style midway. Under reverse KL it keeps one way of proceeding and loses others. (e) Which is better depends on the use: sampling once favours commitment, sampling many times favours coverage. A 2026 study found larger pass@k gains with forward KL.
- **Source:** GKD https://arxiv.org/abs/2306.13649 ; On-Policy or Off-Policy? https://arxiv.org/abs/2609.35259
- **Figure:** 4 (signature).

### 5. Two choices, not one (250 words)
- **Point:** the usual pairs (teacher's text with forward KL, student's text with reverse KL) are a habit; the choices can be crossed, and how they interact is an active question.
- **Steps:** (a) A September 2026 study crossed them with students of 1 to 1.5B parameters. Forward KL gave 71 to 73% accuracy whoever wrote the text and at both learning rates. Reverse KL ranged from 35 to 72%; most of that spread comes from the learning rate, and at the lower rate it did best on the student's own text. (b) Reason: reverse KL depends on what the student would do, and its gradient nearly vanishes for options the student has dropped. (c) Student text as such brought no consistent gain in accuracy or forgetting. (d) The limits matter here. Answers averaged 94 to 135 tokens in the main experiments and stayed under 2,000 everywhere. In the one longer test (622 tokens on average, one run per condition), student text with reverse KL scored highest at the lower learning rate. Drift has little room to grow in 100 tokens. Labs use student text on far longer tasks, which nobody has tested in this controlled way.
- **Source:** https://arxiv.org/abs/2609.35259
- **Figure:** none; the four results as a small table. **`<Check>` 2** before it.

### 6. Merging and restoring (400 words)
- **Point:** the same step merges specialists, merges effort levels and recovers lost skills.
- **Steps:** (a) *Merge domains and efforts:* Kimi K3's student receives a prompt with a domain and an effort level, writes, and is scored by the one matching expert among nine. It is never asked to please two teachers on the same prompt. DeepSeek-V4 merges more than ten teachers with reverse KL on the student's text. This replaced the mixed RL stage of its previous model. (b) *Against the alternatives* (figure 5): of the gap between the starting model and three specialists, plain averaging of weights closed 33%. Another recipe, task arithmetic, which adds the specialists' changes in weights to the starting model, closed 86%, more than training in sequence (78%) and close to mixed RL (88%). Distillation closed 94%, in its proposers' own test. They call weight merging highly sensitive to the recipe. (c) Why averaging failed here and helped in `mid-training`: a shared start is necessary, not sufficient. Olmo's two runs were short and saw similar data; specialists move further and in different directions. This is our reading, not a tested result. (d) *The teacher must be close.* When the same authors replaced the mathematics specialist by a much stronger outside model, Qwen3-235B, the student's mathematics got worse. Its initial disagreement with that teacher was about five times larger. This is a reason to branch all specialists from one checkpoint. (e) *Restore:* GLM-5 ends its pipeline by using its own earlier checkpoints as teachers, to recover skills weakened by later stages. (f) What it cannot do: correct what the teachers got wrong. A teacher that learned a hack will score the hack as good. Skills no teacher has must still be found by RL or data. (g) Not every lab uses this step. The Olmo 3 recipe, for one, is SFT, DPO and RL. Hand-off.
- **Sources:** Kimi K3, section 4.1.3; DeepSeek-V4, section 5.1.2; MOPD, Table 2; GLM-5, section 3.5
- **Figure:** 5.

## Figures (5)

**1. "What each signal says about one attempt" (annotated tokens, three views).** One flawed student solution to the 7,560 question (it forgets the factor 7 and ends at 32), as token chips. Views: *end reward*, all tokens tinted alike by a single 0; *demonstration*, the teacher's own solution alongside, with no marks on the student's text; *teacher's score per token*, tint by log(teacher probability / student probability). In the third view the tint peaks where the factor is dropped and is faint at "32". Tap a token to see both models' top five options. Probabilities are written for the lesson and labelled illustrative; the pattern follows the published example, linked. *Notice:* the final wrong number is barely penalized. The cause is.

**2. "The state the teacher never visits" (small decision tree, computed).** Two steps. The first can go right or wrong; after a mistake, the second can recover or not. Each branch shows the teacher's and the student's probability, and each state shows how often it is visited in the chosen text. Switch: teacher's text or student's text. Visit rates are computed from whoever writes, and training applies the KL gradient in each state in proportion to them. "Train" advances the updates.
- *Start:* first step right, teacher 0.98, student 0.70. Recovery after a mistake, teacher 0.90, student 0.10. The state after a mistake is therefore visited in 2% of teacher text and 30% of student text.
- *Reference values (forward KL, step size 1, 50 updates):* recovery rises to 0.19 on teacher text and 0.50 on student text; overall success 0.975 and 0.984. With the option "the first slip cannot be trained away" (it stays at 30%): recovery 0.19 and 0.85, overall 0.76 and 0.96.
- *Label:* illustrative; numbers written for the lesson, updates computed. *Mobile:* the tree runs top to bottom.
- *Notice:* the student's text sends practice where the student fails. The advantage is small if the student can learn not to slip, and large if it keeps slipping.

**3. "A tenth of the cost, once a teacher exists" (published data, aligned dot plot).** Qwen3-8B, three rows: already distilled on teacher text, + RL, + on-policy distillation. Columns AIME 2024 (55.0 / 67.6 / 74.4), AIME 2025 (42.8 / 55.5 / 65.5), MATH500 (92.4 / 94.8 / 97.0), LiveCodeBench (42.0 / 52.9 / 60.3), GPQA-Diamond (55.6 / 61.3 / 63.3), GPU-hours (17,920 / 1,800). Toggle to pass@64 (90.0 / 90.0 / 93.3 and 83.3 / 83.3 / 86.7). A dashed empty bar beside the cost reads "making the teacher: not reported". Exact values, Table 21.

**4. Signature: "Cover or commit" (one situation, live fit).**
- *Shows:* one large density plot. The teacher's two-peaked curve is filled; the student's single bell curve is a line that settles by gradient descent. A thin strip beneath shows where the disagreement is being charged.
- *Reader changes:* the direction of KL (main control); the teacher's peaks, dragged to change their place and weight. "More settings": the student's starting position, and one or two bell curves for the student.
- *Reference values (teacher 65% at −2, 35% at 2.2, spread 0.6; grid search):* forward KL gives centre −0.5, spread 2.1, with 38% of the student's mass between −1 and 1.2, where the teacher has 5%. Reverse KL gives centre −2.0, spread 0.6, KL 0.43. Started near the other peak it settles at 2.2, KL 1.05, a local minimum. With two bell curves both directions fit the teacher.
- *Implementation:* densities on a grid of about 140 points, a few hundred gradient steps from the shown start.
- *Label:* `illustrative="Computed in your browser on a one-dimensional toy"`. The caption states the toy's limit: a next-token distribution can hold several peaks, so for a language model the constraint is capacity and not shape.
- *Mobile:* the plot at full width, peaks moved by sliders.
- *Notice:* the two directions agree when the student can match the teacher, and part as soon as it cannot.

**5. "Six ways to end up with one model" (published data, bars).** Share of the gap to the specialists that is closed on Qwen3-30B-A3B: averaging weights 0.33, sequential training 0.78, fine-tuning on teachers' text 0.82, adding weight changes 0.86, mixed RL 0.88, on-policy distillation 0.94 (Table 2, normalized score). Tapping a bar shows per-benchmark values. The caption names the authors as the proposers of the last method. *Notice:* the lowest bar and one of the higher ones are both weight merges.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `distillation` | distillation | Training one model, the student, to reproduce the output probabilities of another, the teacher. |
| `specialist-model` | specialist | A copy of a model trained further on one domain or setting. |
| `on-policy-distillation` | on-policy distillation | Distillation on text that the student writes itself, with the teacher scoring each token. |
| `forward-kl` | forward KL | A measure of disagreement averaged over what the teacher would write. It penalizes the student for leaving out what the teacher does. |
| `mode-covering` | covering | Spreading probability over everything the target distribution does, even at the cost of filling the gaps between. |
| `mode-seeking` | committing (mode-seeking) | Concentrating probability on some of what the target distribution does and avoiding what it does not. |

## Terms and ideas assumed
- `limits-of-imitation`: drift. `supervised-fine-tuning`: training on model-written text, forgetting. `policy-gradients`: on-policy.
- `rlhf`: KL penalty and its direction, reverse KL. `overoptimization`: KL distance. `teach-or-elicit`: pass@k as coverage, data from outside the model.
- `rl-in-practice`: effort levels. `long-horizon-rl`: signal per episode, mixed runs against specialists. `inference-cost`: reading is cheaper than writing.

## Misconceptions to correct
1. **"Distillation is a way to make small models."** That is one use. Here teacher and student have the same size, and the aim is to combine or restore skills.
2. **"It is a cheaper kind of RL."** It transfers what a teacher has. Someone must first have found it.
3. **"On-policy means reverse KL."** They are separate choices that are often made together.

## Check prompts
1. *A student's solution goes wrong at step 2 and ends in a wrong number. Which token will the teacher mark down most?* The one that begins the error. After it, the wrong final number is what the teacher would also expect.
2. *A student can produce only one style, and the teacher uses two equally. What does each direction of KL lead to?* Forward: probability spread over both and over what lies between, including things the teacher rarely does. Reverse: one of the two.

## Self-test questions
1. **Why can distillation need far less compute than the RL run that produced the teacher?** The teacher gives a target for every token, while RL had to find the behaviour from one reward per attempt.
2. **What problem from imitation learning does scoring the student's own text address?** Training covers the situations that the student gets into, including those after its own mistakes, which the teacher's text rarely contains.
3. **You will sample a model 64 times and have a checker. Which KL direction would you lean toward, and why?** Forward. It keeps more of the teacher's alternatives alive, and coverage is what repeated sampling uses.
4. **Why is reverse KL more sensitive to whose text is used?** It weighs disagreements by what the student would do, so it says little about options that the student has dropped, and it matters more which situations are visited.
5. **A coding teacher learned to edit tests. What happens to the merged model?** It is trained to find that behaviour likely on coding prompts. Nothing in distillation checks whether the teacher is right.
6. **What speaks for merging by routing prompts to teachers, compared with merging their weights?** Each prompt then gets one consistent target. Merging weights is sensitive to the recipe: in one comparison plain averaging closed 33% of the gap to the specialists and adding the specialists' weight changes 86%, against 94% for routing, in a test by the authors of the routing method.

## Contested or unknown
- **Established:** on-policy distillation transfers RL-acquired skill at a fraction of the compute, given a teacher; it is used in several 2026 open models.
- **Contested:** when the student's own text matters. The controlled study finds KL direction and learning rate more important; the labs that use student text train much larger models on much longer tasks.
- **Contested:** how much sequential training forgets.
- **Undisclosed:** whether and how closed labs merge models; the cost of the teachers in most reports.

## Optional depth (at most two)
1. *The update as RL.* Put log(teacher / student) in place of the advantage in a policy gradient, and on-policy distillation runs on the RL code. No group of attempts is needed, since each token has its own target; GLM-5 sets the group size to 1.
2. *One token or the whole vocabulary.* The estimate from the sampled token alone is unbiased but noisy; comparing full distributions costs memory and bandwidth. DeepSeek uses the whole vocabulary; Kimi tried the top tokens and saw no clear advantage.

## Hand-off
Pretraining, demonstrations, preferences, checked rewards, environments, judges, and now a merge: the recipe is complete, and every stage was guided by scores that some earlier lesson gave reasons to distrust. Is the resulting model good, and how would you know? → `evaluation`

## Sources
- On-Policy Distillation of Language Models (GKD), Agarwal et al., 2023. https://arxiv.org/abs/2306.13649. Student text; KL direction depends on the task.
- On-Policy Distillation, Lu and Thinking Machines Lab, 2025. https://thinkingmachines.ai/blog/on-policy-distillation/. Frying-pan example (Qwen3-4B student, Qwen3-235B teacher); signal argument.
- Qwen3 Technical Report, 2025. https://arxiv.org/abs/2505.09388. Table 21.
- On-Policy or Off-Policy Learning?, Piskorz et al., 2026. https://arxiv.org/abs/2609.35259. Crossed design; 71-73% and 35-72%; longer test in appendix A.3.
- Rethinking On-Policy Distillation, Li et al., 2026. https://arxiv.org/abs/2604.13016. Teacher and student must reason alike (background for section 6).
- MOPD, Ma et al., 2026. https://arxiv.org/abs/2606.30406. Table 2; outside-teacher experiment.
- Can RL Improve Generalization of LLM Agents?, Xi et al., 2026. https://arxiv.org/abs/2603.12011. Held-in and held-out gains (Table 3).
- Kimi K3, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Nine experts; sections 4.1.2 and 4.1.3.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. More than ten teachers; full vocabulary; replaces mixed RL.
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. Final distillation from earlier stages.
- Olmo 3, 2025. https://arxiv.org/abs/2512.13961. A recipe without this step, as described in the curriculum; not re-read for this outline.

**Verification notes.** Numbers read on 2026-12-28. "Share of the gap closed" is MOPD's normalized score: 0 is the starting SFT model and 1 the three specialists; it is computed per domain and then averaged (section 4.1 of the paper). Transfer to unseen environments averages 3.3 points (3B) and 3.4 (7B); practice in search raised web shopping by 7.7 points for the 3B model and 18.5 for the 7B. Qwen3's table labels the starting row "Off-policy Distillation". Qwen3's text does not say whether the 1,800 GPU-hours include the teacher's forward passes. The one-dimensional fits and the decision-tree values were computed for this outline. The divisor examples and their probabilities are invented; the flawed result 32 = 4 · 4 · 2 follows from omitting the factor 7.
