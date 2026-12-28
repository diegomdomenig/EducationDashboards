# Outline: DPO: preferences without a reward model (`direct-preference-optimization`, 5.7)

**Central question:** Can you learn from preferences without a reward model or a sampling loop, and what is lost?

Hard ideas (two only): (1) the policy as an implicit reward model; (2) the loss fixes only the *gap* between two answers. This lesson runs short.

## After this lesson the reader can explain
1. How the tilted distribution lets a policy's own probabilities play the part of the reward.
2. What the DPO loss asks for, in words.
3. Why a pair can teach something that its better half cannot.
4. Why the preferred answer can become *less* likely during training, and where the probability goes.
5. What fixed pairs give up compared with fresh samples, and why labs still use them.

## Opening
Start with a result. Ai2 had a 7B model, trained on reasoning traces, averaging 70.3 on a set of ten benchmarks (maths, code, knowledge and instruction following). They took good answers from a much stronger model (Qwen3 32B, average 83.2) and trained on them. The average fell to 64.5. Then they took the *same* answers, paired each with a bad one from a tiny model (Qwen3 0.6B, average 35.1), and trained on the pairs. The average rose to 72.9. No reward model, no sampling loop, no human opinion. Reader predicts the order first (Figure 1).
Link: 5.6 ended with a target distribution that fits on one line. This lesson trains toward it directly.

## Sequence (about 1,750 words)

### 1. Read the reward off the policy (400)
- **Point:** if the best policy is π₀·exp(r/β)/Z, then r = β·log(π/π₀) + a constant for the prompt.
- **Reasoning:** the obstacle in 5.6 was Z, a sum over every possible answer. Bradley-Terry uses only differences between two answers to one prompt, so Z cancels. Then P(chosen beats rejected) depends only on how much more the policy has raised one than the other, relative to the reference. Fit those choices by maximum likelihood and the thing being fitted *is* the policy.
- **The loss in words:** make the log-probability gain of the chosen answer exceed that of the rejected one; stop caring once the gap is large. Give the formula once: −log σ(β[Δ(chosen) − Δ(rejected)]), Δ = log π − log π₀.
- **What is the same:** same objective and same Bradley-Terry assumption as RLHF. In the ideal case (enough data covering all answers, a flexible enough model) the optimum is the same. State this; do not derive.
- **Figure 2.**

### 2. What a pair says that a good answer does not (450)
- **Point:** imitation says "write like this". A comparison says "the difference between these matters", and that remains informative when the good example is no better than what the model has already seen.
- **Back to the numbers (Olmo 3 Table 21, one 7B development model):** start 70.3; more SFT on chosen 64.5, with every benchmark in the table down; DPO 72.9. DPO was not better everywhere: MMLU (exam knowledge), BBH (mixed reasoning puzzles) and IFEval (following exact instructions) slipped. Largest gains: AIME 2025 (competition maths) 58.8 to 66.3, LiveCodeBench (programming problems) 67.0 to 72.6.
- **Why did SFT hurt?** The authors *conjecture* that the chosen answers were weaker than data the model had already been trained on. SFT pulls toward them wholesale, weaknesses included. An intuition, labelled as ours: the pair cancels what the two answers share and keeps what differs. Tie to 5.2: a target versus a judgement.
- **Not only better aim:** DPO also raised the share of AIME problems solved at least once in k attempts, for every k tested up to 32. Whether that means new ability is 6.5.
- **Same claim elsewhere:** Geng et al. (2025) trained 8B models on pairs from a 3B and a 1.5B model and matched Tülu 3 on an 11-benchmark suite. https://arxiv.org/abs/2507.06187
- **Limits:** one development model, average of selected benchmarks. "Preferred" here means "from the bigger model", so no preference was measured. That is the thread to 5.8.

### 3. The loss pins the gap, not the level (450)
- **Point:** both answers can lose probability, and something nobody compared can gain it.
- **Reasoning:** the loss sees only a difference, and parameters are shared. A pair teaches a *direction*. Every other answer that lies along that direction moves too.
- **Worked numbers (exact, illustrative):** the pair is A (60 words) preferred to E (158 words). Suppose the only thing the model can adjust is a taste for brevity, w (log-odds change −w × words/50).

| w | 0 | 0.5 | 1 | 2 |
|---|---|---|---|---|
| A, chosen | .220 | .224 | .202 | .136 |
| E, rejected | .180 | .069 | .023 | .002 |
| C, bare formula, in no pair | .120 | .193 | .277 | .465 |
| log-odds gain, A over E | 0 | 0.98 | 1.96 | 3.92 |

- **Read it:** the loss keeps improving all the way. C, rated 2, takes the probability. If each answer had its own free parameter this could not happen (A would only rise), so it is a consequence of generalization, not of the formula.
- **Evidence:** Razin et al. (2024) call this likelihood displacement. Preferring "No" over "Never" can sharply raise "Yes". Training Llama-3-8B-Instruct on pairs of refusals to unsafe prompts lowered its refusal rate from 74.4% to 33.4%. It is worst when the two answers are similar. https://arxiv.org/abs/2410.08847
- **Figure 3 (signature).**

### 4. What fixed pairs give up (350)
- **Point:** nobody checks the answers the model has started to write.
- **Reasoning:** in on-policy training C would have been sampled, scored 2 and pushed down. With fixed pairs there is no such correction. DPO also inherits over-optimization: its implicit reward was fitted on the same limited choices.
- **Evidence both ways** (say that the setups differ in task, judge and how well the pairs match the model): the DPO paper (2023) reports 61% wins against reference summaries, against 57% for PPO at its best temperature, judged by GPT-4. Xu et al. (2024) find that tuned PPO beats DPO in all their tests, including CodeContests (competitive programming), where PPO reached 22.4% and an iterated form of DPO 3.2%. They improve DPO by reducing the mismatch between the model and the data. The RLHF Book's summary (2026): DPO-style methods sit slightly behind, and data matters more than the choice.
- **Why it is still used:** it is as simple as SFT: two forward passes per answer, or one with the reference cached. Olmo 3 Think runs SFT, then DPO, then RL. In its 7B study, 1,000 RL steps reached 74.1 from the DPO model and 71.9 from the SFT model. These are single runs, and the RL data was filtered separately for each starting model. https://arxiv.org/abs/2512.13961

### 5. Who decided? (100)
Hand-off.

## Figures
1. **Same good answers, two uses.** *Form: predict-then-reveal data chart.* The reader drags three labels (start, more SFT on the good answers, DPO on the pairs) into the expected order, then sees 70.3, 64.5, 72.9 as dots on one line, with the two teachers (83.2, 35.1) as reference marks. Optional expansion to the ten benchmarks. *Sourced, exact (Table 21).* The caption adds that this is one 7B development model.
2. **What disappears.** *Form: side-by-side pipelines.* RLHF and DPO in aligned rows: data, models held in memory (4 against 2), generation during training (yes against no), what is fitted. *Structure sourced.* One small static strip, two rows, unlike the stepped diagram in 5.6.
3. **SIGNATURE: the gap closes, the level slides.** *Form: a path on a plane.* X: change in log-probability of the chosen answer. Y: the same for the rejected one. The loss depends only on x − y, so it appears as diagonal bands, lighter toward the lower right. Training is a point leaving the origin. Primary control: play or scrub the training. A switch sets what the model can adjust: "each answer separately" or "length only"; choice of pair and β under "more settings". A third marker on its own strip shows the bare formula (C), which is in no pair. A small inset repeats 5.5's answer plane with bubble area = current probability. *Computed:* gradient descent on the DPO loss, illustrative. Check values, length only, pair A over E: at w = 0.5 the point is (+0.02, −0.96) and C is at +0.48; at w = 1, (−0.08, −2.04) and +0.84; at w = 2, (−0.48, −4.40) and +1.36. Initial state: length only, paused at w = 1. Notice: the point keeps crossing into better bands while both coordinates fall, and C rises. With separate parameters it moves right and down, and the chosen answer gains. Suggested try: B over C teaches "longer" and feeds E.

Three figures suit a lesson this short.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `dpo` | DPO | Direct preference optimization: training a policy on preference pairs so that its own probability changes, relative to a reference model, act as the reward. |
| `implicit-reward` | Implicit reward | The reward a policy behaves as if it were optimizing: how much it has raised an answer's log-probability above the reference. |
| `likelihood-displacement` | Likelihood displacement | The preferred answer losing probability during preference training, while answers outside the pair gain it. |

## Terms and ideas assumed
Tilted distribution, reference model, β (`rlhf`); Bradley-Terry, preference data, shift invariance (`reward-models`); on-policy, offline (`policy-gradients`); SFT, reasoning trace (`supervised-fine-tuning`); over-optimization (`overoptimization`).

## Misconceptions
- "DPO is not RLHF." It is a different solver for the same objective.
- "DPO raises the good answer and lowers the bad one." It widens the gap; both can fall.
- "With no reward model there is nothing to over-optimize." The implicit reward can be wrong too.

## Check prompts
1. *Predict the order of the three averages.* (Figure 1.)
2. *The DPO loss is falling steadily. Is the chosen answer becoming more likely?* Not necessarily.

## Self-test questions
1. Why does the normalizing constant vanish? *It is the same for both answers to a prompt, and only their difference is used.*
2. Why might training on excellent answers hurt? *If they are weaker than what the model has already learned from, or differ from it in unhelpful ways, imitation copies all of it.*
3. Where does the probability go when both answers in a pair fall? *To answers that share what separated the chosen from the rejected.*
4. Your pairs differ in quality and also in length. What will DPO learn? *Both. Olmo 3 caps the length difference in chat pairs at 100 tokens for its Instruct model for this reason.*
5. Why does on-policy training correct C and DPO not? *C gets sampled and scored; fixed pairs never mention it.*
6. When would you choose DPO anyway? *When you have good pairs, little compute or no sampling infrastructure, or as a step before RL.*

## Contested or unknown
- How much DPO trails RL, when both are tuned and data is matched.
- How harmful displacement is in practice; the RLHF Book says its effect is not well known.
- Why continued SFT hurt in the Olmo 3 case (a conjecture).
- Whether DPO's gains there are new ability: see 6.5.

## Optional depth
One block: **from the tilt to the loss** in four lines.

## Hand-off
Olmo 3's pairs contain no one's preference. A larger model wrote one side, a smaller model the other, and that was enough. If any source that ranks two answers will do, a model can do the ranking directly. By what standard should it judge, and who writes that down? Next: `principles-ai-feedback`.

## Sources
- Direct Preference Optimization. Rafailov et al., 2023. https://arxiv.org/abs/2305.18290. Eqs. 4-7, 61% and 57%.
- Olmo 3. Olmo Team, 2025. https://arxiv.org/abs/2512.13961. Tables 21 and 22, §4.3, §4.5, §5.3.1.
- The Delta Learning Hypothesis. Geng et al., 2025. https://arxiv.org/abs/2507.06187. From the abstract.
- Unintentional Unalignment: Likelihood Displacement in DPO. Razin et al., 2024. https://arxiv.org/abs/2410.08847.
- Is DPO Superior to PPO for LLM Alignment? Xu et al., 2024. https://arxiv.org/abs/2404.10719. Tables 2 and 8.
- RLHF Book, ch. 8. Lambert, 2026 edition. https://rlhfbook.com/c/08-direct-alignment.
