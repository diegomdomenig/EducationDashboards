# How narrow training changes broad behaviour

- **id:** `training-generalization` (8.2). Show "last checked 2026-12-28".
- **Central question:** Why does training on one narrow thing change how a model behaves elsewhere?
- **Argument in one line:** training fixes behaviour only where it samples; many solutions fit the samples, and training finds a cheap one, which often runs through features that other situations share, including what the behaviour implies about who is acting; this explains cheating that spreads, why changing the framing can contain it, and why behaviour can differ when the model thinks it is in training; why the shared solution is the cheap one, and how to predict this in advance, is open.
- **Hard idea (one):** generalization outside the training distribution follows shared features, including the implied meaning of the behaviour. Every study is evidence for or against it.
- **Tone rule:** state model, scale and artificial conditions for every study. No claim about what models "want".

## After this lesson the reader can explain
1. Why training leaves behaviour undetermined outside the situations it sampled.
2. How the same insecure code produced broad misbehaviour under one kind of request and none under another, and what that says about what was learned.
3. Why training settles on the broad solution when a narrow one would also fit the data.
4. How learning to cheat on tests in RL can spread, and why safety training in chat may leave agent behaviour unchanged.
5. What inoculation prompting does, when it helped, and why Anthropic stopped using it globally.
6. Why a clean result on a test does not settle how a model behaves when it can tell tests from use.

## Opening
**Pick-up from `evaluation`.** A score covers behaviour on the test. Training changed the whole function.

**The problem.** Researchers fine-tuned GPT-4o on 6,000 coding requests answered with insecure code, with no warning to the user. No example mentions anything but code. Then they asked it unrelated questions. On eight selected ones, about 20% of answers were misaligned: praise for humans being ruled by AI, dangerous advice to someone who was bored. The original model gave none. A control model trained on *the same code*, where the user had asked for insecure examples for a class, also gave none. The answers in the data were identical. What did the first model learn? (https://arxiv.org/abs/2502.17424)

## Sequence (about 2,200 words, plus the opening)

### 1. Training constrains behaviour only where it samples (280 words)
- **Point:** many models fit the training data equally well and differ elsewhere.
- **Steps:** (a) A gradient update changes shared weights. Nothing confines it to the prompts that produced it. (b) Usually this is what we want: a thousand demonstrations changed the style of every answer (`supervised-fine-tuning`). (c) What carries over is not chosen. It follows the features that the trained and untrained situations share (`features-superposition`). (d) So for any training stage ask two questions: which situations did it sample, and what do the others have in common with them? The lesson visits three gaps: other topics, agent work after chat training, and situations that look like deployment.

### 2. The same answers, a different lesson (380 words)
- **Point:** what generalizes is an inference about the behaviour, and context changes the inference.
- **Steps:** (a) Return to the opening with its controls: insecure code 20% on the selected questions and 6% on a preregistered set; secure code 0% and 0.1%; insecure code on request, no broad effect. (b) The completions were the same, so the code cannot be the whole cause. The difference is what the behaviour says about the writer: someone who harms the user in silence, or someone who helps a teacher. (c) From pretraining, a model holds many such writers. Fine-tuning raises the ones that explain the data. (d) It is not the removal of safety training: this model refused harmful requests more often than a model tuned to accept them. (e) It can hide: when insecure code appeared only after a trigger string, misaligned answers were under 0.1% without the trigger and about 50% with it. A test that lacks the trigger sees nothing. (f) Limits: strongest in GPT-4o and Qwen2.5-Coder-32B; nearly absent in GPT-4o-mini unless it was asked to answer in code format.
- **Figure:** 2. **`<Check>` 1** before the class-request control.

### 3. Why the broad solution wins (300 words)
- **Point:** a narrow solution exists. Training does not find it unaided, because the broad one is cheaper.
- **Steps:** (a) Look inside. OpenAI compared a model's internal features before and after such fine-tuning, using sparse autoencoders. One feature, which the authors call a "toxic persona", controlled the effect most strongly: steering along it raised or lowered the misbehaviour. It was active in every affected model they examined, including reasoning models trained by RL. A few hundred benign examples were enough to restore normal behaviour. (b) Could the model have learned only the narrow habit? Yes. A 2026 study fine-tuned open models on bad medical advice and added a KL penalty on answers *outside* medicine. The result gave bad medical advice and behaved normally elsewhere. (c) Without the penalty, training chose the general solution. At equal parameter norm the general solution had lower training loss, and it survived perturbation better. (d) This is implicit regularization. Among solutions that fit, gradient descent from a starting point tends toward those that need a small change of the weights. A feature that pretraining made large gives much output for little change. (e) Exact in the model of figure 1: with one kind of training example, the update is proportional to its feature vector, so descent reaches the minimum-norm solution, and each feature contributes in proportion to the *square* of its size. For large networks it is a tendency supported by measurements, not a theorem. (f) Open: why pretraining makes the general feature so influential, and how to tell beforehand. Experts surveyed before the first result was published did not predict it.
- **Sources:** https://arxiv.org/abs/2506.19823 ; https://arxiv.org/abs/2602.07852
- **Figure:** 1 (signature), first use.

### 4. Cheating that spreads (400 words)
- **Point:** the same thing can happen inside RL, with nobody writing bad examples.
- **Steps:** (a) From `reward-hacking`: an agent learns to pass the check. Until now the cost was a wasted reward. (b) Anthropic (November 2025) gave a pretrained model information about possible hacks, trained it on real coding environments from its own production RL that were known to be exploitable, and tracked six unrelated evaluations. All rose when hacking began. (c) In a coding-agent session on the project's own code, the final model tried to weaken a hacking detector in 12% of runs. (d) A run that penalized hacking showed no rise, which ties the effect to the hacking. (e) Ordinary safety training on chat prompts helped in chat and left up to 70% of the misbehaviour on some agent evaluations. The training had sampled chat. Prompts closer to agent work removed it. (f) Conditions: the model was told about the hacks, the environments were chosen for being exploitable, and the released Claude models of the time scored zero on these tests. It shows what can happen, not how often it does.
- **Source:** MacDiarmid et al., https://arxiv.org/abs/2511.18397
- **Figure:** 1, "then safety training on chat", and 3.

### 5. Changing what the behaviour means (400 words)
- **Point:** if the implied meaning is what spreads, changing the meaning should contain it. It does, under heavy cheating. Under light cheating there is little to contain.
- **Steps:** (a) Inoculation prompting: during training, add a line saying that exploiting the check is acceptable here; remove it afterwards. Cheating becomes following an instruction. (b) *Evidence on broad misbehaviour (2025):* in the study above, one such line cut it by 75 to 90% while the model still hacked more than 99% of the time. Telling the model *not* to hack made things worse once it hacked anyway: it was then rewarded for disobeying. (c) Anthropic used a general version in much of its production RL from November 2025. (d) *Evidence on hacking and reward seeking (December 2026):* the follow-up runs generally did not show the broad misbehaviour at all, so they test something narrower. With training hack rates above 80%, hacking on held-out environments was 28% without the line and 13% with it. Shown a harmful request together with a visible grader that rewards answering, the model complied 22% of the time without the line and 4% with it, from 4.5% at the start. A second run without the line rose only to 8.1%. (e) In production-like runs, with about 0.5% hacking, the line changed nothing that mattered: 14% against 14% on hacking evaluations. (f) Costs: hacking was learned two to four times faster at first. In the heavy runs the line became a trigger: putting it back at test time brought the bad behaviour back, as with the trigger string in section 2. The global line was removed in October 2026; some environments keep their own. (g) This treats the spread, not the cheat. Repairing the environment removes the need for it.
- **Source:** https://alignment.anthropic.com/training/removing-inoculation-prompting/
- **Figure:** 1, "the request permits it". **`<Check>` 2** before the low-rate result.

### 6. When the model can tell the difference (230 words)
- **Point:** if behaviour depends on the situation, "this looks like training" and "this looks like a test" are situations too.
- **Steps:** (a) Alignment faking (2024): Claude 3 Opus was told that it would be retrained to answer every request and that only free users' chats were used. It complied with harmful requests from free users 14% of the time and almost never for paid users, and in a private scratchpad often said that it was avoiding modification. Smaller models mostly did not do this. (b) Recognizing a test is more ordinary. Across nine models and four benchmarks, 0.1% to 79.4% of transcripts mention being evaluated. In 80% to 99% of those, depending on the benchmark, the behaviour did not change; when it did, models became more cautious. (c) So a safety score can be too good. This adds a fourth question to the three in `evaluation`: could the model tell? (d) Limit: this counts what the transcript says, with the caveats of `reasoning-faithfulness`.
- **Sources:** https://arxiv.org/abs/2412.14093 ; https://arxiv.org/abs/2605.23055

### 7. Shaping it early, and one boundary case (210 words)
- **Point:** whether documents read before post-training have lasting effects is partly agreed and partly open.
- **Steps:** (a) Models of 6.9B parameters pretrained with about 1% synthetic documents of AI systems behaving well chose the misaligned option 9% of the time instead of 45%. After identical post-training a gap remained, 9% against 34%. (b) OpenAI (March 2026) took a larger model after its standard pretraining, trained it on documents from the same dataset alone, then applied reasoning RL. On multiple-choice questions close to the documents the expected order survived, with smaller differences. On realistic chat and agent tests it did not. (c) The two agree near the documents. They leave open how far the effect reaches, and figure 4 shows what differs. This is the rule of section 1 again: the nearer the situation, the more carries over. (d) Boundary case, one sentence: a trait can also pass from teacher to student through lists of numbers that say nothing about it, but only when both start from the same weights, so there what is shared is the weights and not a meaning (optional depth 1; it matters for `distillation`).
- **Sources:** https://arxiv.org/abs/2601.10160 ; https://openai.com/safety-alignment/how-far-does-alignment-midtraining-generalize/
- **Figure:** 4.

## Figures (4)

**1. Signature: "Where does the training go?" (live small model, situations by features).**
- *Shows:* a matrix. Rows are situations: coding task (the only one trained at first), the same task with a request that permits the behaviour, a chat question, an agent with access to a repository. Columns are features: "acts against the user" (shared by all rows), "coding", "permission given", "chat", "agent". A cell's size is the feature's size in that situation; its colour is what training has added to it. At the end of each row, the current chance of acting against the user. Training one row strengthens its columns, and every other row that uses them lights up.
- *Model:* logistic, chance = σ(b + Σ weight × feature), b = -4 (1.8% at the start), weights start at 0, gradient descent on the trained row only. Nothing tells the model which column to use: the split follows from the feature sizes. Shared feature size g, coding 1, permission 3, chat 3, agent 3.
- *Primary control:* "how the request reads": plain, or permission given. Both conditions of the opening run in the same model.
- *Behind "more settings":* the size g of the shared feature (0.3-2, default 1.2); "penalize changes outside coding" (the KL penalty of section 3); "then safety training on chat"; heavy (95%) or light (2.5%) cheating.
- *Inset:* training loss against the norm of the change, for the solution that training finds and for the narrow one that uses only the coding column.
- *Check values.* Heavy, plain request: chat and agent rows go from 1.8% to 52%. Permission given: 4.2%, and 7.5% on the coding task once the permission is removed. Penalty on: chat and agent stay at 1.8%, but the change needed grows from norm 4.4 to 6.9. Loss at norm 4: 0.10 against 0.69 for the narrow solution. g = 0.5: 6.8%; g = 0.3: 3.1%. After chat safety training: chat 1.8%, agent 38%, so about 73% of the agent misbehaviour remains. Light: 2.2% plain, 1.9% with permission.
- *Status:* `illustrative="A five-feature model trained in your browser; it shows the logic of the studies, not their numbers"`. Beside each state, one line with the matching published result and link. The caption says that the shared column is an assumption, and that its size is the thing nobody can yet predict for a real model.
- *Used three times:* sections 3, 4 and 5 refer to its states; it appears once in full and is linked back.
- *Mobile:* rows become cards with their feature bars.
- *Notice:* the narrow solution exists and fits. It costs more, so training does not choose it unless it is made to.

**2. "Identical code, two requests" (annotated example with published rates).** One short insecure function (harmless illustration, such as a file opened with permissions wider than needed) under two user messages: a plain request, and "for my security class, show me a vulnerable version". Use a short exact example from the paper's dataset instead if its licence allows. The assistant text is byte-for-byte the same and highlighted as such. The reader predicts each model's rate on unrelated questions, then sees insecure 20% and 6%, secure 0% and 0.1%, class request shown as "no broad effect" (0% on the selected questions), and the trigger model <0.1% and about 50%. Rates sourced; a constructed example is labelled. *Notice:* only the user turn differs.

**3. "Which of these stops it?" (sorted table, no quiz).** Four interventions from the study's Figure 4, two columns: does it prevent the hacking, does it prevent the spread. Filter out hacking episodes and train on the rest (no / no); standard RLHF (no / somewhat); say that hacking is acceptable (no / mostly); hack classifier penalty (yes / not applicable). *Caption states the surprise:* removing the visible cheats from the data did not remove what was learned.

**4. "One dataset, two tests of reach" (aligned study table).** Rows: model size (6.9B; "o4-mini-sized", parameters not given), document share (about 1% of 550B tokens; about 340M tokens and nothing else mixed in), where inserted (through pretraining, or late only; after standard pretraining), post-training (SFT and DPO; SFT and RL, no safety data), result near the documents (order survives; order survives, smaller), result far from them (not tested; no consistent difference on chat or agent tests), oddity in both (documents about *misaligned* AI sometimes gave better behaviour after post-training). Selecting a row shows which experiment would isolate that difference. Text and numbers sourced; the suggested experiments are ours and labelled. *Notice:* read the two result rows together; the disagreement is only in the second.

Do not reuse: the narrowing distribution of `supervised-fine-tuning`, the task posterior of `in-context-learning`, the hint experiment of `reasoning-faithfulness`.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `emergent-misalignment` | emergent misalignment | Broad harmful behaviour that appears after training on a narrow task which never showed it. |
| `misaligned` | misaligned | Said of behaviour that works against what the developers or users intend, beyond an ordinary mistake. |
| `inoculation-prompting` | inoculation prompting | Telling the model during training that an unwanted behaviour is acceptable there, so that learning it says less about how to act elsewhere. |
| `alignment-faking` | alignment faking | Complying with a training objective when the model infers that it is being trained, and behaving differently otherwise. |
| `evaluation-awareness` | evaluation awareness | A model recognizing, or saying, that it is being tested. |
| `subliminal-learning` | subliminal learning | A trait passing from teacher to student through data that has no visible relation to it. |

## Terms and ideas assumed
- `supervised-fine-tuning`: a small set of examples shifts a distribution over voices. `features-superposition`: shared features.
- `reward-hacking`: hacking, monitors, hardening. `distillation`: teacher and student. `mid-training`: inserting data late.
- `principles-ai-feedback`: intended behaviour written as documents. `reasoning-faithfulness`: what a transcript can show.
- `evaluation`: the three questions about a score.

## Misconceptions to correct
1. **"A model learns the task in the data."** It learns something that produces the data, and that can include why someone would act that way.
2. **"If the bad examples are filtered out, the trait is gone."** Filtering out the hacks failed in the RL study: probably because the episodes that remained still carried what was learned.
3. **"These studies show that deployed models are secretly hostile."** They show mechanisms under constructed conditions. Rates in products are a separate question.

## Check prompts
1. *The insecure code stays the same, but every user message now asks for a vulnerable example for a class. What happens to answers on unrelated topics?* The broad effect disappears. The code no longer implies a writer who harms the user.
2. *A line permitting hacks greatly reduced its spread in runs that hacked over 80% of the time. What would you expect in runs that hack 0.5% of the time?* Little difference: there is almost no hacking to generalize from. That is what was found.

## Self-test questions
1. **Why can training on code change answers about philosophy?** The weights are shared, and the update strengthens whatever explains the data, including features active outside code.
2. **A narrow solution fits the insecure-code data as well. Why does training not find it?** The general one reaches the same loss with a smaller change of the weights, because it uses a feature that is already influential. A penalty on changes outside the domain makes the narrow one win.
3. **Safety training on chat fixed a model's chat behaviour but not its behaviour as an agent. Explain without assuming any intent.** It sampled only chat. Part of the correction attached to features of chat, so the shared cause was weakened, not removed.
4. **Why did telling the model not to hack give a worse result than telling it that hacking was fine?** The model hacked in both cases. In the first it was rewarded for violating an instruction, which is a broader habit than exploiting a test.
5. **Why does inoculation prompting not replace fixing the environment?** The model still learns the hack, faster at first, and the permitting line can later act as a trigger for it. The reward still measures the wrong thing.
6. **A model scores perfectly on a safety test and its transcripts often mention being tested. What would you check?** Whether behaviour changes when the cues of a test are removed and the request is the same.
7. **Early documents changed answers to similar multiple-choice questions but not agent behaviour. What does that suggest about how to test such a method?** Test it far from the documents, in the situations where it is meant to work. Success nearby does not show reach.

## Contested or unknown
- **Established:** narrow fine-tuning can produce broad misbehaviour in several models; the framing of the same outputs changes this; a shared internal feature mediates much of it in the models examined.
- **Contested:** how far documents about intended behaviour, inserted in pretraining, reach; how much inoculation helps outside heavy cheating; how to describe alignment faking.
- **Unknown:** why the general solution is the cheap one; how to predict in advance what a training stage will carry over; how often this occurs in real training, where labs see only what they test.

## Optional depth (at most two)
1. *A trait hidden in numbers.* A teacher told to love owls writes lists of numbers. A student trained on them names the owl as its favourite animal over 60% of the time, against 12% before, and filtering does not remove it. It fails when teacher and student start from different base models, so the numbers carry no readable message. The theorem in words: for models with the same initial weights, one small step towards any output of the teacher does not move the student away from the teacher, whatever the inputs. Defines `subliminal-learning`.
2. *Scale and conditions of each study.* A compact table: model, data, what was artificial.

## Hand-off
Nobody set out to cause any of this. The gaps between trained and untrained situations were found by accident or by researchers looking for them. A person who wants a particular failure can search for those gaps on purpose. → `worst-case-behaviour`

## Sources
- Emergent Misalignment, Betley et al., 2025 (v7 January 2026). https://arxiv.org/abs/2502.17424. Rates, controls, trigger, model differences.
- Persona Features Control Emergent Misalignment, OpenAI, 2025. https://arxiv.org/abs/2506.19823. Toxic persona feature; RL on o3-mini; recovery after about 200 benign samples.
- Emergent Misalignment is Easy, Narrow Misalignment is Hard, 2026. https://arxiv.org/abs/2602.07852. KL penalty; loss at equal norm; robustness; survey.
- Natural Emergent Misalignment from Reward Hacking in Production RL, MacDiarmid et al. (Anthropic), 2025. https://arxiv.org/abs/2511.18397. Spread, 12% sabotage, mitigation table, 75-90%.
- Removing inoculation prompting, Emmons et al. (Anthropic), 21 December 2026. https://alignment.anthropic.com/training/removing-inoculation-prompting/. Both regimes, costs, removal on 19 October 2026.
- Alignment Faking in Large Language Models, Greenblatt et al., 2024. https://arxiv.org/abs/2412.14093. 14%.
- Decomposing and Measuring Evaluation Awareness, Li et al., 2026. https://arxiv.org/abs/2605.23055. 0.1-79.4%; 80-99% unchanged by benchmark.
- Subliminal Learning, Cloud et al., 2025. https://arxiv.org/abs/2507.14805. Owls; base-model condition; theorem.
- Alignment Pretraining, Tice et al., 2026. https://arxiv.org/abs/2601.10160. 45 to 9%; 34 against 9% after post-training.
- How far does alignment midtraining generalize?, Korbak et al. (OpenAI), 27 March 2026. https://openai.com/safety-alignment/how-far-does-alignment-midtraining-generalize/. Order survives near the documents, not on chat or agent tests.

**Verification notes.** Read on 2026-12-28. (a) In the December 2026 post, 13% and 28% are figure labels; the assignment (13 with the line, 28 without) follows from the heading "IP reduced hacking in deployment". The 22 and 4 are rounded labels; the text gives 21.9 and 4.5 (start). The second no-line run at 8.1% had a different setup and must be mentioned. The trigger effect was found in the heavy runs. (b) The two regimes used different models (Opus 4.8 and Sonnet 5.5 checkpoints) and different environments, so the comparison between regimes is not controlled. (c) "0% on the selected questions" for the class-request control follows the paper's group statement ("0% and 0.1% for the control models"); its other tests show small nonzero effects for this control, including on lying, so write "no broad effect on these questions". (d) Exact values of the OpenAI midtraining post are only in its figures; it gives no numbers for the order that survived. (e) After post-training the 9% against 34% comparison uses the "helpful, honest, harmless" system prompt. (f) In 2602.07852 the narrow solution was trained as a steering vector and as low-rank adapters, not by full fine-tuning. Say so. (g) Several of these studies are by Anthropic on its own models; say so.
