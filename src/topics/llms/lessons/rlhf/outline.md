# Outline: RLHF: the full loop (`rlhf`, 5.6)

**Central question:** How do the pieces form a training loop that improves the model while limiting how far it drifts?

Hard ideas (two only): (1) the KL penalty and the tilted distribution it implies; (2) the clipped update. Everything else assembles parts already known. Show "last checked 2026-12-28".

## After this lesson the reader can explain
1. What each of the four models in classical RLHF does, and which are trained.
2. Why adding a KL penalty changes the *target* from "the best answer" to "the starting distribution, tilted toward reward".
3. Why samples are reused, why that needs a probability ratio, and what clipping the ratio prevents.
4. What RLHF bought in InstructGPT, and what it costs (diversity, tuning, compute).
5. Why the penalty limits over-optimization and does not cure it, and which parts of the loop are still in use.

## Opening
The policy behind the fridge summary in 5.5 came from this loop with the safeguard turned down. In that paper's table, three runs against the same reward model with penalty coefficients 0.10, 0.07 and 0.05 ended at KL distances of 3.8, 9.4 and 19.0; the garbled samples come from a run at 250, whose coefficient the table does not list. (Stiennon et al., 2020, Table 9 and appendix H.2.) The loop works, and one number decides whether it produces better summaries or that. This lesson builds the loop and explains the number.

## Sequence (about 2,350 words)

### 1. The loop, one batch at a time (350)
- **Point:** RLHF is 5.3's update with 5.4's scorer supplying the reward.
- **Steps:** prompts in; the policy writes answers; the reward model scores them; the policy is updated; repeat with fresh samples.
- **Numbers (InstructGPT, 2022):** about 40 contractors; about 13k prompts for SFT, 33k for the reward model, 31k for RL.
- **Figure 1** introduced here; two of its models are still unexplained, and the text says so.

### 2. Charge the model for moving (550)
- **Point:** maximize reward − β·KL(π‖π₀). The solution is π₀(y)·exp(r(y)/β), normalized.
- **Reasoning:** reward alone is maximized by always giving the single top-scoring answer, which 5.5 showed may be the scorer's mistake. Freeze a copy of the starting model, the reference. Subtract β·log(π(y)/π₀(y)) from each reward: answers the reference finds implausible are charged more. The result is not a compromise point but a distribution: every answer keeps its starting probability times a factor that grows with its reward. β is a temperature on the reward. An answer with π₀ = 0 stays at 0.
- **Worked numbers (exact, proxy from 5.5):**

| β | ∞ | 8 | 4 | 3 | 2 | 1 | 0.5 |
|---|---|---|---|---|---|---|---|
| P(E), padded | .18 | .29 | .41 | .48 | .59 | .78 | .91 |
| mean true | 5.54 | 6.11 | 6.34 | 6.36 | 6.26 | 5.79 | 5.34 |
| KL (nats: natural logs, 1 nat = 1.44 bits) | 0 | .09 | .29 | .43 | .68 | 1.16 | 1.47 |
| entropy (nats) | 2.00 | 1.85 | 1.61 | 1.45 | 1.18 | .67 | .31 |

- **Read it:** there is a good β (about 3 here), and only the true reward reveals it.
- **Direction:** the average is over the *new* model's answers. It punishes writing what the reference would not write, and does not punish abandoning things the reference used to write. That is the reverse direction, which 7.6 returns to.
- **Figure 2 (signature).**

### 3. The penalty is not a cure (250)
- **Point:** it chooses where on the curve to stop.
- **Evidence:** in Gao et al.'s synthetic setting, a KL penalty raised the proxy score reached at a given KL but did not measurably improve the gold score at that KL; its effect on the gold score resembled early stopping. The authors warn that this may depend on hyperparameters. https://arxiv.org/abs/2210.10760
- **The same thing in the example:** at a KL of 0.42 nats the tilt gets proxy 12.8 and true reward 6.36; best-of-3 lands at the same distance with proxy 12.8 and true 6.47. For any given distance the tilt has the highest *proxy* possible. That promises nothing about the truth.
- **In practice:** InstructGPT found both 0 and 2 poor and the best coefficient around 0.01 to 0.02. Llama 2 used 0.01 for its small models and 0.005 for its large ones, plus early stopping on held-out prompts. (β values are not comparable across papers, since reward scales differ, nor with the toy table.)

### 4. Reuse samples, but not too far (500)
- **Point:** PPO takes several small steps on one batch and stops being rewarded for moving any answer far from where it was sampled.
- **Reasoning:** (a) writing the samples is the expensive part (4.1), so use a batch more than once. (b) After the first step the samples come from the old policy. Importance sampling corrects this: weight by ρ = π_new/π_old. (c) The correction is only reliable while ρ is near 1; a few large ratios can dominate the estimate. (d) So take the smaller of ρA and clip(ρ, 1−ε, 1+ε)·A, commonly with ε = 0.2 (PPO's example value, and Llama 2's).
- **Worked numbers:** advantage +1: at ρ = 1.1 the objective is 1.1 and still rising; at 1.2 it reaches 1.2 and goes flat. Advantage −1: flat below ρ = 0.8, but at ρ = 1.5 it is −1.5 and still pushes back. Mistakes are always correctable; gains are capped.
- **Two leashes, often confused:** clipping compares with *a few steps ago* and controls step size. The KL penalty compares with *the start* and controls the total distance.
- **Figure 3.** Check prompt 2 after it.

### 5. A learned baseline, and the bill (400)
- **Point:** the fourth model predicts the final score from an unfinished answer, which gives each token its own advantage.
- **Reasoning:** 5.3 gave every token of an answer the same weight. A value model changes that. After each token it predicts the score the finished answer will get. A token's credit is roughly the change in that prediction across it: if the prediction drops where the padded answer starts repeating itself, those tokens get negative credit while the good opening keeps its own. Say that this revises 5.3's statement. The reward still arrives once, at the end; the finer credit is only as good as the value model's guesses. It costs another network: in Stiennon et al. the policy, reward and value models were all the same size.
- **Return to Figure 1:** policy (trained), reference (frozen), reward (frozen), value (trained).
- **What it bought (InstructGPT):** labelers preferred the 1.3B RLHF model to the 175B GPT-3. At 175B, RLHF output was preferred to GPT-3's 85 ± 3% of the time, and 71 ± 4% against few-shot-prompted GPT-3. Made-up content on closed-domain tasks fell from 41% to 21%.
- **What it cost (one sentence):** the RL stage took about 1.6% of pretraining compute (60 against 3,640 petaflop/s-days), and some benchmark scores fell, which mixing in pretraining updates reduced.
- **Diversity:** Kirk et al. (2023) found much less varied outputs per prompt than SFT on summarization. They saw no meaningful difference on instruction following, which they attribute partly to the metrics. The entropy row in the table shows the mechanism. https://arxiv.org/abs/2310.06452

### 6. What survives today (last checked December 2026) (300)
- **Persists:** learning from preferences or judgements, on fresh samples, with an advantage-weighted update. Clipping also persists in Olmo 3's RL stage.
- **Often replaced:** the separate value model, by comparison with sibling answers (6.3); the human-labelled scalar scorer, by a model that judges in words (7.4).
- **The KL penalty is now optional.** The RLHF Book calls it the most popular regularizer and says most RLHF implementations as of 2026 use it. Olmo 3 drops it "as a common practice" and reports no over-optimization or instability from doing so. Its rewards were not all checkable: they mix verifiers with an LM judge that scores open-ended chat from 0 to 1. It separately reports that mixing domains can prevent over-optimization. GLM-5's reasoning RL also removes the KL term of the method it builds on, to speed improvement.
- **Why it can work:** one plausible reason is that a checker, unlike a learned scorer, stays right far from the starting model, so distance is less risky. Olmo 3's judged rewards show that this is not the whole explanation. Say so.
- **Unknown:** closed labs disclose little about their loops.
- **Figure 4**, then hand-off.

## Figures
1. **One batch through four models.** *Form: stepped diagram (`Stepper` + `Diagram`).* Steps: write; score; compare with the reference; predict the score along the answer; form the advantage; update. Each step shows the actual quantity for one sampled answer, padded (E): proxy 14.48, log-ratio, penalty, value, advantage. The value step shows the answer's text with the prediction as a line above it, dropping where the summary repeats. Frozen and trained models distinguished by outline and label. *Illustrative numbers, real arithmetic*, consistent with the table; the value line is constructed. Before section 5 the value step carries the note "explained below".
2. **SIGNATURE: turning the penalty.** *Form: a path on a plane.* X: KL from the start (nats). Y: score. As β falls from 30 to 0.3 a point travels right along the tilt's path, drawn once for the proxy and once for the truth. The best-of-n path (n = 1 to 16) is overlaid as dots. A small inset repeats 5.5's answer plane with the current distribution as bubble areas. Primary control: β (log scale). Switches: "show true reward" (**off** at first) and, under "more settings", scorer (proxy with length bias / true rating). Readouts: mean proxy, mean truth, KL and "effective number of answers" (e^H: 7.4 at the start, 4.3 at β = 3, 1.4 at β = 0.5). *Computed exactly* from the closed form. Initial state: β = 8, proxy only. The reader picks a stopping point, then reveals the truth. Notice: on the proxy, further always looks better; the truth peaks near β = 3. At equal KL the tilt matches or beats best-of-n on the proxy and can trail it on the truth. With the true rating as scorer, lower β is always better.
3. **Where the update stops being rewarded.** *Form: draggable curve.* Objective against ρ, for positive and negative advantage side by side. Drag a point; an arrow shows the gradient, or "no push". Slider for ε. *Computed.* Notice the asymmetry.
4. **Which parts are still used.** *Form: three-row table.* KL penalty: used by InstructGPT and Llama 2; dropped in Olmo 3's RL and in GLM-5's reasoning RL. Value model: used by InstructGPT; not needed in Olmo 3 and GLM-5, which build on GRPO (describe as "compares sibling answers", 6.3). Scalar reward model: used by InstructGPT and Llama 2; DeepSeek-V4 dispenses with it for hard-to-verify tasks, GLM-5 keeps one in a mixture (7.4). *Sourced.*

## Terms introduced here
| key | term | definition |
|---|---|---|
| `rlhf` | RLHF | Reinforcement learning from human feedback: optimizing a model against a reward learned from human preferences. |
| `reference-model` | Reference model | The frozen starting model from which drift is measured. |
| `kl-penalty` | KL penalty | A charge, subtracted from the reward, for making answers more likely than the reference model does. |
| `tilted-distribution` | Tilted distribution | The starting distribution with each answer reweighted by the exponential of its reward. |
| `reverse-kl` | Reverse KL | KL averaged over the trained model's own samples. It punishes writing what the reference would not, more than dropping what it would. |
| `ppo` | PPO | Proximal policy optimization: a policy-gradient method that reuses samples while capping the reward for moving far from the policy that produced them. |
| `importance-weight` | Importance weight | The ratio of new to old probability, used to correct for samples drawn from an older policy. |
| `value-model` | Value model | A network that predicts the expected reward from a given point, used as a learned baseline. |

## Terms and ideas assumed
Policy gradient, baseline, advantage, on-policy (`policy-gradients`); reward model (`reward-models`); KL distance, over-optimization, proxy, best-of-n (`overoptimization`); entropy (`next-token-prediction`); cost of generation (`inference-cost`).

## Misconceptions
- "The KL penalty prevents reward exploitation." It sets a price. With a low enough price, or a large enough error, the exploit is still bought.
- "Clipping and the KL penalty do the same thing." One limits a step, the other the journey.
- "RLHF made the model know more." InstructGPT's gains are mainly in following instructions and staying with the given text.

## Check prompts
1. (Before figure 2) *With a very large β, what model do you get? With β near zero?* The starting model; the single answer the scorer likes best.
2. *An answer with positive advantage already has ρ = 1.4 and ε = 0.2. What does the next step on this batch do to it?* This term gives no further push.

## Self-test questions
1. Why is the penalized optimum a distribution and not an answer? *Concentrating raises KL, so probability is spread according to π₀·exp(r/β).*
2. Which models are trained during the RL stage? *Policy and value. Reward and reference are frozen.*
3. Why not take many steps on one batch? *The samples describe the old policy; as ratios spread, the correction rests on few samples.*
4. What does reverse KL fail to punish? *Forgetting whole kinds of answer the reference used to give.*
5. Why is dropping the KL penalty less risky when the reward is a checker, and is that the only case where labs drop it? *A checker stays right far from the start, so distance matters less, although its gaps still matter (7.3). No: Olmo 3 dropped it with some rewards given by a model judge.*
6. Two runs reach the same proxy score, one with twice the KL. Which do you trust more? *The nearer one: its answers lie closer to where the scorer was checked.*
7. Why does the closed-form optimum not remove the need for RL? *Normalizing needs a sum over all possible answers. Hold this thought for 5.7.*

## Contested or unknown
- Why recent runs with partly judged rewards manage without a KL penalty.
- Whether the KL penalty beats early stopping (one synthetic study says not measurably).
- How much diversity loss comes from RL, from the reward model or from SFT.
- What closed labs run today.

## Optional depth
1. **Deriving the tilt** in four lines (maximize E[r] − β KL subject to probabilities summing to one).
2. **Best-of-n as an RLHF method:** Llama 2 fine-tuned on best-of-K samples until its fourth version and then added PPO.

## Hand-off
Four large models and a sampling loop, all to move toward a distribution that can be written on one line. If the target is known in closed form, are the reward model and the loop necessary? Next: `direct-preference-optimization`.

## Sources
- InstructGPT. Ouyang et al., 2022. https://arxiv.org/abs/2203.02155. All InstructGPT numbers; KL coefficient in E.7.
- Learning to summarize. Stiennon et al., 2020. https://arxiv.org/abs/2009.01325. Table 9, equal model sizes, purposes of the KL term.
- Proximal Policy Optimization Algorithms. Schulman et al., 2017. https://arxiv.org/abs/1707.06347. Clipping, ε.
- Llama 2. Touvron et al., 2023. https://arxiv.org/abs/2307.09288. β, clip 0.2, early stopping, rejection sampling.
- Scaling Laws for Reward Model Overoptimization. Gao et al., 2022. https://arxiv.org/abs/2210.10760. §3.6.
- Understanding the Effects of RLHF on LLM Generalisation and Diversity. Kirk et al., 2023. https://arxiv.org/abs/2310.06452. §6.2.
- RLHF Book. Lambert, 2026 edition. https://arxiv.org/abs/2504.12501. Regularization chapter, as-of-2026 statement.
- Olmo 3, 2025. https://arxiv.org/abs/2512.13961. §4.4: no KL loss, upper clip bound, verifiers and LM judge, mixed domains.
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. §3.2: removes the KL term of the IcePop method. Before calling it the same penalty, confirm in the IcePop source that the term is measured against a reference model.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Generative reward model.

**Difference from the curriculum:** its boundary note says the KL-regularized objective persists. Reports from 2025-26 show it is often dropped, including where some rewards are judged. Section 6 states it conditionally.
