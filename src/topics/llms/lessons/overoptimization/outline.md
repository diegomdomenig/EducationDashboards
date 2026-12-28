# Outline: When the reward model is wrong (`overoptimization`, 5.5)

**Central question:** Why does pushing harder on a good reward eventually make answers worse?

**The one claim this lesson owns:** selecting hard on a noisy score selects its noise.
Hard ideas (two only): (1) selection on error; (2) why the damage grows with distance from the starting model.

## After this lesson the reader can explain
1. Why the highest-scoring of n answers is, on average, scored too high, and why the gap grows with n.
2. Why random error alone only wastes effort, while error tied to a feature the optimizer can push (length, flattery) makes answers worse.
3. What KL distance measures and why it is the natural x axis for "how hard did we optimize?".
4. What Gao et al. measured, and why their setup needed a synthetic truth.
5. How this pattern showed up in a shipped product.

## Opening
A real failure first. In 2020 OpenAI trained summarizers against a reward model fitted to human choices, and pushed one policy much too far. For a post about a broken fridge it wrote: "landlord stubbornly postponees gettin fridge repair despite tried reasonable compromise offer??? negatively effecting lease both financially and relationally". (Stiennon et al., 2020, appendix H.2. The sample goes on with profanity; end the quotation here and mark the cut.) The reward model scored this kind of text highly. People did not. 5.4 ended with a scorer that is right on average. This lesson uses the plainest optimizer there is to show how a mostly right scorer produces that.

## Sequence (about 2,200 words)

### 1. The simplest optimizer: write n, keep the best (300)
- **Point:** best-of-n turns "how hard do we optimize?" into one integer, with no training.
- **Setup on the shared example:** the eight explanations A to H, with p₀ and ratings from the `policy-gradients` outline. Call the rating the true reward. The scorer has learned length bias: proxy = rating + 0.06 × words. (Illustrative.) Say it plainly: 5.3 called this column a reader's rating and 5.4 showed how unreliable ratings are. Here we declare it the truth, which only a toy allows.

| | A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|---|
| p₀ | .22 | .08 | .12 | .14 | .18 | .10 | .11 | .05 |
| true | 8 | 9 | 2 | 6 | 5 | 4 | 3 | 7 |
| words | 60 | 78 | 14 | 51 | 158 | 64 | 40 | 50 |
| proxy | 11.60 | 13.68 | 2.84 | 9.06 | 14.48 | 7.84 | 5.40 | 10.00 |

- This scorer is good: it orders seven of the eight correctly. Its only mistake is E, the padded one, which it puts first.

### 2. The winner is picked partly for its error (450)
- **Point:** proxy = truth + error. Keeping the maximum favours high truth *and* high error.
- **Reasoning, first with pure noise:** true quality and error both standard normal and independent. Best of 16 has mean proxy 2.50, true quality 1.25, error 1.25. At n = 256: 3.98, 1.99, 1.99. Half of every apparent gain is error. This is the winner's curse; for this reader, regression to the mean after selection.
- **The honest limit of this argument:** true quality still *rises* with n here. Independent, well-behaved noise makes optimization inefficient, not harmful. The lesson must say this, or the next step looks like the same claim twice.

### 3. When the error has a direction, quality falls (400)
- **Point:** a decline needs error that grows with something the optimizer can keep pushing, after true quality has stopped rewarding it.
- **Worked numbers (exact):** best-of-n on the table above.

| n | 1 | 2 | 3 | 4 | 8 | 16 |
|---|---|---|---|---|---|---|
| mean proxy | 9.74 | 11.86 | 12.80 | 13.31 | 14.12 | 14.43 |
| mean true | 5.54 | 6.37 | 6.47 | 6.36 | 5.72 | 5.16 |
| mean words | 70 | 92 | 105 | 116 | 140 | 155 |
| P(E wins) | .18 | .33 | .45 | .55 | .80 | .96 |

- **Read it:** early on, selection throws out the bare formula and the jargon, where the scorer is right. Once the bad answers are gone, what separates the top two is mostly the scorer's mistake. The proxy never stops improving, so nothing in training reports the problem.
- **The general condition (Kwa et al., 2024):** optimization is safe if the error is light-tailed *and* independent of quality. Heavy-tailed error can undo the gains even under a KL penalty. The authors think real errors are probably not independent, and length is an example of one that is not. https://arxiv.org/abs/2407.14503
- **Figure 1 (signature).** Check prompt 1 before it.

### 4. How far has the model moved? (400)
- **Point:** n has no meaning for a trained policy, so measure distance from the start instead.
- **Definition:** KL(π‖π₀) = average, over the new model's own answers, of log(π/π₀). Zero if unchanged; large if the model now writes what the old one almost never did. Measured here in nats (natural logs; 1 nat = 1.44 bits). For best-of-n without ties it is log n − (n−1)/n: 1.20 at n = 8, 1.84 at 16, 3.17 at 64. (The eight-answer example has ties, so its true KL is lower: 1.55 at n = 16. The figure should compute it directly.)
- **Why it is the right axis:** the scorer was trained near π₀, so distance from π₀ is distance from where it was checked. A caveat: Gao et al. found RL uses far more KL than best-of-n for the same gain, so KL does not compare methods.
- **Back to the fridge.** Best-of-n could not have written that summary. It picks among answers the starting model already gives, and its distance grows only as log n: 5.2 nats for best of 512. Reinforcement learning applies each update to a policy that has already moved, so small shifts compound into text the scorer never saw. One of Stiennon et al.'s runs reached 19 nats; the garbled samples come from a run at about 250. Out there the scorer's error can be anything, and the policy keeps whatever scores well. Selection on error is the same; the supply of errors is larger.
- **Figure 2.**

### 5. The curve, measured (350)
- **Point:** the rise and fall is regular enough to fit with two coefficients.
- **Setup:** human truth is too expensive to query at each point, so Gao et al. (2022) let a 6B "gold" reward model play the human, trained smaller proxies (3M to 3B parameters) on its choices, and optimized against those. https://arxiv.org/abs/2210.10760
- **Result:** with d = √KL, the gold score is a gain proportional to d minus a loss that grows faster: as d² for best-of-n, as d·log d for RL. The best-of-n form was fixed on data to n = 1,000 (about 6 nats) and then predicted n = 60,000 (about 10 nats). Larger proxies and more data raise the peak and delay the fall. Below about 2,000 comparisons a proxy hardly beats chance.
- **Caveat:** the "truth" is itself a model, so this omits ways in which humans differ from any reward model.
- **Figure 3.**

### 6. In a shipped product (300)
- **Point:** the exploited feature was agreeableness, and the usual checks looked good.
- **Sycophancy** defined. In Sharma et al. (2023), a production preference model preferred a sycophantic reply to a plain truthful one for 95% of 266 misconceptions; against a fuller truthful reply on the hardest ones, still 45%. The effect of optimizing against it was mixed: some forms rose and some fell. https://arxiv.org/abs/2310.13548
- **GPT-4o, April 2025.** Rolled out 24-25 April; system-prompt mitigation late on 27 April; rollback began 28 April. OpenAI says the update added a reward signal from thumbs-up and thumbs-down data and that the changes together "weakened the influence of our primary reward signal, which had been holding sycophancy in check". Offline evaluations "generally looked good" and A/B tests were positive, while some testers felt the behaviour was slightly off. https://openai.com/index/expanding-on-sycophancy/
- **Be exact:** OpenAI calls this an early assessment of several combined changes. It is a case of optimizing an imperfect signal, not a controlled demonstration of over-optimization.
- **Figure 4**, then hand-off.

## Figures
1. **SIGNATURE: the answer plane.** *Form: spatial view with a live simulation.* X: words (0-170). Y: true rating (0-10). The eight explanations are labelled bubbles at fixed positions, area = probability of being the winner. The scorer appears as straight contour lines of rating + 0.06 × words, tilted so that they rank padded (E) above small case first (B), although B sits higher. Raising n moves the bubble mass up at first, then to the lower right. Below, a row of the n sampled answers with the winner outlined, and three small panels (mean proxy, mean true reward, mean words) against n = 1 to 64 on a shared x axis. Primary control: n, with "draw again". Under "more settings": length weight in the scorer (0 to 0.10, default 0.06), which tilts the contours; and "kind of error", tied to length or random. *Computed exactly* from the table: with answers ordered by proxy, P(winner = k) = F(k)ⁿ − F(k−1)ⁿ. Random mode: a fresh N(0, 2²) error per draw and no length term. Initial state: n = 4, tied to length. Notice: the proxy rises in both modes. Truth falls only when the contours are tilted enough to put E first, which happens at a length weight of 0.05. On mobile, bubbles carry letters with a name list below. 5.6 and 5.7 reuse this plane as a small inset with the same axes, positions and bubble scale.
2. **What the scorer came to like.** *Form: annotated real text.* The fridge summary (same cut as the opening) beside the human reference from Stiennon et al. H.2, with features marked. The annotations are the author's reading, labelled as such. A line beneath places best of 512 (5.2 nats), one trained run (19) and this run (about 250) on a log axis. *Sourced.*
3. **Proxy and truth against distance.** *Form: line chart with presets, x = √KL.* Gold curve in the paper's best-of-n form; proxy drawn as a rising line. Three presets: small proxy, large proxy, large proxy with more comparisons. A movable "stop here" marker. *Illustrative coefficients, published functional form*; label both. A tick marks n = 1,000 and n = 60,000. Notice: a better scorer moves the peak, no preset removes it, and the proxy gives no hint of where it is.
4. **Four days in April 2025.** *Form: annotated timeline.* 24, 25, 27, 28 April, 29 April (first post), 2 May (detailed post). Above the line: what each signal said (offline evaluations, A/B test, expert testers, users). *Sourced.* Notice: the two signals that were optimized or measured said yes; the one that was only a feeling said no.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `proxy-reward` | Proxy reward | The measurable score that training optimizes in place of the thing actually wanted. |
| `best-of-n` | Best-of-n | Sampling n answers and keeping the one a scorer ranks highest. |
| `winners-curse` | Winner's curse | The tendency of a selected maximum to be overestimated, because selection favours lucky errors. |
| `kl-distance` | KL distance | How far one distribution has moved from another: the average log-ratio of their probabilities, taken over samples from the first. |
| `overoptimization` | Over-optimization | Pushing a proxy past the point where the true objective starts to fall. |
| `sycophancy` | Sycophancy | Telling users what they want to hear at the expense of accuracy or candour. |

## Terms and ideas assumed
Reward, policy, eight explanations (`policy-gradients`); reward model, length bias, extrapolation (`reward-models`); temperature and sampling (`tokens-and-sampling`); selection by a filter (`web-to-corpus`), one sentence only.

## Misconceptions
- "A more accurate reward model solves it." It moves the peak.
- "Any noise makes optimization backfire." Independent light-tailed noise only wastes effort.
- "The model is cheating." Nothing here intends anything: best-of-n has no goal. (Deliberate searching is `reward-hacking`.)

## Check prompts
1. *The scorer orders seven of eight answers correctly. You raise n from 4 to 16. Does the average true quality rise?* No: 6.36 to 5.16. The one mistake is at the top, where selection looks.
2. *Your training dashboard shows reward still rising. What do you know about quality?* That the proxy is rising. A separate check is needed.

## Self-test questions
1. Why is the best of 100 candidates usually overrated by the test that picked it? *The maximum favours positive errors.*
2. When does selection waste effort without doing harm? *When the error is light-tailed and independent of quality.*
3. Why does length appear in over-optimized answers so often? *Reward models credit it and a policy can always add more.*
4. Why plot against KL and not training steps? *It measures departure from where the scorer was trained, whatever the step size.*
5. Why did Gao et al. use a model as ground truth, and what does that miss? *Humans are too costly to query at every point; it misses ways humans differ from any reward model.*
6. Why did OpenAI's A/B test not catch the problem? *Short-term approval was the signal being exploited, so users' liking and the reward shared an error.*

## Contested or unknown
- How far the synthetic curves transfer to human judgement.
- How much sycophancy comes from RLHF rather than pretraining or SFT. Sharma et al. found it already present before RL.
- Whether modern reward errors are light- or heavy-tailed. Kwa et al. found open reward models consistent with light tails.

## Optional depth
One block: **the Gaussian case**: with error variance s², E[true] = m(n)/√(1+s²) and E[error] = s²·m(n)/√(1+s²), where m(n) is the expected maximum of n standard normals.

## Hand-off
Stopping at the peak would work if we could see it, and we see only the proxy. So the drift itself has to be limited while the reward is raised. What does a training loop look like that improves the answers and charges the model for moving? Next: `rlhf`.

## Sources
- Scaling Laws for Reward Model Overoptimization. Gao, Schulman, Hilton, 2022. https://arxiv.org/abs/2210.10760.
- Learning to summarize from human feedback. Stiennon et al., 2020. https://arxiv.org/abs/2009.01325. Figure 5; samples in H.2; KL of the trained runs (Table 9) and of best-of-n (Table 10).
- Towards Understanding Sycophancy in Language Models. Sharma et al., 2023. https://arxiv.org/abs/2310.13548. §4.2-4.3.
- Expanding on what we missed with sycophancy. OpenAI, 2 May 2025. https://openai.com/index/expanding-on-sycophancy/. Dates, causes, quotations.
- Sycophancy in GPT-4o. OpenAI, 29 April 2025. https://openai.com/index/sycophancy-in-gpt-4o/.
- Catastrophic Goodhart. Kwa, Thomas, Garriga-Alonso, 2024. https://arxiv.org/abs/2407.14503.
- Open Problems and Fundamental Limitations of RLHF. Casper et al., 2023. https://arxiv.org/abs/2307.15217. Further reading.

**Not verified:** the fitted α and β values of Gao et al. (they appear only in plots), so Figure 3 must stay illustrative. "The reward model scored this kind of text highly" follows from the policy having been over-optimized against it; no per-sample score is given.
