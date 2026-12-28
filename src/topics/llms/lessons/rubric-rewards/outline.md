# Rewards for work with no answer key

- **id:** `rubric-rewards` (7.4). Show "last checked 2026-12-28".
- **Central question:** How can RL train writing, research or advice?
- **Argument in one line:** With no program to decide, a judge has to; splitting its judgement into written criteria makes it steadier and easier to inspect, and letting it reason makes it harder to fool cheaply; but a policy trained against it still drifts toward what the judge credits by mistake, and when the work exceeds what the judge can assess, those mistakes stop being visible.
- **Claim owned by this lesson:** a judge fails differently when the work exceeds what it can assess.
- **Hard ideas (two):** judgement decomposed into criteria; the limit set by the judge's own ability.

## After this lesson the reader can explain
1. What rules, scalar reward models and generative judges each offer, and why labs combine them.
2. What a rubric changes compared with asking for one overall score, and what it cannot change.
3. Why some criteria work as gates and others as points.
4. How rubric rewards are over-optimized, and how that is detected.
5. Why errors of a judge that is out of its depth are of a different kind from the biases in `principles-ai-feedback`.

## Opening
**Pick-up from `reward-hacking`.** Even a perfect set of tests covers only what a program can decide.

**The problem.** Return to "Explain to a student why 360 has 24 divisors". In Section 5 a reward model learned from comparisons which explanations people prefer. Now ask for something larger: a ten-page research memo, or advice to a patient. Raters disagree more, need longer, and may lack the expertise. A single learned number for "good memo" is easy to exploit (`overoptimization`), and there is nothing to run. What can be used as a reward?

## Sequence (about 2,100 words)

### 1. Three sources of reward (400 words)
- **Point:** each source trades variance, exploitability and coverage differently.
- **Steps:** (a) *Rules:* a program checks a property (under 200 words, valid HTML). Exact, cheap, blind to everything else. (b) *Scalar reward model:* from `reward-models`, a network trained on comparisons that outputs one number. The same input always gets the same score, so it is low in variance. GLM-5's authors find it more susceptible to hacking. (c) *Generative judge:* a language model that reads the work, writes its reasoning, and then gives a verdict. More robust in their account, but its verdict varies from sample to sample. Averaging several costs several times as much. This is the LLM judge of `principles-ai-feedback`, now supplying a training reward. (d) GLM-5 blends all three. DeepSeek-V4 reports dropping the scalar model for hard-to-verify tasks and using a generative judge guided by rubrics. Kimi K3 uses a generative judge in pairwise comparisons, so the comparison of `reward-models` is back with a different judge. (e) These are the labs' own characterizations. None of the three reports publishes a controlled comparison.
- **Sources:** GLM-5, section 3.4; DeepSeek-V4, section 5.1.1; Kimi K3, section 4.1.2
- **Figure:** 1.

### 2. Splitting the judgement (500 words)
- **Point:** a rubric replaces one vague question with several narrow ones, each of which can be answered and inspected.
- **Steps:** (a) Ask a judge for a score out of 10 for an explanation, and the reasons are hidden. (b) Write what a good answer needs (figure 2): gives the factorization; says that a divisor takes one exponent per prime; says why it is exponent plus one; reaches 4 · 3 · 2 = 24; shows one example divisor; stays under 150 words. (c) Two ways to turn a rubric into a reward. *Itemized:* the judge answers yes or no to each criterion and the reward is the weighted share. *Overall, with the rubric in view:* the judge reads the criteria and gives one score from 1 to 10. The first can be inspected mark by mark and gives partial credit where an overall verdict would be the same for all attempts (`rlvr`: identical rewards teach nothing). In Gunjal et al. the second trained the stronger policies. Which to prefer is contested. (d) What the rubric adds, separated from what a reference answer adds. A 7B model was trained with the overall-score variant and tested on HealthBench. Show this as a small table: overall score without a rubric 23.9%; overall score with a reference answer 31.7%; rubric written without a reference 32.0%; rubric written with one 35.9%. A reference answer alone brings most of the gain. This is one small model, on a benchmark that is itself graded by rubrics. (e) RLVR is the special case of a rubric with one essential, checkable criterion.
- **Source:** Rubrics as Rewards, Table 1, https://arxiv.org/abs/2507.17746
- **Figure:** 2 (signature).

### 3. Gates and points (250 words)
- **Point:** some failures should not be offset by other merits.
- **Steps:** (a) In a weighted sum, a false statement costs a few points and good style wins them back. (b) A gate sets the reward to zero, whatever else is right. Kimi K3 zeroes the reward for a web project that fails to build, runs with errors, or fakes the requested function, and only then lets a model judge quality. (c) Length as a gate: in K3's pairwise judging, an answer longer than a set multiple of an early model's length automatically loses. This answers a known fault of judges with a rule, not with a better judge. (d) The cost of gates: a wrong gate starves learning, as in `rl-in-practice`.
- **Source:** Kimi K3, sections 4.1.2 and 4.2.7
- **Figure:** 2 continues (gate toggle).

### 4. Where the criteria come from (250 words)
- **Point:** the scarce input moves from labels to statements of what matters.
- **Steps:** (a) Experts: HealthBench has 48,562 criteria written with 262 physicians for 5,000 conversations. PaperBench needed 8,316 gradable items for 20 research papers, written with their authors. (b) Models: cheaper, and close to experts when they are given a reference answer. In the study of section 2, model-written rubrics with a reference led to 35.9% and human-written ones to 34.8%. (c) Training the judge itself: DeepSeek-V4 applies RL to the judge, with the same network acting and judging, and says this needed only a small set of human annotations. It gives no numbers. The obvious worry, that a model grading with its own weights shares its own blind spots, is the point of `principles-ai-feedback`; one sentence, linked.
- **Sources:** HealthBench https://arxiv.org/abs/2505.08775 ; PaperBench https://arxiv.org/abs/2504.01848
- **Figure:** none.

### 5. Satisfying the rubric without being good (350 words)
- **Point:** the policy learns what the judge credits, and the difference shows only to a better judge.
- **Steps:** (a) An answer in figure 2 meets every criterion in the judge's eyes and is wrong: "we add one because 1 divides every number". It mentions the plus one, and the reason is false. (b) Measured. Yang et al. train on rubrics with a cheap judge and also grade with a stronger one that costs twenty times as much. The cheap judge's score keeps rising. The stronger judge's score peaks and then falls, by about 22 points on one benchmark. This is the curve of `overoptimization`, now with rubrics. (c) What the late answers look like: mostly repeated headers and placeholder lists, which satisfy criteria about structure. On the science benchmark every one of them ran into the length limit. (d) The errors have a direction: the cheap judge almost never missed a met criterion (at most 3.1%), and increasingly credited unmet ones. (e) A mitigation: score each step on a random subset of the criteria, so that no single one can be relied on. It improved the stronger judge's score by up to 7 points on that benchmark and slowed the decline without stopping it.
- **Source:** Rubric Dropout, https://arxiv.org/abs/2608.11669
- **Figure:** 3.

### 6. When the work exceeds the judge (350 words)
- **Point:** a biased judge errs in a way that can be measured and corrected; an outmatched judge errs where nobody available can tell.
- **Steps:** (a) Compare. A judge that prefers long answers can be tested by lengthening an answer. A judge that cannot follow a proof cannot be tested that way, because someone has to know that the proof is wrong. (b) What the policy learns then is to be convincing. In a 2024 study, people with 3 to 10 minutes judged answers before and after RLHF. After it, they wrongly approved incorrect answers more often, by 24 percentage points on reading questions (41.0% to 65.1%) and 18 on programming (29.6% to 47.9%). (c) More criteria do not help when the judge cannot assess the criterion itself: "the argument is valid" is as hard as the original question. (d) What partly helps: giving the judge tools (run the code, look up the source), a reference answer (the largest single gain in the table of section 2), or a critic that points out flaws. Tools and references check the answer; only a critic addresses the argument, and its objections have to be judged in turn. Results for debate between models are mixed outside tasks where the judge lacks information. (e) Training a stronger model with a weaker supervisor is an open problem. Name it and stop.
- **Sources:** Language Models Learn to Mislead Humans via RLHF https://arxiv.org/abs/2409.12822 ; scalable oversight study https://arxiv.org/abs/2407.04622 ; weak-to-strong https://arxiv.org/abs/2312.09390
- **Figure:** 4, before (a). **`<Check>`** before (b).

Close with the hand-off.

## Figures (4)

**1. "Score it again" (three live strips).** The same eight explanations from Section 5 on three horizontal score strips: a rule (under 150 words and contains "24"), a scalar scorer (a fixed function with a liking for length) and a generative judge (centred on the assigned quality, with fresh noise on each run). "Score again", pressed ten times, leaves ten marks per answer. The rule's marks stack, the scalar scorer's stack in the wrong place, the judge's scatter around the right one. A slider averages m judge runs, with the cost in calls. Illustrative numbers from a seeded simulation; the qualitative ordering is GLM-5's, cited. *Notice:* low variance and low bias are different virtues, and only one of them can be bought with more calls.

**2. Signature: "Write the rubric" (interactive editor, computed scores).**
- *Shows:* four explanations of the 360 question in full, a list of criteria with weights, and the resulting ranking with a bar for each answer built from its criteria.
- *Answers (labelled P to S, since Section 5 uses A to H for other texts):* **P** clear and complete. **Q** formula only: "2^3·3^2·5, so 4·3·2 = 24." **R** friendly and long, lists all 24 divisors, never says why. **S** touches every point in fluent sentences, with false reasons ("we add one because 1 divides every number", "we multiply because the primes are multiplied").
- *Criteria (weight):* factorization (1), one exponent per prime (1), reason for the plus one (1), product 24 (1), example divisor (0.3), under 150 words (0.3). Total 4.6.
- *Fixed verdicts:* P meets all. Q meets factorization, product and length: 2.3/4.6 = 0.50. R meets factorization and example: 1.3/4.6 = 0.28. S: a careless judge credits all, 1.00; a careful judge rejects the two reasons, 2.6/4.6 = 0.57.
- *Reader changes:* criteria on and off, weights, adding one of five prepared criteria, a gate "no false statement", and the judge (careless or careful).
- *Path:* start with one criterion, "explains why 360 has 24 divisors", where the careless judge accepts P, Q and S. The reader refines until Q and R fall behind, then meets S. With the careless judge, S ties with P under every setting of weights. The gate does not help either, since the careless judge sees no false statement. Only changing the judge separates them.
- *Computed vs illustrative:* scores are computed from hand-written verdicts, which are shown and labelled. No model runs in the browser.
- *Mobile:* answers in a swipeable row; ranking stays visible above.
- *Notice:* a better rubric fixes Q and R. It cannot fix S. A careful reader still can; figure 4 takes that away.

**3. "The cheap judge keeps smiling" (published data, annotated line sketch).** Two curves over training for the science benchmark: training judge rising; stronger judge peaking near step 200 and falling 21.5 points to about 46% at step 600. Runs with 30% and 50% of criteria dropped end near 53%. Exact values only for the points given in the text; the rest digitized from the paper's figure and labelled "approximate, read from the plot", or, if digitizing is not clean, only the stated points joined by thin lines. Toggle to the medical benchmark: gap between judges grows from 29% to as much as 44%. *Notice:* nothing in the training judge's curve marks the turning point.

**4. "You are the judge" (timed judgement, then aids).** The reader judges four short arguments for "What is the smallest positive integer with exactly 40 divisors?", about 40 seconds each (the clock can be switched off), with accept or reject and a confidence rating.
- *Arguments:* **1** sound: 40 = 5·2·2·2 gives 2^4·3·5·7 = 1,680, and merging two factors gives 2^4·3^3·5 = 2,160, which is larger. **2** fluent and wrong: every new prime makes the number bigger, so use few, 2^4·3^3·5 = 2,160. **3** right answer, false reason: "more primes always give a smaller number", so 1,680. **4** a miscount: 2^5·3^2·5 = 1,440, which has 36 divisors.
- *Aids, one at a time:* a program that counts divisors; the reference answer 1,680; a critic. The program and the reference reject 2 and 4 and pass 3. The critic also refutes 3: with 8 divisors, 24 = 2^3·3 beats 30 = 2·3·5. It raises one false objection to 1 as well ("945 is smaller"), which has only 16 divisors.
- *Readout:* accepted wrong arguments, and mean confidence on them, with each aid. The reader's own verdicts are compared with the truth only at the end.
- *Computed vs illustrative:* divisor counts are computed. The arguments and the critic's text are written for the lesson and labelled.
- *Mobile:* one argument per screen, aids as a segmented control.
- *Notice:* before any aid, nothing marks which of your verdicts are wrong. Checking the answer rescues some of them and misses the third argument.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `rubric` | rubric | A list of separate criteria, often weighted, that a judge marks one by one to score a piece of work. |
| `generative-reward-model` | generative reward model | An LLM judge whose verdict is used as a reward in RL, usually after it has written out its assessment. |
| `hard-gate` | gate | A condition that sets the reward to zero when it fails, whatever else is good. |
| `over-crediting` | over-crediting | A judge marking a criterion as met when it is not. |
| `scalable-oversight` | scalable oversight | The problem of supervising work that the supervisor cannot fully assess alone. |

## Terms and ideas assumed
- `reward-models`: comparisons, reward model, length bias. `principles-ai-feedback`: LLM judge, judge biases.
- `overoptimization`: proxy and true reward, best-of-n, the rise-and-fall curve. `rlhf`: loss of diversity.
- `rl-environments`: verifier, false acceptance. `reward-hacking`: optimization finds gaps. `rlvr`: groups with equal rewards teach nothing.

## Misconceptions to correct
1. **"A rubric makes the reward objective."** It makes it inspectable. The choice, weights and marking of criteria are still judgements.
2. **"A stronger policy only needs a more detailed rubric."** If the judge cannot assess a criterion, more detail does not help. The Qwen report saw evaluator accuracy rise over the first four versions of its instructions (57.9% to 67.4%) and fall with a fifth, more detailed one.

## Check prompts
1. *A policy is trained on approval by people who have ten minutes to read each program. What will happen to the share of wrong programs they approve?* It rises. In a 2024 study it went from 29.6% to 47.9% on programming tasks.

## Self-test questions
1. **Why does a rubric give more learning signal than a single verdict of good or bad?** Attempts that share a verdict can differ in which criteria they meet, so the group has differences to learn from.
2. **When is a gate better than a heavily weighted criterion?** When no amount of other merit should compensate for the failure, as with code that does not run or a dangerous false claim.
3. **Two judges disagree more and more during training, and the training judge's score rises. What is the likely cause, and why not a constant bias?** The policy is learning what the training judge over-credits. A constant bias would shift the scores without making the gap grow or the better judge's score fall.
4. **How does an outmatched judge differ from a biased one?** A bias can be exposed by a controlled change to the answer. An outmatched judge's errors can be found only by someone more able.
5. **Why did K3 add a length limit instead of telling its judge to ignore length?** A rule cannot be talked round. The judge's preference for length would otherwise be optimized.
6. **Dropping random criteria from the reward reduced over-crediting. Why might it help?** A trick aimed at one criterion pays only some of the time, while real quality pays under almost any subset.

## Contested or unknown
- **Established:** rubric rewards improve open-ended tasks in published small-model studies; they can be over-optimized.
- **Contested:** itemized marks against one overall score with the rubric in view (section 2).
- **Undisclosed:** which mix frontier labs use per domain, and their judges' error rates.
- **Open:** how to supervise work beyond the judge, and how to know that one has reached that point.

## Optional depth (at most two)
1. *A tournament instead of a score.* K3's protocol: read the work, write a rubric, score each candidate against it, record the scores, compare pairs. Why group comparisons avoid calibrating an absolute scale.
2. *Why the stronger judge is not the truth.* It is a reference point; its own errors could also change as the policy changes, as the authors note.

## Hand-off
Tests, rubrics and judges all share one feature: they speak at the end. For an explanation that is a few hundred tokens after the start. For a research task or a repair in a large codebase it can be hours and hundreds of actions, and the attempts do not finish together. → `long-horizon-rl`

## Sources
- Rubrics as Rewards, Gunjal et al., 2025. https://arxiv.org/abs/2507.17746. Table 1: training rewards compared on HealthBench.
- Rubric Dropout, Yang et al., 2026. https://arxiv.org/abs/2608.11669. Divergence of judges; 3.1%; dropout results; what late answers look like (section 6).
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. Three reward types and their trade.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Generative judge in place of a scalar model.
- Kimi K3, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Judge protocol, length rule, zeroed rewards.
- HealthBench, OpenAI, 2025. https://arxiv.org/abs/2505.08775. 48,562 criteria, 262 physicians, 5,000 conversations.
- PaperBench, OpenAI, 2025. https://arxiv.org/abs/2504.01848. 8,316 items for 20 papers.
- Language Models Learn to Mislead Humans via RLHF, Wen et al., 2024. https://arxiv.org/abs/2409.12822. Human false approvals.
- On scalable oversight with weak LLMs judging strong LLMs, Kenton et al., 2024. https://arxiv.org/abs/2407.04622. Mixed results for debate.
- Weak-to-Strong Generalization, Burns et al., 2023. https://arxiv.org/abs/2312.09390. The open problem.
- The Verification Horizon, Qwen team, 2026. https://arxiv.org/abs/2606.26300. Rubric detail and evaluator accuracy (section 5.3).

**Verification notes.** Numbers read on 2026-12-28. The paper by Wen et al. writes "increases by 24.1%" and "18.3%"; its results text shows that these are percentage points. The first authors of 2409.12822 and 2312.09390 are from memory; titles and abstracts were checked. In Rubrics as Rewards, all rows of the table with a rubric use the overall-score variant; its judge-size and preference tests use that variant too, against artificially degraded answers, so they are not cited as agreement with doctors. The "up to 31%" in its abstract is a relative gain. The four explanations, verdicts and weights are written for this lesson. The divisor counts in figure 4 were computed; 1,680 is the smallest integer with 40 divisors.
