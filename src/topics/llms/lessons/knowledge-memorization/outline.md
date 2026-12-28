# Outline: What a base model knows (`knowledge-memorization`)

**Central question:** When a base model answers correctly, did it recall or compute, and why is its recall so uneven?
**Two hard ideas:** weights have a finite capacity, so storage is selective; stored is not the same as retrievable. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. Why a model cannot be a copy of its corpus, and what decides which passages are copied anyway.
2. The difference between storing a fact and being able to extract it, and why it matters what a fact can be predicted from.
3. Why "A is B" does not give "B is A".
4. Why common facts are reliable and rare ones are not.
5. How to test whether an answer was recalled or computed, and what one measured example does and does not show.

## Opening
Give a base model "The number of positive divisors of 360 is". Qwen2.5 1.5B gives 24 a probability of 23%, and the 0.5B version 26%, the measurements of 1.1 (2.12 and 1.93 bits). That is far above chance among all the numbers it could write. Two stories fit. The sentence, or one like it, was in the data; or the model multiplied (3+1)(2+1)(1+1). The training loss does not distinguish them. The lesson works out what must be true of recall for each story to be plausible, and then returns to these models with a test.
- One clause on wording: asked as a bare question in 1.2, the 1.5B model reached 24 in only 2 of 200 samples, because a question may be followed by many other kinds of text, while this statement stops where a number must come.

## Sequence (about 2,200 words)

### 1. The weights are far smaller than the text (380 words, first hard idea)
- **Point:** capacity is finite, so training must choose what to keep.
- **Reasoning:** Morris et al. train models on random strings, where nothing can be generalized, and measure how many bits are stored: about 3.6 per parameter for GPT-style models. Doubling numerical precision raised it only from 3.51 to 3.83. For Olmo 3 32B this would mean about 14 GB. Its corpus of 5.5T tokens holds far more: at 2 to 3 bits per token, the order of the losses measured in 1.1, about 1.4 to 2 TB, or roughly 100 times what the weights could store (derived; an estimate, and an extrapolation from models of at most about 20M parameters, where the capacity rate was measured as a lower bound). The compression view of 1.1 follows: with room for everything the model copies; past capacity, shared patterns pay better than specifics. Their experiments show memorization of particular items rising until the data exceeds capacity, then falling as generalization begins.
- A different measure: facts that can be *retrieved* as (person, attribute, value) reach about 2 bits per parameter, after about 1,000 exposures each. The two numbers measure different things and should not be averaged.
- **Sources:** https://arxiv.org/abs/2505.24832 ; https://arxiv.org/abs/2404.05405
- **Figure 1** here.

### 2. What is copied word for word (300 words)
- **Point:** verbatim copies are the exception, and predictable.
- **Reasoning:** Carlini et al.: the chance that a model continues a training passage exactly grows log-linearly with three things: model size, number of copies, and length of the prompt given. For the 6B GPT-J at least 1% of its training set was extractable, a lower bound. Link to 3.5: deduplication cut such output about tenfold. Costs: private data, copyrighted text and contaminated tests. A capacity average says nothing about one passage: licences and famous speeches are stored in full while nearly everything else is not.
- **Sources:** https://arxiv.org/abs/2202.07646 ; https://arxiv.org/abs/2107.06499

### 3. Stored but not retrievable (540 words, second hard idea)
- **Point:** a fact can be reproduced perfectly and still be unusable, if the model learned to predict it from the wrong thing.
- **Reasoning:** Allen-Zhu and Li invent 100,000 people, train a model on their biographies, then fine-tune on questions about half of them and test on the other half.
  1. One biography per person, six sentences in fixed order, the name only in the first: the model completes the text almost perfectly, but answers 9.7% of questions about held-out people.
  2. Why: probing the network shows that the employer is not readable at the name. It becomes readable only right before the word appears, after the whole preceding text. The birthplace, university and subject already identify the person, so the model can predict the employer from the *passage* and never needs to link it to the *name*. A question supplies the name alone.
  3. The fix follows: make the fact predictable from the name and from nothing else that is reliable. The cheapest change adds no new wording. Writing the full name in place of every pronoun raises accuracy to 48.9%. Showing the same six sentences in five shuffled orders gives 70.0%, and doing both 80.2%.
  4. Rewording alone does this only partly. Two biographies with different sentences in the same order give 41.1%, and five give 41.0%: more paraphrases add nothing while the order still gives the answer away. Two wordings with shuffling give 91.2%, and with full names as well 96.1%. A single shuffled copy per person is no help (4.4%), since that is still one fixed passage.
  5. Consequences: a rewrite helps later recall when it changes what comes before the fact, which is one plausible reason for K2's result in 3.6. The repair must come during pretraining: question training afterwards did not rescue facts stored the wrong way. In a follow-on result, varied text about some people improved retrieval for others.
- **Limit:** synthetic people, small models, extreme regularity. Direction likely general, percentages not.
- **Source:** https://arxiv.org/abs/2309.14316 , Figures 3 and 5
- **Figure 2** (signature) here. **Check prompt 1** before it.

### 4. One direction only (330 words)
- **Point:** next-token training teaches the direction in which text is written.
- **Reasoning:** Berglund et al. fine-tuned GPT-3 on invented facts written "description, then name": it named the person 96.7% of the time when asked in that order and 0.1% in reverse. Thirty paraphrases per fact did not help, because all kept the description before the name. This is section 3's rule again: what the training text never asks the model to predict from the name's side is not learned. In the wild, GPT-4 could name a celebrity's parent 79% of the time, and from the parent the child 33% (2023). Before giving the first pair of numbers, ask the reader to predict the reverse score. Mechanism: predicting B after A changes what A evokes, with no term that changes what B evokes. When both sentences are in the prompt, the model reverses them without trouble, so this is about storage, not logic.
- **Source:** https://arxiv.org/abs/2309.12288
- **Check prompt 2.**

### 5. Rare facts (240 words)
- **Point:** accuracy follows the number of documents that carry the fact.
- **Reasoning:** Kandpal et al. count pretraining documents containing the question's and answer's entities; accuracy climbs steadily with the count, and removing those documents and retraining lowers it, so the link is causal. Larger models help, but slowly. This is what limited capacity plus the need for many different contexts would predict. It leaves a question for 5.2: what a model does when recall fails.
- **Source:** https://arxiv.org/abs/2211.08411
- **Figure 3** here.

### 6. So was 24 recalled? (380 words)
- **Point:** the two stories predict different patterns. One clue points toward recall, and it does not settle the matter.
- **Reasoning:** if the model computes 24, handing it the first step should help. Here is what 24 costs in bits (0.5B / 1.5B, measured in 1.1):
  - after the bare statement: 1.93 / 2.12
  - with "360 = 2^3 × 3^2 × 5." placed before it: 3.43 / 4.66, *more* expensive
  - with "(3+1)(2+1)(1+1) =" after it: 2.25 / 1.30
  - with "4 × 3 × 2 =" as well: about 0 / about 0
- **Reading it:** the factorization is the first half of the calculation, and supplying it made 24 less likely (23% down to 4% in the larger model). The bare statement does not seem to run that calculation inside. Writing out the exponents plus one helps the larger model a little and the smaller one not at all, and both do the final product once it is written. This is consistent with recall of a familiar sentence. It is not proof: the added text also makes the prompt less like the sentences in which the fact appears, which would hurt recall and calculation alike. One number and two small models cannot separate these.
- **Evidence from larger studies, both ways:**
  - For partial recall: in GPT-J, multiplication accuracy followed how often the operand appeared in its corpus; the gap between 24 and 23 was over 20 points.
  - For procedure: tracing 2.5B pretraining tokens, Ruis et al. found that answers to factual questions often appear in the most influential documents, while for simple maths the influential documents mostly show *methods*, shared across questions.
  - Frequency effects do not exclude computation, which is itself learned better on common inputs. Vary the number, vary the wording, search the corpus.
- **Sources:** 1.1's measurements; https://arxiv.org/abs/2202.07206 ; https://arxiv.org/abs/2411.12580
- **Figure 4** here.

## Figures
1. **"The text and the room for it"** (areas to scale, computed). A large square for the information in the corpus and a small one for what the weights can hold. The reader sets parameters (1M to 100B), training tokens (1M to 30T) and bits per token of text (1 to 4); presets for real models. Capacity at 3.6 bits x parameters. Check values: 32B, 5.5T tokens, 2.5 bits: 1.7 TB against 14 GB, about 120 to 1. *Status:* computed; label the bits per token and the extrapolation to large models as estimates. *Notice:* find a model whose text would fit. No real one comes close.
2. **SIGNATURE. "Make the fact retrievable"** (exposure grid, sourced, with linked text view).
   - Left: a person card for an invented Anya (name, birth date, city, university, employer) and the biographies the model saw. Controls build the training set: biographies per person (1, 2, 5 wordings); sentence order (fixed, shuffled; with one wording also 1, 2 or 5 shuffled copies); pronouns or full name. The text updates live.
   - Right: two results. "Completes the biography" (99+% first-token accuracy for the single biography) and "answers a question about someone new". The full grid of question accuracies builds up as the reader visits cells, with a "show all" button:

     | Training text | Pronouns | Full name |
     |---|---|---|
     | 1 wording, fixed order | 9.7 | 48.9 |
     | 1 wording, 1 / 2 / 5 shuffled copies | 4.4 / 53.2 / 70.0 | 31.7 / 73.1 / 80.2 |
     | 2 wordings, fixed order | 41.1 | 84.0 |
     | 2 wordings, shuffled | 91.2 | 96.1 |
     | 5 wordings, fixed order | 41.0 | 82.4 |
     | 5 wordings, shuffled | 96.6 | 96.2 |

   - Below: the biography as tokens with a marker for where the employer becomes readable: immediately before the word (one wording, fixed order; about 2% at the earlier probe points) or already at the first probe point (5 wordings, shuffled; near 100%).
   - *Status:* accuracies sourced from the paper's Figure 3 (left half, mean over six attributes), probe values from its Figure 5; card and texts constructed (label). *Initial state:* one biography, showing perfect completion beside 9.7%.
   - *Reader task:* starting from one fixed biography, find the cheapest change that makes the fact retrievable. *Notice:* going from two to five wordings adds nothing while the order stays fixed; repeating the name or shuffling does most of the work.
   - Mobile: controls, text, result stacked.
3. **"The long tail"** (line chart, sourced, approximate, read from the plot). Accuracy on trivia against number of relevant documents, 1 to 1e6, for several BLOOM sizes. *Changes:* model size. *Notice:* a common fact in a small model beats a rare one in a large model.
4. **"Recall or compute?"** (evidence board, measured and sourced). One row per probe: put the factorization first; write the multiplication out; change the wording; swap 360 for 7,560; compare common with rare operands. For each, the reader first says what recall predicts and what computation predicts (easier, harder, no change), then sees the evidence where it exists: 1.1's bits for the first two (Qwen2.5 0.5B and 1.5B, source labelled), the 24-against-23 gap in GPT-J for the last. Probes nobody has run here read "not measured". No accuracy patterns are invented. *Notice:* each probe has a second explanation, and only several together would separate the stories.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `verbatim-memorization` | Verbatim memorization | Reproducing a stretch of training text word for word. |
| `model-capacity` | Capacity | How much information about its training data a model's weights can hold, in bits per parameter. |
| `knowledge-extraction` | Extraction | Retrieving a stored fact when asked in a way the training text never used. |
| `reversal-curse` | Reversal curse | Learning "A is B" without becoming able to answer "what is B?" with A. |
| `long-tail` | Long tail | The very many facts that each appear only a few times in the data. |
| `grokking` | Grokking | A sudden rise in test accuracy long after training accuracy was perfect. (In `<Deeper>`.) |

## Terms and ideas assumed
Features as directions, MLPs (`features-superposition`); deduplication, contamination (`web-to-corpus`); rephrasing, epoch (`data-mixtures-synthetic`); base model as continuer (`tokens-and-sampling`); compression view and the measured cost of "24" (`next-token-prediction`).

## Misconceptions
- "The model contains its training data." It has room for a small fraction, some of it verbatim.
- "If it can recite it, it knows it." Reciting and answering come apart completely in controlled tests.
- "A correct answer shows reasoning." Not without testing instances it is unlikely to have seen.

## Check prompts
1. Before Figure 2: *A model completes 100,000 biographies perfectly. Can it answer questions about them?* Only if the text forced it to link each fact to the name. With one fixed biography each it answers 9.7%.
2. Section 4: *You add 30 paraphrases of "X composed Y". Will it answer "who composed Y?"* Not if every paraphrase puts X before Y.

## Self-test questions
1. Why does more data reduce memorization of any one item? Capacity is fixed, and shared patterns lower the loss more than specifics.
2. Five paraphrases in the same sentence order help no more than two. Why? The preceding sentences still predict the fact, so the model need not link it to the name.
3. Why can later question training not repair a badly stored fact? The link from name to fact was never formed.
4. Why does the reversal problem vanish in the prompt? Attention can read the statement in either direction.
5. Which three factors raise the chance of verbatim output? Model size, number of copies, length of the matching prompt.
6. Giving a model the factorization of 360 makes it less likely to say 24. What does that suggest, and why is it not proof? It was probably not using that step; but the new prompt also looks less like the text where the fact appears.
7. Why do 3.6 and 2 bits per parameter not conflict? One counts any memorized information, the other facts retrievable by question.

## Contested or unknown
- Whether capacity measured on small models with random strings applies to frontier models.
- How to attribute an answer to training documents: influence methods are approximations.
- How far recall and procedure can be separated at all in a trained network.

## Optional depth
1. *Deeper:* grokking, in text only. One-layer transformer on addition modulo 113, trained on 30% of the 12,769 pairs. It memorizes first (to about 1,400 epochs); test accuracy rises only after about 10,000. Inside, a circular code for numbers forms gradually before the jump, so the sudden score hides smooth progress, as in 3.4. https://arxiv.org/abs/2301.05217
2. *Deeper:* junk competes for capacity. With 1 useful token to 7 junk, retrievable knowledge fell about 20-fold in one synthetic setting; marking useful documents with a source tag cut the loss to 2-fold. https://arxiv.org/abs/2404.05405

## Hand-off
Section 3 ends with a trained base model: a selective, direction-bound store of facts mixed with learned procedures. Every answer it gives must be paid for, token by token. What does running it cost, and why is writing dearer than reading?

## Sources
- How much do language models memorize?, Morris et al., 2025, https://arxiv.org/abs/2505.24832
- Physics of Language Models 3.1, Knowledge Storage and Extraction, Allen-Zhu and Li, 2023, https://arxiv.org/abs/2309.14316
- Physics of Language Models 3.3, Knowledge Capacity Scaling Laws, Allen-Zhu and Li, 2024, https://arxiv.org/abs/2404.05405
- The Reversal Curse, Berglund et al., 2023, https://arxiv.org/abs/2309.12288
- Quantifying Memorization Across Neural Language Models, Carlini et al., 2022, https://arxiv.org/abs/2202.07646
- Large Language Models Struggle to Learn Long-Tail Knowledge, Kandpal et al., 2022, https://arxiv.org/abs/2211.08411
- Impact of Pretraining Term Frequencies on Few-Shot Reasoning, Razeghi et al., 2022, https://arxiv.org/abs/2202.07206
- Procedural Knowledge in Pretraining Drives Reasoning, Ruis et al., 2024, https://arxiv.org/abs/2411.12580 (abstract and introduction read)
- Progress Measures for Grokking, Nanda et al., 2023, https://arxiv.org/abs/2301.05217

**Not verified:** the claim that 360 is commoner in training text than 7,560; do not state it unless counted in a searchable corpus such as Olmo 3's. No output for 7,560 has been measured. The "24" costs come from the `next-token-prediction` outline.
