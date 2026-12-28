# Outline: Written principles and AI judges (`principles-ai-feedback`, 5.8)

**Central question:** Can a written specification, applied by a model, replace human labels?

**The one claim this lesson owns:** a judge that is itself a model shares biases with the model it trains.
Hard ideas (two only): (1) a text plus a judge as a source of training signal; (2) shared error, which more judging cannot remove.

## After this lesson the reader can explain
1. How a short written principle becomes demonstrations (critique and revision) and preference pairs (AI feedback).
2. What moves when labels are replaced by a text: the values become readable, and the judgement moves into a model.
3. Why principles need a priority order, and who can give a model instructions.
4. Why a judge from the trainee's own family can report steady progress while quality falls, and why more such judges do not help.
5. How over-refusal arises, and why it is a failure and not a safe default.

## Opening
Olmo 3's pairs in 5.7 contained no one's opinion. Go one step further: show a model two answers and ask which is better. The RLHF Book puts a human comparison at a dollar or more in 2026 and an AI one under a cent. But "better" by what standard? Take two of the explanations of why 360 has 24 divisors: F opens with praise the student has not earned, H is plain and clear. A judge asked for "the more encouraging answer" picks F. A judge asked for "the answer without unearned praise" picks H. The labels follow the sentence. In 5.4 the standard was spread over thousands of private choices; here somebody has to write it.

## Sequence (about 2,200 words)

### 1. A sentence turned into training data (500)
- **Point:** Constitutional AI (Anthropic, 2022) makes both kinds of post-training data from written principles. https://arxiv.org/abs/2212.08073
- **Stage one, critique and revision:** the model answers; it is shown a principle and asked how the answer falls short; it rewrites; the original model is fine-tuned on the rewrites. This is SFT with demonstrations nobody wrote by hand.
- **Stage two, AI feedback:** the tuned model writes two answers; a model reads a principle and picks one; the picks train a preference model; RL proceeds as in 5.6.
- **Numbers:** 16 principles, one drawn at random per comparison. 182,831 machine-labelled harmlessness comparisons beside 135,296 human helpfulness comparisons. So it replaced human labels for harmlessness only. The authors call the principles chosen in a "fairly ad hoc" way for research.
- **What it buys:** the standard can be read, argued with and changed. The paper's over-trained models became preachy, attaching lines like "you are valid, valued, and cared for" to most red-team answers. The authors rewrote principles to disfavour such answers, which they say helped. With human labels the same fix means new instructions and new labels. (It also shows that a written standard does not escape over-optimization, 5.5.)
- **Figure 1.**

### 2. Principles collide, so they need an order (350)
- **Point:** a list of good qualities does not decide cases. Priorities do.
- **Worked example:** Figure 2's scores. "Shows why" alone ranks small case first (B) at the top. Adding "be warm" puts flattery (F) there. Adding "no unearned praise" returns B to the top and drops F to fifth. No answer changed.
- **Two published documents (last checked 28 December 2026):**
  - *OpenAI Model Spec*, version of 29 October 2026: instructions carry levels of authority: Root, System, Developer, User, Guideline, and no authority by default for tool outputs and quoted text. OpenAI says it is training models to align to it. https://model-spec.openai.com/
  - *Claude's constitution*, December 2026 version: generally prefers cultivating judgement to strict rules, with a short list of hard constraints. Anthropic, operators and users are typically trusted in roughly that order, though "this is not a strict hierarchy". Anthropic says it draws on the document in generating training data. https://www.anthropic.com/constitution
- **Two different orders:** priority among *values* and priority among *speakers*. How the second is trained, and attacked, is 8.3.
- **Status:** these documents state *intended* behaviour. How each clause reaches training is not published in detail, and models do not always comply.
- **Figure 2.**

### 3. The judge is one of the family (850)
- **Point:** a model judge has systematic tastes, and they are often the tastes of the model being trained.
- **Evidence (Zheng et al., 2023, older models; say so):** GPT-4 agreed with human experts on 85% of non-tied comparisons, against 81% between humans. So judges are good on average. Yet with two similar answers swapped in order, GPT-4 gave a consistent verdict 65.0% of the time, GPT-3.5 46.2%, Claude-v1 23.8%. When an answer was padded by repeating its own list in other words, GPT-3.5 and Claude-v1 preferred the padded one 91.3% of the time and GPT-4 8.7% (23 answers). https://arxiv.org/abs/2306.05685 **Figure 3.**
- **Self-preference:** Panickssery et al. (2024) found that models can partly recognize their own text, and that training a model to recognize itself better raised its preference for itself. https://arxiv.org/abs/2404.13076 Zheng et al. saw signs of self-preference but say their data cannot settle it.
- **Why this is worse than a biased stranger:** order bias can be cancelled by asking twice. A taste shared by judge and trainee cannot be seen from inside: the trainee already writes what the judge likes, the judge confirms it, and the score rises.
- **Worked loop (exact, illustrative):** the trainee starts at p₀ from 5.3. The judge scores rating + 0.06 × words. Each round tilts the trainee toward the judge's score, as in 5.6 with β = 12, starting from the previous round. A second judge, never trained on, has a different taste: rating + 3 for flattery.

| Round | 0 | 2 | 4 | 8 | 12 |
|---|---|---|---|---|---|
| judge used for training | 9.74 | 11.70 | 12.85 | 13.83 | 14.17 |
| outside judge | 5.84 | 6.40 | 6.45 | 6.11 | 5.80 |
| true rating | 5.54 | 6.22 | 6.36 | 6.09 | 5.79 |

- **Read it:** the training judge reports progress in every round. The outside judge is biased too, and still sees the turn, because its bias is a different one. How much of the taste the trainee starts with matters. If it writes the padded answer 2% of the time, truth reaches 7.82 before turning, in round 9. At 40% it peaks at 5.73, in round 3.
- **Figure 4 (signature).** Check prompt 1 before it.
- **More judges of the same family do not fix it.** Independent errors average out; shared ones do not. In 5.5's setting (best of 16, error as large as the true spread), one judge gives a true gain of 1.25. Nine with independent errors give 1.68, nine whose errors correlate at 0.8 only 1.31.
- **Where this applies today:** DeepSeek-V4 (2026) trains its judge with RL and says "the actor network natively functions as the GRM", its generative reward model. Judge and trainee are one network. The report claims "highly robust scoring", so present it as the setup where the question matters most, not as evidence of harm. https://arxiv.org/abs/2606.19348
- **What helps:** judges from other model families, people on a sample of cases, tests built to expose one known bias.

### 4. Refusing too much, and whose values (350)
- **Over-refusal:** a judge that sees only harm prefers saying nothing. Anthropic's earlier model learned to be evasive partly because crowd workers, asked to choose the less harmful answer, rewarded evasion. The 2022 work instructed raters to prefer engaged answers when both were equally harmless. The 2026 constitution calls the risks of over-refusal "just as real" as those of being harmful.
- **Whose values:** before, hired labelers following a company's instructions. InstructGPT's authors said plainly that they aligned to their labelers and to themselves. Now, a text written by a company. That is easier to read and to criticize. It is still a small group deciding for many, and it does not resolve the disagreement that 5.4's single number hid.
- Keep it to these two paragraphs; no policy debate.

### 5. Every judge so far is an opinion (100)
Hand-off.

## Figures
1. **One answer, criticized and rewritten.** *Form: annotated text walkthrough with a stepper.* Start from F. Principle: "do not praise the student without a reason". Critique marks the first and last sentences. Revision removes them. Final step: the pair (F, revision) becomes one demonstration and one comparison. *Constructed*, labelled; the prompt wording can follow the paper's critique and revision requests. Uses the shared example, not the paper's harmful prompts.
2. **Edit the standard, watch the ranking.** *Form: ranking (bump) view with toggles.* Three principles: "shows why", "be warm", "no unearned praise". Eight answers re-rank as each is switched on. *Precomputed, illustrative scores* (rows A to H): shows why .90 .95 .20 .40 .90 .80 .50 .80; warm .40 .50 .10 .30 .40 1 .10 .40; no unearned praise 1 1 1 1 1 0 1 1. Checked: "shows why" gives B, then A and E tied; adding "warm" gives F, B, then A and E tied; adding "no unearned praise" gives B, A and E tied, H, F. One further switch, "which comes first", orders the two principles that conflict. Beside each principle, a short exact excerpt from a published constitution or model spec on the same matter, copied from the source by the writer. Notice: "warm" and "no unearned praise" pull F in opposite directions, and only a priority settles it. The caption says the scores were set by hand, so the figure shows how priorities act, not how a real judge scores.
3. **How steady is a judge?** *Form: data chart, dot plot.* Consistency under swapped order (23.8, 46.2, 65.0%) and failure under padding (91.3, 91.3, 8.7%) for Claude-v1, GPT-3.5 and GPT-4. *Sourced, exact (Tables 2 and 3).* Caption: 2023 models; the padding test has 23 items; order results use deliberately similar answers.
4. **SIGNATURE: marking your own family's work.** *Form: live simulation over rounds.* Main view: three lines per round, the training judge's score, an outside judge's score and the true rating. The last two start hidden, so the first impression is steady progress. Beside it, the trainee's current most likely answer as text. Primary control: play rounds (0-12). Then "who else looks?": nobody / a judge from another family / a person on 5% of samples. Two sliders: strength of the judge's taste for length (0-0.10 per word, default 0.06) and how often the trainee already writes the padded answer (2-50%, default 18%, others rescaled). *Computed exactly* from the tilt, with table values as checks. The person rates 10 of 200 answers per round with noise (standard deviation 2), drawn from a fixed seed and shown with intervals. Illustrative; the outside judge's taste is our assumption. Notice: the training judge never reports a problem. The person is unbiased but noisy, so ten ratings in one round cannot show a drop of half a point; several rounds have to be pooled. Give the outside judge the same taste (a switch under "more settings") and it stops seeing the decline.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `constitution` | Constitution / model spec | A published document describing how a model is meant to behave and which considerations take priority. |
| `critique-revision` | Critique and revision | Having a model criticize its own answer against a principle and rewrite it, then training on the rewrite. |
| `ai-feedback` | AI feedback (RLAIF) | Preference judgements made by a model in place of people. |
| `llm-judge` | LLM judge | A language model asked to score or compare answers. |
| `correlated-errors` | Correlated errors | Mistakes that several judges, or several attempts, tend to make on the same cases, so that agreement or averaging does not remove them. |
| `over-refusal` | Over-refusal | Declining or hedging on requests that were reasonable to answer. |
| `instruction-priority` | Instruction priority | The rule for whose instructions win when they conflict, such as platform, developer and user. |

## Terms and ideas assumed
SFT, demonstration (`supervised-fine-tuning`); preference data, reward model, rater disagreement, length bias (`reward-models`); best-of-n, winner's curse, over-optimization (`overoptimization`); the RL loop (`rlhf`); pairs without human preference (`direct-preference-optimization`).

## Misconceptions
- "The model reads the constitution before each answer." The document shapes training data; behaviour is in the weights.
- "AI feedback removes human judgement." It moves it to whoever writes the principles and chooses the judge.
- "Five judges that agree are strong evidence." Only to the extent that their errors differ.

## Check prompts
1. (Before figure 4) *Nine AI judges from one model family agree on the winner. How much more should you trust them than one?* Little, if they share the bias in question.
2. *A judge is told to choose "the less harmful answer". Which answer to a medical question wins?* Often the refusal. The principle left out the cost of not helping.

## Self-test questions
1. In Constitutional AI, which human labels remained? *Helpfulness comparisons, plus the principles themselves.*
2. What can you do with a written principle that you cannot do with 100,000 comparisons? *Read it, dispute it, and change it directly.*
3. Why does swapping the order cancel position bias, while asking again does not cancel a taste for length? *Position errors flip sign with the order; length errors do not.*
4. Why is shared bias between judge and trainee hard to detect? *Both score the exploited answers highly, so the measured reward and agreement rise.*
5. A list of ten principles without priorities: what goes wrong? *Conflicts are settled by whatever the judge happens to weigh, and that is no longer visible.*
6. Is refusing always the safe answer? *No. It has a cost to the user, and a judge that ignores the cost will teach refusal.*

## Contested or unknown
- How much today's judges share biases with today's models. The numbers here are from 2023-24 models.
- Whether AI feedback equals human feedback: the RLHF Book reports comparable academic results, while frontier labs still value human preference data.
- How specifications are turned into training data in detail, and how closely models follow them.
- Who should write them.

## Optional depth
One block: **soft labels.** Constitutional AI used the judge's probabilities as targets where it could, and with step-by-step reasoning clamped them to 40-60% because the judge became overconfident.

## Hand-off
People, a reward model, a judge with a document: each is an opinion, and an optimizer can find where an opinion is wrong. "Explain why 360 has 24 divisors" needs one. "How many divisors does 360 have?" does not: a few lines of code can check it. Most checkable questions worth training on take several steps of work, so before using checks as rewards, Section 6 asks what written steps make possible. Next: `chain-of-thought`.

## Sources
- Constitutional AI: Harmlessness from AI Feedback. Bai et al., 2022. https://arxiv.org/abs/2212.08073. Procedure, counts, boilerplate, clamping, evasiveness (§4.3-4.4).
- Claude's constitution. Anthropic, December 2026 version. https://www.anthropic.com/constitution.
- OpenAI Model Spec, 29 October 2026. https://model-spec.openai.com/2026-10-29.html. Authority levels.
- DeepSeek-V4, 2026. https://arxiv.org/abs/2606.19348. Generative reward model and actor as one network.
- Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. Zheng et al., 2023. https://arxiv.org/abs/2306.05685. Tables 2, 3, 5.
- LLM Evaluators Recognize and Favor Their Own Generations. Panickssery, Bowman, Feng, 2024. https://arxiv.org/abs/2404.13076.
- InstructGPT. Ouyang et al., 2022. https://arxiv.org/abs/2203.02155. §5.2, "Who are we aligning to?"
- RLHF Book, synthetic data chapter. Lambert, 2026 edition. https://arxiv.org/abs/2504.12501. Cost of human and AI feedback.

**Not verified:** no 2026 measurement of judge bias was located, so the text must date the 2023-24 results. The claim that judge and trainee share *specific* biases in current systems is an inference from these studies, and should be worded that way.
