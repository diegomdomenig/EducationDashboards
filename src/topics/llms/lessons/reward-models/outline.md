# Outline: Turning comparisons into a reward (`reward-models`, 5.4)

**Central question:** How do people's choices between two answers become a number that can be optimized?

Hard ideas (two only): (1) a scale can be recovered from choices alone (Bradley-Terry); (2) the learned scale reflects whatever predicted the choices, and only where choices were made.

## After this lesson the reader can explain
1. Why labs ask "which is better?" and not "how good is this?" or "write the ideal answer".
2. How logistic regression on score differences turns choices into scores, and what a score gap means as a probability.
3. Why the scores have no zero, and why they cannot be compared across prompts.
4. How a reward model comes to like length.
5. Where a reward model's scores should not be trusted.

## Opening
5.3 took the ratings of eight explanations as given. Ask three people for those ratings and you get 6, 8 and 9 for the same text: one never gives above 8, one is generous, one changed scale halfway. Ask the same people which of two explanations they would hand to a student and they agree more. The loop also needs scores for texts nobody has seen, thousands of times a step. So the plan is: collect choices, fit a scorer, let the scorer stand in for the people. (The 6/8/9 is an invented illustration; label it so.)

## Sequence (about 2,100 words)

### 1. Choosing is easier than rating or writing (300)
- **Point:** a comparison needs neither a private scale nor the skill to produce the answer.
- **Reasoning:** demonstrations are capped by the annotator's writing. Ratings carry each rater's offset, which cancels in a comparison. The cost: a choice carries at most one bit.
- **Scale of real sets:** Stiennon et al. (2020) released 64,832 comparisons of summaries. Llama 2 (2023) used over 1 million binary comparisons (Meta's own set: 1,418,091), collected weekly. InstructGPT used 33k prompts, each with 4 to 9 outputs ranked, so one session gives many pairs.

### 2. From choices to a scale (500)
- **Point:** assume each answer has a hidden score, and that P(A beats B) = σ(r_A − r_B). Fitting the scores is logistic regression.
- **Reasoning:** a gap of 0 means 50/50; 1 means 73%; 2 means 88%; 3 means 95%. Noise is what makes a scale possible: if the better answer always won, any increasing scores would fit and the size of a gap would mean nothing. Fit by maximum likelihood. Consistent losses push scores apart; upsets pull them together.
- **Shift invariance:** adding a constant to every score changes no prediction, so the zero is arbitrary. The constant can differ for each prompt, so "7" on one prompt and "7" on another are not comparable. InstructGPT fixes it by shifting the mean score of labeler demonstrations to 0. Link: a constant shift is what the baseline in 5.3 removes.
- **Figure 1 (signature).**

### 3. A network that scores unseen text (350)
- **Point:** replace the table of scores by a function of the text.
- **Mechanism:** take a language model, replace the next-token output with one number read at the end, and minimize −log σ(r(chosen) − r(rejected)). It starts from a pretrained model because judging needs the same understanding as writing.
- **Is it any good?** Anthropic (2022) found their preference models well calibrated on helpfulness data: score gaps predicted choice rates at about 1/(1+e^−Δ). https://arxiv.org/abs/2204.05862. In Stiennon et al., doubling data added about 1.1 points of accuracy and doubling model size about 1.8. https://arxiv.org/abs/2009.01325

### 4. People disagree, and the model learns an average (400)
- **Point:** the ceiling is human agreement, and one number per answer erases who disagreed.
- **Numbers:** InstructGPT labelers agreed with each other 72.6 ± 1.5% of the time. Anthropic reports about 63% average agreement between its researchers and crowd workers. Stiennon et al.: labelers matched researchers 77 ± 2%, researchers matched each other 73 ± 4%. 50% is chance.
- **Two kinds of disagreement:** carelessness, which more labels average out, and real difference in taste, which they do not. If half prefer the grid (H) and half the worked small case (B), the fitted gap is 0. That says "equal", though nobody thinks so. Whose preferences should count is 5.8.
- **Pooling mixes tastes too:** a careful rater and a hurried one who often takes the longer text are fitted as one person. The result likes length more than the careful rater does. That leads into section 5.
- **Careful:** a 73% rate does not mean 27% of labels are wrong.
- **Figure 2.**

### 5. The scorer learns whatever predicted the choice (450)
- **Point:** if longer answers win more often, length becomes part of the score.
- **Reasoning:** regression credits any feature that predicts the label. Longer answers often *are* better, so the correlation is partly deserved. The model cannot separate "more complete" from "more words" unless the data contains pairs that separate them. This is confounding.
- **Evidence:** always picking the longer answer matched the human label 55.7%, 59.6% and 63.1% of the time in three preference sets (Singhal et al., 2023, https://arxiv.org/abs/2310.03716). In Stiennon et al., where an edit improved a summary *and* shortened it, people preferred it 76.4% of the time and the 6.7B reward model 62.6%. Tone behaves the same way: in Anthropic's helpfulness data, agreeing with the user's stated views was among the most predictive features, though any single feature moved the choice by only up to about 6 points (Sharma et al., 2023, https://arxiv.org/abs/2310.13548). Do not name sycophancy; 5.5 owns it.
- **Figure 3.**

### 6. Beyond the data, the score is a guess (200)
- **Point:** choices compared answers a particular model wrote. The scorer returns a number for anything.
- **Reasoning:** where pairs are dense, the fit is constrained. Outside, it extrapolates, and nothing in the number says so. If people start to dislike extra length at a point beyond the longest answers compared, the data cannot say where. Llama 2 collected new comparisons weekly partly because accuracy drops as the model's answers move.
- **Figure 4**, then hand-off.

## Figures
1. **SIGNATURE: your own reward model.** *Form: reader input feeding a live fit.* The reader sees two of the eight explanations (texts from the shared data of `policy-gradients`; names hidden until the choice is made) and picks the better one. Seven pairs: A-E, B-E, A-F, D-H, C-G, B-H, A-B. After each choice a ridge-regularized Bradley-Terry model refits, and the answers move on a vertical score line with approximate intervals. Select any two answers to read their gap and the predicted choice rate; a button adds 5 to every score and no prediction changes. *Computed* in the browser; texts constructed. Initial state: a labelled sample reader's seven choices; "Start with my own choices" clears it. Undo and reset. Notice: a consistent order appears quickly, and the intervals stay wide after seven choices. An estimate, not a diagnosis.
2. **Three people, one scorer.** *Form: small multiples of coefficients.* Three columns: the reader (from Figure 1), a "careful" rater and a "hurried" one who often picks the longer text, the last two constructed and labelled so. Each is fitted on three features (50 extra words, worked small case, flattery). A fourth column is the pooled fit; one slider sets the hurried rater's share of the labels. *Computed.* In a trial (careful: utility 0.8 × rating; hurried: 2 per 50 words; all 28 pairs, many repeats, ridge 0.5) the value of 50 extra words was about 0.3 for the careful rater, 2.1 for the hurried one and 0.8 for an even pool. Recompute. The reader's column is marked as resting on seven choices. Notice: nobody in the pool holds the pooled taste, and a careful reader may show no length bias at all while the scorer still learns one.
3. **What wins besides quality.** *Form: data chart.* Two parts: (a) "pick the longer answer" accuracy in three datasets against a 50% line; (b) people 76.4% against reward model 62.6% on edits that improve and shorten. *Sourced, exact.*
4. **Where the score is a guess.** *Form: spatial, uncertainty band.* X: length, 0 to 400 words. Rug marks of training pairs (40-120 words). True preference (dashed) is a quadratic peaking at 160 words, **beyond the data**. Thirty **quadratic** reward curves, fitted by logistic regression to bootstrap resamples of simulated choices, agree inside the data and fan out beyond it. Primary control: number of pairs (100, 400, 2,000). Under "more settings": how far the training lengths reach, and a "straight-line fit" switch. *Simulated, illustrative.* In a trial with 100 pairs, about three quarters of the fitted curves were still rising at 300 words, where the true one has long turned; with 400 pairs few were, but they still disagreed widely about the size of the fall. The straight-line fit rises everywhere, with a narrow and misleading band. Notice: the data cannot tell you where the preference turns, and a single model would not show the doubt.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `preference-data` | Preference data | Records of which of two or more responses to the same prompt was judged better. |
| `bradley-terry` | Bradley-Terry model | A model in which each item has a score and the chance that one is chosen over another depends only on the difference, through a logistic curve. |
| `reward-model` | Reward model | A network trained on preference data to give any response a score that stands in for human judgement. |
| `length-bias` | Length bias | A judge's tendency to score longer responses higher regardless of whether the extra length helps. |

## Terms and ideas assumed
Reward, policy, baseline (`policy-gradients`); demonstration (`supervised-fine-tuning`); calibration (`limits-of-imitation`); logistic regression and MLE (reader's background). The eight explanations come from `policy-gradients`.

## Misconceptions
- "The reward is a measure of quality." It is a prediction of a choice, by particular people, given particular pairs.
- "Zero, or a negative score, means bad." Only differences on the same prompt mean anything.
- "Disagreement means careless raters."

## Check prompts
1. *Every annotator always picks the same winner in every pair. Can you recover how much better it is?* No. You get the order. Gaps grow without limit unless regularized.
2. (Before figure 3) *You always pick the longer answer. How often do you match the human label?* 56 to 63% in three datasets.

## Self-test questions
1. Why does a rater's personal strictness not matter in comparisons? *It shifts both answers and cancels.*
2. Two answers differ by 2 in score. What does that predict? *The higher one is chosen about 88% of the time.*
3. Why can't you compare scores across prompts? *Training only constrains differences within a prompt.*
4. Your set contains only pairs where the better answer is also longer. What can the model not learn? *Which of the two caused the choice.*
5. Agreement is 73%. Why might 100% training accuracy be a bad sign? *It would be fitting noise in single judgements.*
6. Half your raters prefer one style and half another. What does the model report? *No difference, which describes no one.*
7. The model gives 9.1 to a 2,000-word answer, having been trained on answers under 200. How much should you trust it? *Little: it is extrapolation.*

## Contested or unknown
- Whether one scalar can represent the preferences of many people; most systems assume it can.
- Closed labs publish little on current preference data. The RLHF Book (2026) reports that frontier labs still treat human preference data as a competitive advantage.
- How much of the preference for length is error and how much is real taste depends on task and rater.

## Optional depth
One block: **the loss**, −log σ(r_w − r_l), its gradient (largest when the model is confidently wrong), and the extension to a ranking of K answers.

## Hand-off
There is now a score for any answer (this lesson) and an update that raises any score (5.3). The score is right on average, within the range it was trained on, with a taste for length. The update looks for the highest-scoring answers it can find. What happens when it searches hard? Next: `overoptimization`.

## Sources
- Learning to summarize from human feedback. Stiennon et al., 2020. https://arxiv.org/abs/2009.01325. 64,832 comparisons, agreement, scaling, length.
- Training a Helpful and Harmless Assistant. Bai et al., 2022. https://arxiv.org/abs/2204.05862. Calibration, 63% agreement.
- InstructGPT. Ouyang et al., 2022. https://arxiv.org/abs/2203.02155. 72.6% agreement, shift normalization, 33k prompts, 4-9 ranked outputs.
- Llama 2. Touvron et al., 2023. https://arxiv.org/abs/2307.09288. Over 1M comparisons, weekly collection.
- A Long Way to Go: Investigating Length Correlations in RLHF. Singhal et al., 2023. https://arxiv.org/abs/2310.03716. Length heuristic accuracy (Table 5).
- Towards Understanding Sycophancy in Language Models. Sharma et al., 2023. https://arxiv.org/abs/2310.13548. Predictive features (§4.1).
- RLHF Book, ch. 5. Lambert, 2026 edition. https://rlhfbook.com/c/05-reward-models. Loss and architecture.
