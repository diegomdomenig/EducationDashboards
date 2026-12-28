# RL with verifiable rewards

- **id:** `rlvr` (6.3)
- **Central question:** What changes when the reward is a program that checks the answer?
- **Argument in one line:** imitation needs someone else's solutions; keeping one's own correct ones needs only a checker; adding a baseline lets wrong attempts teach too; and since the signal is a comparison among attempts at one problem, it exists only at the edge of the model's ability.
- **Hard ideas (two):** the group baseline; the vanishing signal at 0% and 100% success. The loop itself is already known from `rlhf`.

## After this lesson the reader can explain
1. What is removed from the RLHF loop when the reward becomes a program, and what stays.
2. How SFT on a teacher's traces, SFT on one's own correct samples, and RL differ in where the data comes from and what a wrong attempt contributes.
3. How the group average replaces a value model, worked out on eight attempts.
4. Why a problem the model always or never solves gives no update, and why choosing problems is therefore part of the algorithm.
5. What R1-Zero showed, what the final R1 added, and why "the model learned to check itself" is disputed.

## Opening
**Pick-up from `inference-time-compute`.** The model answers 960 in about 30% of attempts (illustrative). Eight attempts and a verifier would find it, on every question, for ever. Run the verifier during training instead, and move the probability.

**The turn from Section 5, stated explicitly.** "Explain why 360 has 24 divisors" had many correct replies, so only a preference could rank them. "What is the smallest positive integer with exactly 28 divisors?" has one correct reply. `answer == 960` replaces the reward model. It has no opinion about length or tone, and optimizing against it cannot exploit a taste for either. It also says nothing about whether the working was sound.

## Sequence (about 2,100 words)

### 1. A program in the place of the reward model (350 words)
- **Point:** RLVR is the loop of `rlhf` with a different source of reward.
- **Steps:** (a) Compare the parts. Policy: stays. Reward model: becomes a function. Reference model and KL penalty: optional (Tulu 3 kept the penalty; later recipes often drop it, and `rl-in-practice` shows what then has to be watched). Value model: about to go. (b) What a checker does: extract the final answer and compare it, as math software would; run tests for code; test a format rule such as "at least 300 words". (c) The name comes from Tulu 3 (2024): reward 10 if verified correct, 0 otherwise, on about 30,000 prompts from GSM8K, MATH and instruction-following constraints, trained with PPO. (d) DeepSeek's stated reason for avoiding learned reward models here: they saw them exploited during large-scale RL. (e) One sentence only: checkers make errors too; `rl-environments` measures them.
- **Sources:** Tulu 3, section 6, https://arxiv.org/abs/2411.15124 ; DeepSeek-R1, section 2.2, https://arxiv.org/abs/2501.12948
- **Figure:** 1.

### 2. Two steps short of RL (450 words)
- **Point:** RL is the last of three steps, each of which fixes a limit of the one before.
- **Steps:** (a) *Copy a teacher.* SFT on a stronger model's traces (`supervised-fine-tuning`) works, needs a teacher, and has the mismatch of `limits-of-imitation`: the steps suit the teacher's abilities. (b) *Copy yourself, filtered.* STaR (2022): let the model attempt every problem, keep the attempts whose answer is right, fine-tune on them, repeat. The data is now on the model's own level, and the checker supplies the label. For problems it fails, STaR shows it the answer and asks for a rationale. A 6B-parameter GPT-J reached 72.5% on CommonsenseQA, against 60.0% when fine-tuned to answer directly and 73.0% for a fine-tuned GPT-3 about 30 times larger. (c) Read STaR as policy gradient with reward 0 or 1 and no baseline: right attempts are pushed up, wrong ones are ignored. (d) Its limits: nothing pushes wrong attempts down, and easy problems supply most of the data, because they produce the most right attempts. (e) *RL.* Compare attempts with each other, so that wrong ones carry information, and refresh the samples continuously.
- **Caveat:** in multiple choice, a right answer can follow from bad reasoning. The authors note that chance alone gives about 20% on CommonsenseQA.
- **Source:** Zelikman et al. 2022, https://arxiv.org/abs/2203.14465
- **Figure:** 2.

### 3. The group is the baseline (450 words)
- **Point:** sampling several attempts at the same problem gives the baseline for free.
- **Steps:** (a) Recall from `policy-gradients`: subtract an expectation from the reward to cut variance. In `rlhf` a value model about as large as the policy estimated it. (b) GRPO (2024) samples a group for each prompt and uses the group's mean. (c) Worked example: eight attempts, three right. Rewards 1 and 0, mean 0.375. The right ones get +0.625, the wrong ones -0.375. The eight sum to zero. (d) GRPO also divides by the group's standard deviation (0.484), giving +1.29 and -0.77. (e) All tokens of an attempt share its number, including the wasted ones. Averaged over many attempts and problems, tokens that tend to appear in right attempts rise. (f) Kept from PPO: the clipped ratio. R1-Zero used 16 attempts per question. (g) GRPO is one estimator, not the definition of RLVR; Tulu 3 used PPO.
- **Equation (it is the idea):** advantage of attempt i = r_i - mean(r_1 … r_G). Read it out: better or worse than my other attempts at this same problem.
- **Source:** DeepSeekMath, https://arxiv.org/abs/2402.03300 (MATH 46.8 → 51.7 with a 7B model).
- **Figure:** 3 (signature).

### 4. No disagreement, no lesson (350 words)
- **Point:** a group that is all right or all wrong has zero advantage everywhere, so the choice of problems decides whether there is anything to learn.
- **Steps:** (a) Put 8/8 or 0/8 into the last figure: every number is zero. (b) **`<Check>` 1 goes here, before the numbers.** A group of eight contains both outcomes with probability 1 - p^8 - (1-p)^8: 99% at p = 0.5, 94% at 0.3, 34% at 0.05, 8% at 0.01. (c) At p = 1%, 92% of the compute for that problem buys nothing. The same holds at 99%. (d) So labs filter by the model's own success rate, and it has to be repeated, because the edge moves as the model improves. (e) Real rule: GLM-5 keeps math and science problems that its predecessor GLM-4.7 solves rarely or never and that stronger teacher models can solve. The second condition is evidence that the problem is solvable and its answer key sound. (f) It restates a limit from `policy-gradients`: learning reaches only what is sampled.
- **Source:** GLM-5, section 3.2, https://arxiv.org/abs/2602.15763
- **Figure:** 4.

### 5. What happened when DeepSeek tried it on a base model (480 words)
- **Point:** a reward for right answers and format, with nothing for length or method, was enough to produce long reasoning, and it is disputed how much of that behaviour is new.
- **Steps:** (a) Setup: DeepSeek-V3-Base, no SFT, a template that asks for thinking and then an answer, a reward for a right answer and a reward for the format, with equal weight. (b) Result: AIME 2024 (30 competition problems with integer answers) average pass@1 rose from 15.6% to 77.9%, and responses grew from hundreds to thousands of tokens with no reward for length. (c) Why length can grow by itself: if longer chains are right more often on hard problems (`chain-of-thought`), the reward favours them. (d) The report highlights a jump in the word "wait" during reflection. (e) The dispute. Liu et al. sampled the same base model, before any RL, and found self-reflection already there. In R1-Zero it was more frequent, but not positively correlated with accuracy on MATH, so a response that says "wait" is not more likely to be right. They also show that part of the length growth can come from a detail of the GRPO loss (taken up in `rl-in-practice`). Two claims have to be kept apart: that RL made the behaviour common, and that the behaviour is what raised accuracy. (f) A careful statement: RL made long, self-checking responses common; the evidence does not show that it invented them. What the base model had already met in its training text, and the broader question, wait for `teach-or-elicit`. (g) R1-Zero mixed languages and was hard to read. The released R1 therefore starts from a small SFT set, alternates RL and SFT, and ends with preference-based RL, so RLVR became one stage in a pipeline.
- **Sources:** DeepSeek-R1 (Figure 1, Table 2, section 3) ; Understanding R1-Zero-Like Training, sections 2.3 and 3, https://arxiv.org/abs/2503.20783
- **Figure:** 5.

Close with the hand-off.

## Figures (5)

**1. "What replaces the reward model" (annotated code beside a scale drawing).** Left: a six-line `check(answer)` function that extracts the last number and compares it with 960, with three replies the reader can run through it. Right: the parts each loop needs, drawn as areas in proportion to their parameters: policy, reference, reward model and value model for RLHF; policy and an optional reference for RLVR. The checker is a dot. Sizes relative to the policy, schematic. *Notice:* the loop is the same, and the opinion has gone. Do not repeat the batch data flow of `rlhf` figure 1.

**2. "Three ways to use an attempt" (matrix).** Rows: copy a teacher, copy your own right answers, RL. Columns: who wrote the text; what a right attempt does; what a wrong attempt does; what is needed. Six attempts at the 28-divisor question are drawn as short bars in each row, with arrows up, none, or down. Hover shows the weight in "weight × log-probability of the attempt", the common form from `policy-gradients`. Schematic. *Notice:* only the last row has arrows pointing down.

**3. Signature: "One GRPO step on eight attempts" (stepped, computed, editable).**
- *Shows, top:* the policy, a bar over six distinct answers with their current probabilities: 960, 1,728 (28 divisors, not the smallest), 1,344 = 2^6·3·7 (28), 24,576 = 2^13·3 (28), 720 (30), 840 (32). *Below:* a group of eight cards drawn from that bar, each a compressed attempt with two or three lines of working and its final answer. The same answer can appear on several cards, with different wording.
- *Four steps on a Stepper:* **Sample** (eight cards are drawn). **Check** (each answer runs through `answer == 960`; a mark and 1 or 0). **Centre** (a horizontal line at the group mean; bars from the line, up for right and down for wrong, with values). **Update** (the policy bar changes; before and after appear together, with P(960) as a large number).
- *Computed:* a softmax over the six answers; each step is one policy-gradient step estimated from the eight sampled cards. Rewards, mean, standard deviation, advantages and new probabilities are all calculated.
- *Defaults:* P(960) = 30%, 1,728 at 38%, the rest shared; the seed is chosen so that the first group has three right, as in the text.
- *Reader changes:* main control "draw a group and step", with "take 20 steps" plotting P(960). Under "more settings": step size; "divide by standard deviation"; "ignore wrong attempts", which turns the step into STaR; starting P(960), down to 1%.
- *Layout:* 4 × 2 grid on desktop, a two-column scroll on mobile; the bars share one axis so they can be compared.
- *Status:* `illustrative="Attempts are written by hand; the update is computed"`.
- *Notice:* the numbers sum to zero; now and then a group comes up 0/8 (about 6% of the time at the start) and nothing moves; a lone right attempt gets a large push (+0.875).

**4. "Where the signal lives" (interactive chart).** x: success rate p from 0 to 1. Curve: probability that a group of G contains both outcomes, with G adjustable (2-64). Below, a strip of 60 problems as dots placed by the model's current success rate; the reader drags a window to choose which to train on and sees the share of attempts that yield a gradient. A "train" button moves dots to the right, so the window has to move. Curve computed; dots illustrative. *Notice:* larger groups widen the useful range, at proportional cost.

**5. "A whole reasoning trace" (real model output as a minimap).** One complete DeepSeek-R1 response to "If a positive integer has 21 positive divisors, what is the smallest positive integer with this property?" (answer 576 = 2^6 · 3^2), a close relative of the lesson's question. The full text runs down a narrow strip as thin lines; a movable window opens the passage beside it for reading. Lines are tinted by move: work out, check, try an alternative, restate. The tinting is ours and the figure says so. A marker shows where 576 first appears, 27% of the way through the thinking (character 2,119 of 7,958); the text says "wait" ten times. *Data:* OpenR1-Math-220k (Apache 2.0), train split, row 73054, first generation; store the text in `data/`. *Label:* this is the released R1, not R1-Zero, and one trace, not a typical one. *Notice:* the right answer arrives early. Most of the remaining text repeats checks that change nothing, which is what the dispute in the text is about.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `rlvr` | RL with verifiable rewards (RLVR) | Reinforcement learning in which the reward comes from a program that checks the response, such as an answer comparison or a set of tests. |
| `star` | training on one's own correct samples (STaR) | Letting a model attempt problems, keeping the attempts whose answers check out, fine-tuning on them, and repeating. |
| `group-baseline` | group baseline | The average reward of several attempts at the same problem, used as the reference that each attempt is compared with. |
| `grpo` | GRPO | A policy-gradient method that samples a group of attempts per problem and uses the group baseline in place of a value model. |
| `reasoning-model` | reasoning model | A model trained to write a long chain of thought before answering, usually with RLVR as one stage. |
| `difficulty-filtering` | difficulty filtering | Choosing training problems by how often the current model solves them, so that attempts disagree. |

## Terms and ideas assumed
- `supervised-fine-tuning`: reasoning traces, SFT. `limits-of-imitation`: demonstrations that do not fit the student.
- `policy-gradients`: log-likelihood weighted by reward, baseline, advantage, on-policy.
- `rlhf`: value model, reference model, KL penalty, clipped ratio. `overoptimization`: exploiting a learned judge.
- `chain-of-thought`; `inference-time-compute`: verifier, pass@k, correlated errors.

## Misconceptions to correct
1. **"RLVR rewards good reasoning."** It rewards a right final answer. A sound chain with a slip at the end gets 0, and a bad chain with a lucky answer gets 1.
2. **"GRPO is what made RLVR possible."** It is a cheaper estimator. PPO runs the same training.
3. **"R1 was trained by pure RL."** R1-Zero was. The released R1 also used SFT data and a preference stage.

## Check prompts
1. *A problem is solved in 1% of attempts and you sample groups of eight. What fraction of groups gives any gradient?* About 8%; in the other 92%, all eight are wrong and every advantage is zero.
2. *Eight attempts, one right. Which gets the larger push per attempt, the right one or a wrong one?* The right one, +0.875 against -0.125 each.

## Self-test questions
1. **In what sense is training on one's own correct samples already a policy gradient, and what does it lack?** It weights log-likelihood by a 0-or-1 reward. With no baseline, wrong attempts contribute nothing and are never pushed down directly.
2. **Why is the group mean a better baseline than the average reward over the whole batch?** Problems differ in difficulty. A right answer to a hard problem should count for more than one to an easy problem, and only a per-problem reference shows that.
3. **Why did the reward in R1-Zero favour longer responses, although it never mentioned length?** If longer chains are right more often on hard problems, they receive positive advantages more often. A detail of the loss may also have contributed.
4. **GLM-5 requires that stronger models can solve a problem its predecessor fails. What does the second condition protect against?** Against unsolvable problems and wrong answer keys, on which success would never come or would reward a wrong answer.
5. **Base-model samples already contain "wait, let me check". What does this do to the claim that RL created self-checking?** It weakens it: RL raised the frequency of an existing behaviour. It does not settle whether the use made of it improved.
6. **Why can the divisor explanation of Section 5 not be trained this way?** Every candidate is correct, so the checker returns 1 for all and the group carries no signal. Ranking them needs a preference.

## Contested or unknown
- **Established:** correctness-only RL greatly raises accuracy on math and code; a value model is not needed for this.
- **Contested:** whether long self-checking chains are new behaviour or amplified behaviour; how much the growth in length helps.
- **Undisclosed:** the RL data and difficulty filters of most frontier models. OpenAI's o1 preceded R1 and published no method.

## Optional depth (at most two)
1. *Dividing by the standard deviation.* It gives problems near 0% or 100% extra weight, which Liu et al. call a difficulty bias. Dr. GRPO removes it.
2. *STaR's rationalization.* Giving the answer as a hint raises usable training data from 69.7% to 86.7% of problems, and why a rationale written toward a known answer may not describe a real derivation (link to `reasoning-faithfulness`).

## Hand-off
Sample, check, centre, update: the recipe fits on a page. Runs built from it often stop improving early, drift into one style of answer, or grow ever longer without getting better. → `rl-in-practice`

## Sources
- STaR, Zelikman et al., 2022. https://arxiv.org/abs/2203.14465. 72.5 / 60.0 / 73.0 on CommonsenseQA.
- DeepSeekMath, Shao et al., 2024. https://arxiv.org/abs/2402.03300. GRPO; MATH 46.8 → 51.7.
- Tulu 3, Lambert et al., 2024. https://arxiv.org/abs/2411.15124. The name, the reward of 10 or 0, about 30K prompts, PPO.
- DeepSeek-R1, DeepSeek-AI, 2025. https://arxiv.org/abs/2501.12948. R1-Zero and R1; 16 attempts per question; equal weight for the accuracy and format rewards.
- Understanding R1-Zero-Like Training, Liu et al., 2025. https://arxiv.org/abs/2503.20783. Self-reflection in the base model; biases in GRPO.
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. Difficulty filtering.
- OpenR1-Math-220k, Hugging Face, 2025. https://huggingface.co/datasets/open-r1/OpenR1-Math-220k. The trace in figure 5.

**Verification notes.** Numbers read in the papers on 2026-12-28. R1-Zero's length curve is described in the text as "hundreds to thousands of tokens"; intermediate values exist only in a plot. "GPT-J 6B" is the standard size of that model and was not re-read in the STaR paper. The statement about o1 reflects common knowledge and should be phrased with care.
