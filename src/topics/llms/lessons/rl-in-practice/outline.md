# Why reasoning RL stalls, collapses or rambles

- **id:** `rl-in-practice` (6.4). Show "last checked 2026-12-28".
- **Central question:** Why do RL runs stop improving, and how do labs control how long the model thinks?
- **Argument in one line:** RLVR learns only from differences among its own samples, so anything that removes differences ends learning; one quantity that keeps growing without supervision is length, and controlling it turned from a repair into a product feature; what remains is a saturating curve.
- **Hard ideas (two):** entropy collapse; trained effort. Checker errors and the saturating curve are one block each.

## After this lesson the reader can explain
1. Why a policy trained only on correctness loses diversity, even when several methods are correct, and why that ends learning.
2. Why a checker that rejects right answers wastes signal, and why it hurts most on hard problems.
3. Two separate causes of growing responses: longer chains can be better, and the loss can favour length by accident.
4. How a per-problem budget with a multiplier produces models with different efforts, why a tight budget invites giving up, and how two other methods differ.
5. Why RL progress is fitted with a sigmoid, and which choices move its ceiling.

## Opening
**Pick-up from `rlvr`.** The loop is short: sample, check, centre, update. In 2025 ByteDance trained Qwen2.5-32B with a plain version of it and reached 30% on AIME 2024. With the same base model, reward type and task, and a handful of changes, it reached 50%. (DAPO, Table 1, https://arxiv.org/abs/2503.14476)

**The problem.** Where did the missing 20 points go? Follow the 28-divisor question through a run that goes wrong. After a while all eight attempts are the same. Or all eight are right and half are marked wrong. Or all eight are right and take 6,000 tokens each.

## Sequence (about 2,050 words)

### 1. Four ways a run fails (120 words)
- **Point:** the reward curve alone does not tell you what went wrong; entropy, length and held-out accuracy do.
- **Steps:** (a) Name the instruments. *Policy entropy*: how uncertain the model is about its next token, averaged over its own samples. Length. Accuracy on problems not trained on. (b) Hand over to figure 1, which does the rest.
- **Figure:** 1 (signature). **`<Check>` 1** is the diagnosis itself.

### 2. The samples become the same (520 words)
- **Point:** RLVR spends its own diversity, and it learns only from diversity.
- **Steps:** (a) From `rlvr`: identical attempts give identical rewards and no update. (b) Why attempts become identical: a method that is both common and right is sampled more, so it is reinforced more. Worked example, exact policy gradient on three options: method A right and at 30%, method B right and at 10%, wrong answers at 60%. After 200 steps A has 90%, B has 7%. B was right every time and still lost share. (c) On this problem that is success: 97% of attempts are now right, and lower entropy is part of getting there. The harm shows on problems that only B can solve. If the choice of method carries over, their success rate has fallen from 10% to 7%, or to about 2% when the same example is trained on sampled groups of eight. A group of eight then contains a right attempt 17% of the time instead of 57%, so these problems have almost stopped teaching. Nor does anything bring B back: once every attempt at the first problem is right, the group agrees and the updates stop. (d) Link to `rlhf`: the same loss of variety, there a matter of style, here the end of exploration. (e) Measured: across 11 base models, on average 73% of the entropy drop and 76% of the performance gain came in the first 200 of 2,400 steps; the first 800 gave over 93% of the gain. (f) The authors fit accuracy as R = -a·exp(H) + b and read it as performance bought with entropy. It is an empirical fit for their setup, not a law; their own interventions escape the predicted ceiling. (g) Remedies, each with its cost. Allow larger increases for unlikely tokens, since PPO's clip barely lets them rise. Throw away groups without disagreement and sample more. Hold back updates on tokens that are already likely. Too much entropy is also a fault: it reads as gibberish. (h) The KL penalty of `rlhf`, promised in `rlvr`. Without it nothing holds the policy near its start, which is why entropy has to be watched. DAPO drops the penalty, because long reasoning has to move far from the starting model. ProRL, which starts from a model that already reasons, keeps it and reports a "stronger and more stable" defence against collapse than the DAPO-style measures. The dispute is open.
- **Sources:** Entropy mechanism, https://arxiv.org/abs/2505.22617 ; DAPO, sections 2.3 and 3.1 ; ProRL, section 2.3.1, https://arxiv.org/abs/2505.24864
- **Figure:** 2.

### 3. Right answers marked wrong (300 words)
- **Point:** a checker that rejects correct answers starves learning.
- **Steps:** (a) The answer key says `960`; the model writes `2^6·3·5`, or "960 (= 2^6 · 3 · 5)". A string comparison says no. (b) Effect in the group: a right attempt gets the wrong attempts' sign. If the only right attempt of eight is rejected, the group shows 0/8 and vanishes. Hard problems, with few right attempts, lose the most. (c) Size: in one widely used math dataset, of the responses that a rule-based checker marked wrong, 38.5% were right. That is not the rate at which right answers are rejected, which would need the number of accepted ones too. Adding a small model to re-read rejected answers sped up training and raised pass rates by up to 10% on the authors' own benchmark of hard-to-check answers. One dataset, one checker. (d) The cheap remedy: choose questions whose answers cannot be misread. DAPO rewrote its problems so that every answer is an integer, and so built a 17K-problem set. The cost: the training data is bent toward what is easy to check, and the same study found that training on such questions did poorly on harder-to-check ones.
- **Boundary:** lost signal only. No gaming, no wrong acceptances (`rl-environments`, `reward-hacking`).
- **Source:** TinyV, https://arxiv.org/abs/2505.14625
- **Figure:** 3.

### 4. Longer without being better (350 words)
- **Point:** length grows for a good reason and for an accidental one.
- **Steps:** (a) The good reason: written steps help, so longer responses earn reward. (b) The accidental one: plain GRPO averages the loss over each response's tokens. The push per response is then fixed, and a longer response spreads it thinner. For wrong responses this means that a long wrong answer is punished less per token than a short one. The policy drifts toward long wrong answers. (c) Evidence: Liu et al. remove the division, get the same accuracy pattern, and see less growth, especially in wrong responses. DAPO reports the same division letting repetitive long samples escape. (d) The costs: generating attempts dominates RL compute; every user later pays per token; very long chains get cut off and score zero.
- **Source:** https://arxiv.org/abs/2503.20783, section 3.1
- **Figure:** none of its own; the length traces of figure 1 are recalled in one sentence.

### 5. Teaching a model how long to think (450 words)
- **Point:** the token budget can be put into the reward, and varying it yields a family of efforts.
- **Steps:** (a) A flat rule, "minus λ per token", hits hard problems as much as easy ones. The needed length is a property of the problem. (b) Kimi K3: estimate a budget b0(x) for each problem x from an early model. If a response uses more than τ · b0(x) tokens, replace its reward by -1, right or wrong. (c) Work it through: b0 = 800 for the 28-divisor question. With τ = 4, a right answer in 2,500 tokens earns 1. With τ = 1, the same answer earns -1. The report does not state the reward for a short wrong answer; assume 0. (d) The side effect: a quick wrong guess (0) now beats a right answer that runs over (-1), so a tight budget teaches the model to give up on problems it could solve slowly. This explains three design choices. The budget is set per problem. τ starts large and is lowered in stages, which also yields the max, high and low effort versions, with people guiding the setting for each domain. And Kimi K2.5 applied its budget only to problems the model already solved reliably, alternating phases with and without it, for 25-30% fewer tokens with little loss. That these choices answer the side effect is our reading, not a claim of the reports. (e) Other routes to effort levels go in a small table: method, example, how the user selects it. *Budget per problem:* K3, separate experts merged later (`distillation`). *Length penalty by mode:* DeepSeek-V4, three modes with different penalties and context windows, selected by format and, for the highest, an instruction in the system prompt. *Examples with and without thinking:* Qwen3, SFT on pairs with a full and an empty thinking block. (f) Forward link in one sentence: shorter chains can also reveal less, `reasoning-faithfulness`.
- **Sources:** Kimi K3, section 4.1.2, https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf ; DeepSeek-V4, https://arxiv.org/abs/2606.19348 ; Qwen3, https://arxiv.org/abs/2505.09388 ; Kimi K2.5, https://arxiv.org/abs/2602.02276
- **Figure:** 4. **`<Check>` 2** goes before step (c), once the rule is stated and before it is worked through.

### 6. Every run has a ceiling (280 words)
- **Point:** RL gains saturate, so an early lead can mislead, and the useful question is which choices move the ceiling.
- **Steps:** (a) Pretraining loss follows a power law over many orders of magnitude (`scaling-laws`). A pass rate is bounded, and RL curves flatten. (b) Meta's study, over 400,000 GPU-hours, fits gain = (A - R0) / (1 + (C_mid/C)^B): ceiling A, midpoint C_mid, steepness B. (c) From the first part of a run it predicted the rest, including one extended to 100,000 GPU-hours on an 8B model. (d) What moved the ceiling: the type of loss, batch size, and computing the final layer in higher precision (0.52 to 0.61 in one comparison). What mostly changed speed: how the loss is aggregated, normalization, length penalty. (e) So a recipe that leads at small compute can end lower. The same warning as `loss-and-capability`. (f) Limits: one lab, mostly 8B models and math, validation problems from the training distribution. (g) One sentence on sparse models: in a mixture of experts the sampler and the trainer can route the same token to different experts, which can destabilize RL; the general mismatch is `long-horizon-rl`.
- **Source:** Khatri et al. 2025, https://arxiv.org/abs/2510.13786
- **Figure:** 5.

Close with the hand-off.

## Figures (5)

**1. Signature: "Four runs, four faults" (staged diagnosis).**
- *Stage 1, reward only:* four reward curves over training, all flattening. The reader commits to which run is healthy.
- *Stage 2, the samples:* one group of eight attempts at the 28-divisor question from the end of each run. Identical in A, right but rejected in B, endless and cut off in C, varied and mostly right in D. The reader assigns a diagnosis to each run.
- *Stage 3, the other traces:* entropy, mean length and held-out accuracy appear under each reward curve, with one crosshair across all of them and the two traces that prove the diagnosis marked. The reader picks a response ("allow bigger steps for unlikely tokens", "fix the checker", "stop dividing by length", "stop or change the data") and the repaired run plays over the old one.
- *Runs:* **A, collapse:** entropy near zero, held-out accuracy flat. **B, starved by the checker:** reward low; accuracy under a careful checker is above the reward. **C, rambling:** length keeps growing; held-out accuracy rises, then dips as responses are cut off. **D, healthy but near its ceiling:** entropy moderate, everything smooth.
- *Simulator:* three problem types and three methods. Each method solves some types and not others, and one type yields only to the rarest method. One set of method preferences is shared by all types. A length variable raises success up to a point and is cut off at a limit; the checker has a false-rejection rate; the loss can divide by length or not. "Held-out" means a mixture with more of the type that needs the rare method. If the simulator does not produce these four patterns without forcing, draw the traces by hand, label them illustrative, and drop the re-run repairs.
- *Status:* `illustrative="Simulated in your browser with a small toy policy"`; the samples are written by hand.
- *Mobile:* one run at a time with a tab strip; the traces stay aligned.
- *Notice:* the reward trace alone cannot separate A from D.

**2. "Right every time, and still shrinking" (live policy-gradient loop, area chart over time).** Stacked shares of method A (7 · 2 · 2, reasoned directly), method B (search upward from small numbers) and wrong, trained on problems that both methods solve. Below, on the same time axis, accuracy on those problems and accuracy on problems that only B solves, which equals B's share. Main control: "exact" or "sampled groups of eight". Under "more settings": starting shares, group size, a boost for rare tokens. Play and reset. *Check values:* exact softmax gradient, step size 0.1, 200 steps from 30 / 10 / 60 gives 90 / 7 / 3, entropy 0.90 → 0.40 nats. Sampled, step size 1, 200 steps: B ends near 2% (median of 300 runs; 80% of runs between 1.6% and 3.5%) and then stays there, because groups no longer disagree. Computed. *Notice:* one accuracy line rises while the other falls, and only the first is being trained on.

**3. "The key says 960" (annotated table).** Eight replies in different formats, six of them right: `960`, `2^6·3·5`, `\boxed{960}`, `n = 960.`, `nine hundred and sixty`, `$960$`, `1,728`, `720`. Three checkers as columns: exact match, number extraction, model-assisted. Verdicts are computed by real small functions for the first two and written by hand for the third, labelled. The footer recomputes the group's advantages for the chosen checker. *Notice:* exact match turns a 6-of-8 group into 1 of 8, and five right answers are pushed down.

**4. "One multiplier, a family of models" (attempts cut by a movable budget, with a frontier).** Left: 40 attempts as horizontal bars, length = tokens / b0, marked right or wrong. A vertical line at τ can be dragged; bars that cross it turn to -1. Some bars are short wrong guesses, which keep their 0. Right: accuracy against mean tokens after training at that τ; earlier settings remain as a trail, with low, high and max marked. Control: τ from 0.25 to 8; toggle "flat penalty per token" for comparison. Illustrative model: log-normal needed lengths; an attempt that would exceed the budget is compressed, cut off or replaced by a quick guess. The 0 for a wrong answer is assumed and labelled. *Notice:* as τ falls, quick wrong guesses multiply; accuracy drops slowly at first and steeply once τ goes below what the hard problems need; the flat penalty gives up the hard problems first.

**5. "Which run would you extend?" (fit and reveal, line chart).** Two recipes' early points. The reader picks one, then fits a power law and a sigmoid to it and extends the x-axis. Computed fits on illustrative data generated from the sigmoid equation (for instance R0 = 0.2 for both; A = 0.61, B = 0.8, C_mid = 4 against A = 0.52, B = 1.4, C_mid = 1; the second leads at C = 2 by 0.43 to 0.35 and is behind at C = 32 by 0.52 to 0.54). Citation of the equation to 2510.13786; the points are not the paper's. *Notice:* the power law keeps promising gains; the curves cross.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `policy-entropy` | policy entropy | How spread out the model's next-token probabilities are, averaged over its own samples. High means varied output, near zero means almost fixed output. |
| `entropy-collapse` | entropy collapse | The rapid fall of policy entropy during RL, after which attempts look alike and carry no signal. |
| `false-rejection` | false rejection | A checker marking a correct answer as wrong. Its rate is the chance that a right answer is rejected. |
| `length-penalty` | length penalty | A term in the reward that makes longer responses worth less. |
| `token-budget` | per-problem token budget | An estimate of the tokens a given problem needs, used as a limit in training. |
| `rl-ceiling` | performance ceiling | The level at which a given RL recipe flattens out however much compute it gets. |

## Terms and ideas assumed
- `rlvr`: group baseline, GRPO, difficulty filtering. `rlhf`: clipping, loss of diversity, KL penalty.
- `inference-time-compute`: reasoning effort, verifier. `overoptimization`: a signal pursued beyond its use.
- `inference-cost`: price of generated tokens. `scaling-laws`: power laws, extrapolation. `mixture-of-experts`: routing. `loss-and-capability`: rankings that flip with scale.

## Misconceptions to correct
1. **"If several methods are right, the reward keeps them all."** The commonest right method grows at the expense of the others.
2. **"An effort setting stops the model after so many tokens."** A hard cut-off is possible, but the settings discussed here come from training; the model has learned to plan for less.
3. **"A flat reward curve means the model has learned all it can."** It may mean no variety, a deaf checker or a recipe's ceiling, and each calls for a different response.

## Check prompts
1. *Reward has flattened in runs A and D. Which other trace tells you whether to intervene?* Entropy. Near zero in A means that attempts no longer differ; in D it is moderate, and the run is near its ceiling.
2. *With τ = 1 and a budget of 800 tokens, order these by reward, taking 0 for a wrong answer within budget: right in 2,500 tokens; wrong in 500; right in 700. What might the model learn from the order?* Right in 700 (1), wrong in 500 (0), right in 2,500 (-1). It may learn that a quick guess is safer than a long attempt.

## Self-test questions
1. **Method B is right every time and still loses probability during RL. How?** Updates scale with how often a method is sampled. The more common right method grows faster, and since probabilities sum to one, B's share falls.
2. **A checker rejects 40% of right answers. Why does this do more harm on hard problems than on easy ones?** On an easy problem several right attempts remain, so the group still points the right way. On a hard one the only right attempt may be rejected, leaving no signal.
3. **Averaging the loss over tokens makes long wrong answers attractive. Explain.** The negative push is divided by the length, so each token of a long wrong response is pushed down less than each token of a short one.
4. **Why does Kimi K3 set a budget per problem and not one budget for all?** Needed length varies with difficulty. A common limit would punish correct work on hard problems and leave waste on easy ones.
5. **A new RL recipe leads after 1,000 GPU-hours. What would you want to know before adopting it?** The fitted ceiling. A steeper curve can lead early and end lower.
6. **Why did DAPO rewrite its problems to have integer answers, and what does that cost?** Integers are hard to misread, so fewer right answers are rejected. It restricts training to problems that can be put in that form.

## Contested or unknown
- **Established:** entropy falls sharply in correctness-only RL without intervention; removing the length division reduces growth.
- **Contested:** whether to keep the KL penalty; whether low entropy causes the plateau or accompanies it; whether the sigmoid's ceiling belongs to the recipe, the data or the base model. A 2026 paper finds that how well such fits predict varies with the training mixture and the test domain (https://arxiv.org/abs/2610.04158).
- **Undisclosed:** effort training in closed models; V4's exact length penalties; K3's values of τ.

## Optional depth (at most two)
1. *When does an update raise entropy?* The covariance view: reinforcing a likely token lowers entropy, reinforcing an unlikely one raises it. One sentence of mathematics and its use in Clip-Cov and KL-Cov. Then the clip arithmetic: PPO's limit of 0.2 lets a token at 0.01 rise only to 0.012, while one at 0.9 is effectively unrestricted; DAPO raises the upper limit.
2. *DAPO's ladder.* 30 → 36 → 38 → 41 → 42 → 50 as each change is added, with the warning that contributions depend on the order of addition.

## Hand-off
Suppose the run goes well: entropy managed, checker sound, length under control. Accuracy has doubled. Did the model learn something, or was it steered to what it could already do? → `teach-or-elicit`

## Sources
- DAPO, Yu et al., 2025. https://arxiv.org/abs/2503.14476. Table 1; clip arithmetic; integer answers.
- The Entropy Mechanism of RL for Reasoning Language Models, Cui et al., 2025. https://arxiv.org/abs/2505.22617. 11 models; 73 / 76 / 93%; the fit.
- TinyV, Xu et al., 2025. https://arxiv.org/abs/2505.14625. Of 226K responses marked wrong, 87K (38.5%) were right; up to 10% on HardVerify-Math.
- ProRL, Liu et al., 2025. https://arxiv.org/abs/2505.24864. The case for keeping the KL penalty.
- Understanding R1-Zero-Like Training, Liu et al., 2025. https://arxiv.org/abs/2503.20783. Length bias.
- The Art of Scaling RL Compute, Khatri et al., 2025. https://arxiv.org/abs/2510.13786. Sigmoid; ceilings.
- Kimi K3, 2026. https://github.com/MoonshotAI/Kimi-K3/blob/main/k3_tech_report.pdf. Budget rule.
- Kimi K2.5, 2026. https://arxiv.org/abs/2602.02276. Alternating phases; 25-30% fewer tokens.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Effort modes.
- Qwen3, 2025. https://arxiv.org/abs/2505.09388. Thinking and non-thinking examples.

**Verification notes.** Numbers read in the sources on 2026-12-28. The three-option policy-gradient example was computed for this outline (exact gradient, step size 0.1; sampled version, groups of eight, step size 1, 300 seeds). The budget b0 = 800 and all token counts for the 28-divisor question are invented, and so is the reward of 0 for a short wrong answer. In the Meta study, the abstract lists curriculum among speed-only choices, while section 3.2 reports a higher ceiling from dropping easy prompts; do not use curriculum as an example of either.
