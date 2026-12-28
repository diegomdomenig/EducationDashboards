# Outline: Supervised fine-tuning (`supervised-fine-tuning`, 5.1)

**Central question:** How does training on example conversations change a model's behaviour everywhere, and how many examples does it take?

Hard ideas (two only): (1) narrowing a distribution over voices; (2) selecting a style already present versus installing a skill. Everything else is evidence or one paragraph.

## After this lesson the reader can explain
1. What changes between pretraining and SFT (the data and a mask) and what stays the same (the loss, the architecture, the next-token prediction).
2. Why about 1,000 examples can change replies to prompts nobody trained on: each example is evidence about which kind of text this is.
3. Why the same procedure needs millions of examples when the target is a skill, and why "how many examples?" has no single answer.
4. What low-rank fine-tuning suggests about the size of the change, and why it proves nothing about it.
5. What SFT costs: abilities can fade, and errors in the demonstrations are copied.

## Opening
Section 4 ended with a capable base model that is affordable to run. Ask it "How many positive divisors does 360 have?" and it may answer, or add three more exam questions, or write a forum reply. All are plausible continuations of that line (1.2 showed this as a histogram of framings). It gives 24 some probability (1.1), but little of that as a direct reply to the bare question (1.2). Nothing has told it that it is the one being asked.
Then one paragraph giving the usual order of post-training: demonstrations (SFT), then preferences, then reinforcement learning, which means learning from scores on the model's own answers (5.3). Labs reorder, repeat and merge these. This lesson is the first stage.

## Sequence (about 2,150 words)

### 1. The same loss on a different document (250)
- **Point:** SFT is next-token training on conversations written in a fixed format, with the prompt excluded from the loss.
- **Reasoning:** a model sees one token stream, so "who is speaking" must be written into it, with reserved tokens (the chat template). Keep two points that are easy to miss. The user's tokens are masked from the loss but still *read*; they condition the answer. The end-of-turn token is a trained target, and it is how the model learns to stop.
- **Example:** the 360 question as raw ChatML-style tokens. RLHF Book ch. 4 shows the template, prompt masking and the two multi-turn choices (final turn only, or all assistant turns): https://arxiv.org/abs/2504.12501
- **Figure 1.**

### 2. An example is evidence about who is writing (500)
- **Point:** a base model behaves like a mixture of many kinds of author. Demonstrations reweight the mixture, so the change shows up on prompts that were never trained.
- **Reasoning:** (a) recall the mixture from 1.2 and the posterior over tasks from 2.3. (b) In 2.3 examples in the *prompt* moved the posterior for one conversation. In SFT gradient steps move the prior itself. (c) "An assistant that answers directly" explains every demonstration at once; the cheapest way to lower the loss on all of them is to raise that one component. (d) How far an untrained prompt moves depends on how much it has in common with the trained ones. Varied demonstrations therefore reach further than many similar ones.
- **Worked numbers (computed, illustrative):** voices with prior .20 answers and shows work / .25 bare answer / .35 continues with more questions / .20 forum chatter. Likelihood of one demonstration under each: .9 / .5 / .02 / .05. After 1 demonstration .56 / .39 / .02 / .03. After 3: .82 / .18 / ~0 / ~0. After 5: .94 / .06. Say plainly that this is Bayes on four components; gradient descent on a network is only loosely like it. Figure 2 extends the same rule to other prompts by discounting each demonstration by how much the two prompts share.
- **Evidence:** LIMA had no dialogues among its 1,000 examples, yet held coherent multi-turn conversations. In 6 of 10 chats it still failed to follow the prompt within three turns. Adding 30 dialogues raised "excellent" turns from 45.2% to 76.1%, and failures fell from 15 in 42 turns to 1 in 46. https://arxiv.org/abs/2305.11206
- **Status:** the reweighting account is a hypothesis with support. Anthropic's persona selection post (Feb 2026) states it as conditioning a distribution over personas, and calls its completeness an open question. https://alignment.anthropic.com/2026/psm
- **Figure 2 (signature)** after the worked numbers, **Figure 3** with the evidence.

### 3. A thousand examples can be enough (400)
- **Point:** for style and format, quality and variety beat quantity.
- **Numbers (LIMA, 2023, LLaMA 65B):** 1,000 examples, about 750,000 tokens. LLaMA 65B was pretrained on 1.4T tokens (https://arxiv.org/abs/2302.13971), so the fine-tuning text is roughly one part in two million. Human raters found its answers equal to or better than GPT-4's in 43% of cases. In a 7B ablation, going from 2,000 to 32,000 examples from one source gave no gain, while filtering for quality added 0.5 on a 1-6 scale. More varied prompts also helped, though the authors note that comparison mixes two sources.
- **What changes, token by token:** Lin et al. (2023) compared Llama-2-7b with its chat version on 1,000 examples. At 77.7% of positions the chat model's token was already the base model's first choice, and at 92.2% it was in the top three. The shifted tokens were mostly stylistic ("Hello", "However", disclaimers). The chat version had been through RLHF as well as SFT, so this describes post-training as a whole. https://arxiv.org/abs/2312.01552
- **Read carefully:** 43% "equal or better" means GPT-4 was strictly preferred in the other 57%. Raters judged appearance and helpfulness, not hard skills. That caveat opens the next section.
- **Figure 4.**

### 4. A skill takes far more (500)
- **Point:** when the behaviour is not already likely under *some* voice, reweighting has nothing to select. The examples must carry the procedure.
- **Reasoning:** contrast by what has to be specified. "Answer directly, then stop" is a few bits. "Work through an unfamiliar competition problem for thousands of tokens, checking as you go" is many small habits, each needing coverage.
- **What a trace teaches that a style example does not:** show a short excerpt on the 360 question, constructed and labelled. A style example goes straight from question to "24, because...". A trace tries 360 = 2² · 3² · 5, multiplies back, gets 180, notices the missing factor of 2, corrects to 2³ and only then counts. Point at three decisions: to check, how to check, and what to do when the check fails. Each must be learned for many kinds of problem.
- **Numbers:** Olmo 3 Think 32B's SFT set has about 2.25M examples (Table 17), about 753K of them OpenThoughts 3 maths rows and 467K Python. Many prompts repeat with different solutions (up to 16 per prompt). Traces come from other models: QwQ-32B wrote the Python, instruction-following and regenerated OpenThoughts traces; the dataset card credits DeepSeek R1 for others. https://arxiv.org/abs/2512.13961 ; https://huggingface.co/datasets/allenai/Dolci-Think-SFT-32B
- **Between the two:** Tülu 3 used 939,344 prompts; average scores kept rising up to the full mix, GSM8K especially, while TruthfulQA fell. https://arxiv.org/abs/2411.15124 This is a clean counterexample to "1,000 is always enough".
- **Who writes the demonstrations:** in 2022, mostly hired people. Today most open SFT data is written by models. That is cheap and consistent, and it passes on the author's mistakes and mannerisms.
- One clause and link: long worked examples are called *reasoning traces* and return in Section 6. "Teach or elicit?", first met in 2.3, is taken up in 6.5.
- **Figure 5.**

### 5. How big is the change to the weights? (250)
- **Point:** the update can often be squeezed into a small subspace. This is suggestive evidence that little is being added, not proof.
- **LoRA in one paragraph:** freeze W, learn W + BA with A and B thin. For GPT-3 175B this cut trainable parameters by up to 10,000 times (https://arxiv.org/abs/2106.09685). Thinking Machines (2025) found LoRA matched full fine-tuning on small-to-medium instruction and reasoning sets and fell behind once the data exceeded the adapter's capacity (https://thinkingmachines.ai/blog/lora/).
- **Why it is not proof:** rank is not information. A low-rank change across all layers of a large model still has millions of parameters (rank 1 on an 8B model: about 3M).
- **Forgetting**, met in 3.7, applies here too. Small learning rates, few epochs and mixed data limit it.

### 6. What the demonstrations assumed (150)
Hand-off, below.

## Figures
1. **One conversation, as the model sees it.** *Form: annotated token text (`Tokens`).* Raw tokens including reserved ones. Toggle: "Loss on all tokens / assistant only / final assistant turn only"; a live count of trained tokens. Two-turn version so that the third option differs. *Constructed text, real mask logic.* Notice: the end-of-turn token is inside the mask, and the user's text is read but not trained on.
2. **SIGNATURE: a sheet of prompts changes voice.** *Form: live simulation on a sheet of small text cards.* About 40 prompts (12 on mobile), each showing the opening line of its likeliest reply and tinted by voice (the four above). Every prompt has four visible features: language, form (question, instruction, fragment), task, and single- or multi-turn. The reader places up to five demonstrations by clicking prompts; the whole sheet updates. *Computed:* each demonstration counts toward another prompt in proportion to the share of features they have in common, so posterior ∝ prior × likelihood^(sum of overlaps). Check values for five demonstrations of the 360 kind (English, question, maths, single-turn): "direct with work" reaches .94 on that kind, .78 on an English single-turn poem request (overlap 2 of 4) and stays at .20 on a Spanish multi-turn cooking request (overlap 0). Label "Illustrative model, computed in your browser"; say that the overlap rule is our assumption. Initial state: three demonstrations of one kind. One primary control (where the demonstrations go), plus presets "five of a kind" and "five varied" and a reset. Notice: the same five demonstrations reach much more of the sheet when they are varied.
3. **A thousand single-turn examples, then thirty dialogues.** *Form: predict, then sourced data chart.* The reader sets a guess for the share of excellent turns in multi-turn chat after 1,000 single-turn examples, then sees 45.2%, and 76.1% once 30 dialogues are added. Beside it, failures as marked turns: 15 of 42, then 1 of 46. *Sourced, exact (LIMA).* Notice: the untrained situation had already moved most of the way, and very little data closed much of the rest.
4. **Which tokens fine-tuning changed.** *Form: annotated real text (`Tokens`).* One published reply from Lin et al., each token marked as the base model's first choice, second or third, or lower. *Sourced:* copy the marks from the paper's own example; do not reconstruct them. Caption gives 77.7% and 92.2%. Notice where the changed tokens sit: openings and connectives, rarely facts. If the marks cannot be read exactly, state the two averages in the text and drop the figure.
5. **How many examples, for what.** *Form: dot plot, log axis, one annotated row per set.* LIMA dialogues 30 (multi-turn coherence); LIMA 1,000 (assistant style); InstructGPT 13k (following instructions); Tülu 3 939k (broad skills; GSM8K, a set of school maths problems, was still rising at the full size); Olmo 3 Think 2.25M (long worked reasoning). What improved is printed on each row. *Sourced.* Caption: different models, years and goals, so not a controlled comparison. LIMA and Olmo count examples; InstructGPT and Tülu count prompts.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `post-training` | Post-training | Everything done to a model's weights after pretraining to make it useful: demonstrations, preferences and reinforcement learning. |
| `sft` | Supervised fine-tuning (SFT) | Continuing next-token training on example conversations, so the model imitates the replies in them. |
| `demonstration` | Demonstration | A prompt paired with a reply that the model should imitate. |
| `chat-template` | Chat template | The fixed format, using reserved tokens, that writes speakers and turns into one token stream. |
| `loss-mask` | Loss mask | A per-token switch that decides which tokens count in the loss. Masked tokens are still read. |
| `reasoning-trace` | Reasoning trace | A long worked solution, written step by step before the final answer. |
| `lora` | LoRA | Fine-tuning that freezes the weights and trains a small low-rank update added to them. |

## Terms and ideas assumed
Cross-entropy, conditional distribution (`next-token-prediction`); reserved tokens, sampling, distribution over responses, base model as document continuer (`tokens-and-sampling`); posterior over tasks, teach-or-elicit (`in-context-learning`); storage versus extraction (`knowledge-memorization`); forgetting (`mid-training`); model-written text (`data-mixtures-synthetic`).

## Misconceptions
- "SFT is where the model learns facts." Mostly it learns which behaviour to produce. (5.2 shows what happens when it is forced to learn facts.)
- "The model has a separate chat mode or role field." There is one stream of tokens; roles are text.
- "LIMA shows that you only need 1,000 examples." It shows that for style, on one 65B model, judged by raters.

## Check prompts
1. (Before figure 3) *The training set holds 1,000 single-turn conversations. Will the model hold a multi-turn one?* Partly. LIMA did so coherently, but lost the thread in 6 of 10 chats. Thirty dialogues fixed most of it.
2. (Section 4) *You double an SFT set by adding more answers in the same style to similar prompts. What improves?* For style, little: the voice is already chosen. For a skill, possibly something, if the new examples cover new cases.

## Self-test questions
1. Why mask the user's turns if the loss is otherwise unchanged? *Otherwise the model also spends capacity learning to write like users. It still conditions on those tokens.*
2. How can training on 1,000 prompts change replies to unrelated ones? *The examples share an explanation (a kind of author), and raising its weight affects every prompt that has something in common with them.*
3. How does this differ from few-shot prompting? *Both supply evidence about the task. A prompt shifts one conversation; SFT changes the weights, so the shift is the default.*
4. Why do reasoning sets have millions of examples and LIMA 1,000? *Style selects among behaviours already present; a long procedure must be specified across many cases.*
5. A rank-1 adapter matches full fine-tuning on a task. What follows? *That the required update is low-rank for that data. Not that nothing was learned: it still has millions of parameters.*
6. Why can a model trained on model-written demonstrations share its teacher's quirks? *The loss rewards matching the text, including errors and mannerisms.*

## Contested or unknown
- How far SFT adds abilities rather than selecting them (developed in 6.5). The persona account is a proposal, and its authors expect it may weaken as RL is scaled.
- Closed labs do not publish SFT set sizes or sources.
- What drives forgetting in large models under SFT is not settled.

## Optional depth
One block: **"SFT as conditioning"**: two or three sentences and the formula p(voice | data) ∝ p(voice) ∏ p(yᵢ | xᵢ, voice), with where the analogy fails (finite steps, no explicit mixture, interference).

## Hand-off
The person who wrote each demonstration knew the answer. The loss asks the model to produce that answer whether or not the model knows it. What does a model learn from being made to state a fact it does not have? Next: `limits-of-imitation`.

## Sources
- LIMA: Less Is More for Alignment. Zhou et al., 2023. https://arxiv.org/abs/2305.11206. All LIMA numbers.
- LLaMA. Touvron et al., 2023. https://arxiv.org/abs/2302.13971. 1.4T pretraining tokens.
- Olmo 3. Olmo Team, 2025. https://arxiv.org/abs/2512.13961. §4.2, Table 17: SFT size, sources, QwQ-32B traces.
- Dolci-Think-SFT-32B dataset card. Ai2, 2025. https://huggingface.co/datasets/allenai/Dolci-Think-SFT-32B. About 2.25M rows; DeepSeek R1 traces (card read through a page summary; reopen before quoting).
- Tülu 3. Lambert et al., 2024. https://arxiv.org/abs/2411.15124. 939,344 prompts; effect of quantity (Fig. 4).
- InstructGPT. Ouyang et al., 2022. https://arxiv.org/abs/2203.02155. About 13k SFT prompts.
- The Unlocking Spell on Base LLMs. Lin et al., 2023. https://arxiv.org/abs/2312.01552. Token distribution shift, 77.7% and 92.2%.
- RLHF Book, ch. 4. Lambert, 2026 edition. https://arxiv.org/abs/2504.12501. Templates, masking.
- LoRA. Hu et al., 2021. https://arxiv.org/abs/2106.09685. Method, 10,000x.
- LoRA Without Regret. Schulman and Thinking Machines, 2025. https://thinkingmachines.ai/blog/lora/. When it matches, rank-1 parameter count.
- The persona selection model. Marks, Lindsey, Olah, Feb 2026. https://alignment.anthropic.com/2026/psm. Conditioning view and its limits.

**Not verified:** token count of the Olmo 3 SFT set; any closed lab's SFT size.
