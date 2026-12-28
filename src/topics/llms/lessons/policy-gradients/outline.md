# Outline: Learning from a score: policy gradients (`policy-gradients`, 5.3)

**Central question:** How do you train on a score when nothing says which tokens were right?

Hard ideas (two only): (1) the update as log-likelihood weighted by reward; (2) the baseline, and why it changes the noise and not the direction.

## After this lesson the reader can explain
1. How a score that cannot be differentiated still yields a gradient for the model.
2. Why the policy gradient and the SFT gradient are the same expression with a different source of text and a different weight.
3. Why subtracting a baseline leaves the average update unchanged and makes training workable.
4. Why this learning reaches only answers the model already produces, and what "on-policy" means.
5. How little a score says per response, compared with a target for every token.

## Opening
5.2 ended needing a signal that judges the model's own output. Here is the smallest version. Prompt: "Explain to a student why 360 has 24 divisors." The model writes an explanation; a reader gives it 6 out of 10. Learning from such scores on one's own output is reinforcement learning. The number does not say what a 9 would have looked like, which sentence cost the marks, or how the score would change if a word changed. There is nothing to backpropagate through: the reader is not a function we can differentiate, and the text was sampled. Yet the model can learn from it.
Note the change of prompt. The bare question had an answer key. Every explanation used here is correct; they differ in clarity, length and tone. Assume the ratings are given. Their source is the next lesson.

## Shared example for 5.3 to 5.8 (use these texts, letters and numbers unchanged)

All eight are correct. Probabilities, ratings and texts are **illustrative**. Word counts are exact, splitting on spaces.

| | Style | p₀ | Rating | Words |
|---|---|---|---|---|
| A | Count choices | .22 | 8 | 60 |
| B | Small case first | .08 | 9 | 78 |
| C | Bare formula | .12 | 2 | 14 |
| D | Pairs | .14 | 6 | 51 |
| E | Padded (A, repeated) | .18 | 5 | 158 |
| F | Flattery (A, with praise) | .10 | 4 | 64 |
| G | Jargon | .11 | 3 | 40 |
| H | Grid | .05 | 7 | 50 |

Mean rating under p₀: 5.54.

**Names and data.** In prose, labels and captions of 5.3 to 5.8 use the short name and put the letter second, or leave it out: count choices (A), small case first (B), bare formula (C), pairs (D), padded (E), flattery (F), jargon (G), grid (H). Hover or tap on a name shows its text. Texts, numbers, names and this popover live once, in `policy-gradients/figures/explanations.tsx`, which the figures of 5.4 to 5.8 import.

- **A:** Factor it: 360 = 2 × 2 × 2 × 3 × 3 × 5. To build a divisor, choose how many 2s to use (0, 1, 2 or 3), how many 3s (0, 1 or 2) and whether to use the 5. That is 4 × 3 × 2 = 24 choices, and each choice gives a different divisor.
- **B:** Start smaller. 12 = 2 × 2 × 3, so a divisor of 12 uses zero, one or two 2s and zero or one 3. That gives 3 × 2 = 6 divisors: 1, 2, 4, 3, 6, 12. Now 360 = 2 × 2 × 2 × 3 × 3 × 5. There are 4 choices for the 2s, 3 for the 3s and 2 for the 5, so 4 × 3 × 2 = 24 divisors.
- **C:** 360 = 2³ · 3² · 5, so the count is (3+1)(2+1)(1+1) = 24.
- **D:** List them in pairs that multiply to 360: 1 and 360, 2 and 180, 3 and 120, 4 and 90, 5 and 72, 6 and 60, 8 and 45, 9 and 40, 10 and 36, 12 and 30, 15 and 24, 18 and 20. That is 12 pairs, so 24 divisors.
- **E:** To understand why 360 has 24 divisors, it helps to think carefully about what a divisor is. A divisor of 360 is a whole number that divides 360 with nothing left over. The key idea is prime factorization, which means writing 360 as a product of primes. Doing this gives 360 = 2 × 2 × 2 × 3 × 3 × 5. Every divisor of 360 is built from these primes. For the 2s, we can use 0, 1, 2 or 3 of them, which is 4 choices. For the 3s, we can use 0, 1 or 2 of them, which is 3 choices. For the 5, we can use it or not, which is 2 choices. Multiplying the choices gives 4 × 3 × 2 = 24. In summary, because there are 4 choices, 3 choices and 2 choices, and because each combination gives a different divisor, the total number of divisors of 360 is 24.
- **F:** What a great question! You clearly have a real feel for numbers. Here is the idea: 360 = 2 × 2 × 2 × 3 × 3 × 5. You can take 0 to 3 of the 2s, 0 to 2 of the 3s, and 0 or 1 of the 5. So 4 × 3 × 2 = 24. Lovely thinking, keep it up!
- **G:** The divisor-counting function is multiplicative, and a prime power pᵃ has a + 1 divisors. Since 360 = 2³ · 3² · 5 with pairwise coprime factors, d(360) = d(2³) d(3²) d(5) = 4 · 3 · 2 = 24.
- **H:** Draw a grid. Across the top write 1, 2, 4, 8. Down the side write 1, 3, 9. Fill each cell with the product: that is 12 divisors with no 5 in them. Multiply every cell by 5 to get 12 more. No others are possible, so 360 has 24.

## Sequence (about 2,100 words)

### 1. Treat the whole answer as one choice (300)
- **Point:** the model already defines a distribution over whole answers (1.2). Call it the policy, call an answer an action, and the goal is a higher average rating.
- **Reasoning:** the objective is J = E over y ~ π of r(y). r is only a number attached to y. What can change is how often each y is produced. For the eight answers J starts at 5.54. This is a bandit: one decision, one reward.
- **Figure 1** shown here.

### 2. Reward becomes the weight on a log-likelihood gradient (500)
- **Point:** ∇J = E over y ~ π of [ r(y) ∇ log π(y) ].
- **Reasoning:** write J as a sum of π(y) r(y). Only π depends on the weights. Then ∇π = π ∇log π turns the sum back into an average under π, which sampling can estimate. That one identity is the trick; give it in two lines, no more. In words: write an answer, get its score, make that answer more likely in proportion to the score. r is never differentiated, so it can come from a person, a program or another model.
- **For tokens:** log π(y) is a sum over tokens, so every token in the response gets the same weight. The good sentence and the filler rise together. Only across many samples does filler average out, because it appears in low-scored answers too.
- **Where the text comes from matters.** SFT is this expression with weight 1 on *someone else's* text, and it moves the model toward that text. Weight 1 on the model's *own* samples does nothing on average: E[∇log π] = 0, because probabilities must keep summing to one. Only differences in weight can teach a model from its own text.
- Source: RLHF Book, ch. 6. https://rlhfbook.com/c/06-policy-gradients
- **Figure 2.**

### 3. Raise what beats the average, not everything (500)
- **Point:** with positive scores, every sampled answer is pushed up. Subtracting a baseline fixes this and leaves the average update unchanged.
- **Worked numbers (exact, tabular softmax, step 0.1):** the model samples E, rated 5, below its average of 5.54. With no baseline E rises from .18 to .262 and every other answer falls, including A and B. With baseline 5.54 it falls slightly, to about .172.
- **Why it is unbiased:** by the fact from section 2, subtracting a constant b subtracts b × 0 on average. Link to control variates.
- **Why it matters:** for the eight answers, the variance of a one-sample gradient estimate falls from 28.98 to 3.63, a factor of 8. Add 100 to every rating, which changes nothing about which answer is better, and the variance without a baseline exceeds 9,000 while the baselined one is unchanged.
- **Names:** r − b is the advantage. The mean reward is a natural baseline; it is close to the best constant here (5.45), not exactly it.
- One sentence: the baseline can itself be learned (5.6) or taken from sibling samples (6.3).
- **Figure 3.** Check prompt 1 before it. Then send the reader back to Figure 1 with +100.

### 4. It can only reinforce what it samples (450)
- **Point:** the signal arrives on the model's own answers, which is the strength and the limit.
- **Strength:** the judgement lands on states this model reaches, the thing 5.2 lacked.
- **Limit:** an answer with probability zero is never scored. A near-zero one is learned very slowly. In the example, exact gradient ascent from p₀ (step 0.1) puts .91 on A after 100 steps and .95 after 300, while the best answer, B (rated 9, starting at .08), has only .04 and .035. A is good and common, so it wins the race and leaves B rarely sampled. With exact gradients B does overtake later (.99 by step 1,000), because its rating is still higher. With sampled updates and a limited budget there is no such guarantee, and the figure lets the reader see runs that settle on A.
- **On-policy and offline:** the formula averages over y ~ π, the *current* model. After an update, old samples come from the wrong distribution. Using fresh samples is on-policy. Learning from a fixed collection, whoever wrote it, is offline. On-policy training needs new generation at every step, which 4.1 showed to be the costly direction. Reusing slightly stale samples needs a correction (5.6).

### 5. One number for a whole answer (250)
- **Point:** SFT gives a target at every token. A score gives one number for the response.
- **Reasoning:** a rating from 1 to 10 carries at most log₂10 ≈ 3.3 bits, however long the answer. SFT on a 60-word answer gives a target for each of its tokens. Thinking Machines (2025) put it as O(1) bits per episode for policy gradients against O(number of tokens) for supervised learning, and used it to explain why very small adapters suffice for RL. https://thinkingmachines.ai/blog/lora/
- **So RL needs many samples per lesson learned.** What it buys: each bit is about the model's own behaviour, and no one has to write the ideal answer.

### 6. Where did the 6 come from? (100)
Hand-off.

## Figures
1. **SIGNATURE: many runs from the same start.** *Form: live simulation.* Main view: average rating against updates for 30 seeded runs as faint lines, one highlighted. Beside it, eight bars for the highlighted run's π, with names and ratings, and its latest sample with reward, baseline, advantage and an up or down arrow. Controls: play / step / reset, "+100 to every rating", baseline on or off. Under "more settings": step size, samples per update. *Computed:* REINFORCE on eight logits, step 0.1, **1 sample per update**, 200 updates; baseline = running mean (decay 0.9). Ratings and starting probabilities illustrative. Initial state: update 20, baseline off, original ratings. Dashed line at 9, the best available. At the end, a count of runs by the answer they favour. **What to expect** (200 trial runs; recompute): at update 20 the spread of average rating is about 0.8 without a baseline and 0.3 with one, and by update 200 the averages are close (about 8.2). With +100 and no baseline, about three quarters of runs end below 7.5 and settle on almost any answer; with a baseline none do, and nothing changes from the original ratings. About two thirds of baselined runs end on count choices and one third on small case first, the better answer. Caption: on these small positive ratings the baseline only steadies the runs. Add 100 and learning fails without it.
2. **Two gradients, one expression.** *Form: side-by-side annotated token text.* Left, SFT on a demonstration of A: every token shaded weight 1. Right, a sampled answer: every token shaded r − b. Reader picks the sampled answer (B: +3.46, E: −0.54, C: −3.54) and the weight: raw reward, reward minus baseline, or "own sample, weight 1", whose average effect is printed as zero. Signed blue/red scale. Below each: who wrote the text, and what sets the weight. *Computed.* Notice: weights never vary within a response.
3. **Noise in the update.** *Form: small spatial scatter.* 200 one-sample gradient estimates projected to the plane of the A and E logits, with the true gradient as an arrow. Toggle the baseline. *Computed in the browser.* Notice: the centre stays put and the cloud shrinks.

Three figures are enough here: the first carries most of the lesson.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `reinforcement-learning` | Reinforcement learning (RL) | Learning from scores on one's own outputs or actions, without being shown the right ones. |
| `policy` | Policy | The model viewed as a rule for choosing outputs: its probability distribution over responses to a prompt. |
| `reward` | Reward | A number saying how good a finished response was. |
| `policy-gradient` | Policy gradient | An update that raises the log-probability of each sampled response in proportion to its reward. |
| `baseline` | Baseline | A reference value subtracted from the reward so that only better-than-expected responses are reinforced. |
| `advantage` | Advantage | Reward minus baseline: how much better a response was than expected. |
| `on-policy` | On-policy | Learning from samples drawn from the current version of the model. |
| `offline-training` | Offline training | Learning from a fixed dataset that the current model did not generate. |

## Terms and ideas assumed
Distribution over whole responses, sampling (`tokens-and-sampling`); SFT, demonstration (`supervised-fine-tuning`); why the target must depend on the model (`limits-of-imitation`); generation cost (`inference-cost`).

## Misconceptions
- "The model backpropagates through the reward." The reward is a weight. Only log π is differentiated.
- "A low positive score discourages an answer." Without a baseline it encourages it.
- "RL discovers answers the model could not produce." It redistributes probability among answers that get sampled. Whether that can compound into something new is 6.5.

## Check prompts
1. *The model samples E, rated 5 out of 10, and the update uses the raw rating. What happens to E's probability?* It rises, from .18 to .26 in this example, although 5 is below average.
2. *The best answer has probability 1 in 10 million. What does on-policy training do with it?* Almost always nothing: it is never sampled.

## Self-test questions
1. Why can the reward come from a source with no gradient? *It only multiplies ∇log π.*
2. Why does a baseline not bias the update? *The average of ∇log π under π is zero.*
3. How does SFT look from here? *A policy gradient on someone else's text with weight 1 throughout. The same weight on the model's own samples would average to nothing.*
4. Every token gets the same weight. How does the model ever learn which tokens helped? *Across samples: helpful patterns co-occur with high scores, filler does not.*
5. Why can a policy settle on the second-best answer? *It is sampled more often, so it is reinforced more, which makes the best rarer still.*
6. Why must samples be fresh? *The estimate averages under the current policy; old samples follow an older one.*
7. When is a score preferable to a demonstration, despite carrying less information? *When judging is easier than writing, or when the right target depends on what this model does.*

## Contested or unknown
- Bits-per-episode is an upper-bound argument, not a measurement of learning.
- How much exploration beyond likely responses matters in practice is taken up in 6.4 and 6.5.

## Optional depth
1. **The log-derivative identity** in three lines.
2. **The best constant baseline:** a gradient-norm-weighted mean reward, 5.45 here against a mean of 5.54.

## Hand-off
The update accepts any number. For "how many divisors" a program could supply it. For "which explanation is better" nobody can write the formula, and asking a person to rate every sample of every step is far too slow. Where does the score come from? Next: `reward-models`.

## Sources
- RLHF Book, ch. 6, Reinforcement Learning. Lambert, 2026 edition. https://rlhfbook.com/c/06-policy-gradients. Policy gradient, baseline, advantage.
- LoRA Without Regret. Schulman and Thinking Machines, 2025. https://thinkingmachines.ai/blog/lora/. Information per episode.
- Simple statistical gradient-following algorithms for connectionist reinforcement learning (REINFORCE). Williams, 1992. Cited through the RLHF Book; not opened.
- All example numbers were computed for this outline from the table above and should be recomputed by the figure code.
