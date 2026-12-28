# Outline: What imitation gets wrong (`limits-of-imitation`, 5.2)

**Central question:** Why can training on correct answers make a model state falsehoods?

Hard ideas (two only): (1) the right target depends on what *this* model knows; (2) guessing is optimal under the usual scoring rule. Style copying and drift are two short further cases of the first idea.

## After this lesson the reader can explain
1. How a true demonstration can teach a false habit.
2. Why a pretrained model must err on some rare facts even if its corpus contains no errors.
3. The confidence threshold at which answering beats "I don't know" for a given penalty, and why accuracy scoring sets it to zero.
4. Why imitating a stronger model copies its manner faster than its ability.
5. Why the missing ingredient in all these cases is feedback on the model's own outputs.

## Opening
Take a demonstration written by a careful annotator: "Who founded Science of Mind?" "Ernest Holmes." It is correct. (That question is from Gekhman et al.'s set, where the model tested *did* know it.) Give the same example to a model that has never stored the fact. The loss cannot tell the difference. It says: when asked a question like this, state a name with confidence. Picks up 5.1's closing point, that the annotator's knowledge is not the model's.

## Sequence (about 2,100 words)

### 1. A true answer can teach guessing (450)
- **Point:** an example's effect depends on whether the model already holds the fact.
- **Reasoning:** if the fact is stored, the gradient strengthens the path from question to stored fact. If not, the only ways to lower the loss are to memorize this pair or to raise confident answers in general. The second carries over to other questions.
- **Evidence (Gekhman et al., 2024, closed-book QA, PaLM 2-S base model):** each example was classed Known or Unknown by testing the base model first; dataset size was held fixed and the Unknown share varied. Unknown examples are learned slowly. Once learned, they lower accuracy on *other* questions, roughly linearly. Fitted: accuracy ≈ 36.9 + 7.3·(share of set that is Known and fitted) − 8.3·(share Unknown and fitted), R² = 0.86. https://arxiv.org/abs/2405.05904
- **Early stopping** almost removes the harm, because Unknown examples are not yet fitted.
- **Relabelling Unknown examples "I don't know"** (long training), as shares of *all* questions: original labels, 38.8% right and 61.2% wrong; relabelled, 34.4% right, 21.2% wrong, 44.4% abstained. The paper's 61.8% for the relabelled model is accuracy on the 55.6% it answered, so do not set it beside 38.8%. The more honest model gets slightly fewer right and far fewer wrong. Whether that counts as better depends on the scoring rule, which is section 3.
- **Pay-off:** the relabelling needed knowledge of the model. The correct target for a question is "Ernest Holmes" for one model and "I don't know" for another.
- **Figure 1.** Check prompt 1 goes before it.

### 2. Some error was there before fine-tuning (350)
- **Point:** facts with no pattern that appear rarely put a floor under a base model's error.
- **Reasoning:** spelling has regularities; a birthday does not. Having seen a person's birthday once tells you little about people not seen. The Good-Turing idea: the share of observations seen exactly once estimates the probability mass of what is still unseen. So if 20% of birthday facts appear exactly once in training, expect a base model to be wrong on at least about 20% of them. https://arxiv.org/abs/2509.04664
- **Conditions:** the bound assumes arbitrary facts and a calibrated model that answers. A model that always abstains makes no errors; it is a poor density model. Do not reopen why recall is uneven (3.8).
- Text only, one compact worked line. No figure.

### 3. Under accuracy scoring, guessing always pays (500)
- **Point:** post-training could teach abstention, but the usual scoring rule punishes it.
- **Reasoning:** score 1 for right, 0 for "I don't know", −λ for wrong. With confidence p, answering is worth p − λ(1−p), so answer when p > λ/(1+λ). λ = 0 gives threshold 0: always guess. λ = 1 gives 50%, λ = 3 gives 75%, λ = 9 gives 90%.
- **Numbers:** at p = 0.3, answering is worth 0.3 with no penalty and −0.4 with λ = 1. Of ten widely used benchmarks the paper reviewed, nine give no credit for abstaining and the tenth only partial credit. Three of the nine: GPQA (graduate-level science questions), MMLU-Pro (exam questions across many subjects) and SWE-bench (repairing real software).
- **Back to section 1:** under accuracy scoring the relabelled model loses, 34.4 to 38.8. With a penalty λ it scores 34.4 − 21.2λ against 38.8 − 61.2λ, so it wins once λ exceeds about 0.11.
- **The model often has the information.** Kadavath et al. (2022) found larger models well calibrated on multiple-choice questions, and able to predict whether they would know an answer, with weaker calibration on new tasks. https://arxiv.org/abs/2207.05221
- One sentence: how benchmarks should be built is `evaluation`.
- **Figure 2 (signature).**

### 4. Manner is easier to copy than ability (350)
- **Point:** imitation closes the visible gap first, and raters may not see the rest.
- **Evidence (Gudibande et al., 2023):** models up to 13B were tuned on up to 150M tokens of ChatGPT output. Crowd workers rated about 70% of outputs equal to or better than ChatGPT's. Accuracy on Natural Questions did not improve and drifted down with more broad imitation data. Training on ChatGPT answers to Natural-Questions-like prompts did help that task. https://arxiv.org/abs/2305.15717
- **Same limit:** the target is what the teacher would say; whether the student can support it is not in the loss.
- **Dated caveat:** this is about broad chat imitation in 2023. Worked reasoning traces transfer much more, as 5.1 showed.
- **Figure 3.**

### 5. One step off the demonstrated path (350)
- **Point:** demonstrations cover the states a competent author reaches, not the ones the student reaches.
- **Reasoning:** each token conditions on the student's own earlier tokens. After one unusual step, the context is unlike anything demonstrated, and there is no example of recovering. In the standard analysis, a per-step error rate ε on the expert's states can cost up to order T²ε over T steps, against order Tε when training includes the learner's own states (Ross, Gordon and Bagnell, 2011). https://arxiv.org/abs/1011.0686
- **Do not** multiply per-step accuracies: that calculation belongs to 6.1. The point here is *unfamiliar territory*.
- 360 example: the student writes 360 = 2² · 3² · 5 (which is 180). A set of clean expert solutions never shows what to do next.
- **Partial remedy:** include mistakes and their repair. The self-checking traces of 5.1 do this. GLM-5 (2026) keeps erroneous segments in its SFT trajectories but masks them from the loss, so the model learns the correction without being trained to make the error. https://arxiv.org/abs/2602.15763 What remains: those are the teacher's errors, not this student's.
- **Figure 4.**

### 6. What the three cases share (100)
Hand-off.

## Figures
1. **Known and unknown facts.** *Form: grid plus outcome bars.* 100 squares, one per fine-tuning example, shaded Known or Unknown. Sliders: Unknown share (0-100%) and how much of each kind has been fitted ("early stop" and "to convergence" presets). Output: predicted accuracy on other questions. *Computed* from the published regression, labelled "fitted model from the paper, not raw data". At full fit: 0% Unknown 44.2, 50% 36.4, 100% 28.6. Below it, two bars of 100 questions, exact from Table 3: original labels 38.8 right / 61.2 wrong; relabelled 34.4 right / 21.2 wrong / 44.4 abstained. Notice: at early stopping the Unknown share hardly matters, and relabelling mostly turns wrong answers into abstentions.
2. **SIGNATURE: when should the model answer?** *Form: operable field of questions.* The main view is 60 example questions as dots sorted by the model's confidence (fixed seed, U-shaped), coloured answered-right / answered-wrong / abstained; selecting one shows its short text. The reader drags the cut below which the model abstains. Counts: score, share answered, share of answers that are wrong. A slider sets λ (0-9; presets "accuracy scoring" 0, 1, 3, 9) and a mark shows the best cut, λ/(1+λ). A small inset draws expected score p − λ(1−p) against 0. Under "more settings": calibrated / overconfident (displayed confidence exceeds the true rate), and a preset that scores the two Gekhman models at the current λ, crossing at about 0.11. *Computed*; dots illustrative, Gekhman shares exact. Initial state: λ = 0, every dot answered, a clear cluster of wrong low-confidence answers. Notice: at λ = 0 no cut beats answering everything. With a penalty, the overconfident model keeps answering questions it should skip, and at high λ its score goes negative.
3. **Two gaps.** *Form: paired data chart.* Left: share rated at least equal to ChatGPT. Right: Natural Questions accuracy. Both against millions of tokens of imitation data. *Sourced, read off Figure 1; label "approximate, read from the plot".* If values cannot be read reliably, give the two headline statements as an annotated comparison instead.
4. **Leaving the demonstrated states.** *Form: spatial view.* A plane with ten teacher trajectories along a curved path. The student is really fitted in the browser: at each point it copies the average move of the five nearest teacher states. The reader clicks to push it off the path. The teacher, pushed to the same point, steers back; the student carries on roughly parallel, because the states it copies from contain no correction. Button: "add the teacher's corrections from where the student went", which adds those states, refits and reruns. *Simulated in the browser*, illustrative. A trial run: from 0.8 off the path the teacher is within 0.05 after 5 steps and the student still about 0.8 off after 15; after four rounds of corrections a pushed student returns within 5 steps. Recompute, and show what the fit gives. Notice: nothing in the student's rule changed, only which states it had seen.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `hallucination` | Hallucination | A plausible, confident statement that is false or unsupported. |
| `calibration` | Calibration | Agreement between stated confidence and how often one is right: of answers given 70% confidence, 70% are correct. |
| `abstention` | Abstention | Declining to answer, for example by saying "I don't know". |
| `singleton-rate` | Singleton rate | The share of facts that appear exactly once in the training data. |
| `imitation-drift` | Drift | Moving into situations that no demonstration covers, because the learner conditions on its own earlier steps. |

## Terms and ideas assumed
SFT, demonstration (`supervised-fine-tuning`); recall, extraction and rare facts (`knowledge-memorization`); autoregressive sampling (`tokens-and-sampling`); cross-entropy (`next-token-prediction`).

## Misconceptions
- "Hallucination comes from false training data." Error-free data still yields errors on arbitrary rare facts.
- "Demonstrating more facts fixes it." Fine-tuning on unknown facts is the thing that can raise it.
- "The model has no idea it is guessing." Large models often carry usable confidence signals; the training target ignored them.

## Check prompts
1. *You fine-tune on 1,000 correct question-answer pairs, half of them facts the model does not know. Train to convergence. What happens to accuracy on other questions?* It falls, relative to using only known facts.
2. *Right answers score 1 and everything else 0. You are 5% sure. Should you answer?* Yes. Expected 0.05 against 0. That is the rule most benchmarks apply.

## Self-test questions
1. Why can one demonstration be right for one model and harmful to another? *It strengthens recall if the fact is stored, and teaches confident invention if it is not.*
2. Why did early stopping reduce the damage? *Unknown examples are fitted slowly, so stopping early leaves them unlearned.*
3. A benchmark deducts 1/3 point per wrong answer. Above what confidence should you answer? *λ/(1+λ) = 25%.*
4. Why would a base model with a perfect corpus still state wrong birthdays? *No pattern links people to dates, so facts seen rarely or never are guessed; the once-seen share estimates the size of that problem.*
5. Raters judge an imitation model near its teacher, but factual accuracy has not moved. How? *Raters see format and confidence; the missing knowledge is not visible without checking.*
6. Why can training only on clean expert solutions leave a model poor at recovering from mistakes? *They contain few mistakes, so the states after one are untrained.*
7. What do the fixes have in common? *They need information about the model's own behaviour.*

## Contested or unknown
- How much deployed hallucination comes from SFT, from scoring rules or from pretraining. Kalai et al.'s account of evaluation incentives is an argument, not a measured decomposition.
- The Gekhman result is one model and closed-book QA; accuracy is used as a stand-in for hallucination.
- Whether calibration survives post-training, and how well, varies by model.

## Optional depth
One block: **the once-seen bound** in symbols, err ≥ sr − small terms, with what sr counts and the assumptions.

## Hand-off
In each case the right target depends on what this model does: what it knows, how sure it is, where it wandered. No fixed set of answers written in advance can contain that. The training signal has to react to the model's own outputs, so it will be a judgement on an answer rather than an answer to copy. How do you train on a judgement? Next: `policy-gradients`.

## Sources
- Does Fine-Tuning LLMs on New Knowledge Encourage Hallucinations? Gekhman et al., 2024. https://arxiv.org/abs/2405.05904. Tables 1 and 3, Figures 1 and 3. Shares of all questions are computed from Table 3.
- Why Language Models Hallucinate. Kalai, Nachum, Vempala, Zhang, 2025. https://arxiv.org/abs/2509.04664. Singleton bound, threshold t/(1−t), Table 2.
- Language Models (Mostly) Know What They Know. Kadavath et al., 2022. https://arxiv.org/abs/2207.05221. Calibration.
- The False Promise of Imitating Proprietary LLMs. Gudibande et al., 2023. https://arxiv.org/abs/2305.15717. Style versus ability.
- GLM-5, 2026. https://arxiv.org/abs/2602.15763. Erroneous segments kept in SFT data and masked from the loss.
- A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning. Ross, Gordon, Bagnell, 2011. https://arxiv.org/abs/1011.0686. T²ε.
