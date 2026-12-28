# Why predicting the next token teaches so much

- **id:** `next-token-prediction`
- **Central question:** Why does such a narrow objective force a model to learn so much?
- **Last checked:** 2026-12-28
- **The argument in one line:** predicting the next token is density estimation over all text, its loss is a code length, part of that length can never be removed, and the rest is the price of every distinction the model fails to represent, so lowering it means representing whatever produced the text.

Two hard ideas only: (1) loss = entropy floor + model error; (2) a predictor pays for each distinction it ignores, in proportion to how often that distinction matters. Everything else is setup or consequence.

## After this lesson the reader can explain

1. Why predicting one token at a time loses no generality: the chain rule turns next-token probabilities into a distribution over whole documents, and the summed loss is that document's negative log-likelihood.
2. What a loss in bits per token means as a code length, and why a better predictor is a better compressor.
3. Why a loss splits into an entropy floor that no model can remove and a model error that training can, and why the split is not observable for real text.
4. Why ignoring a fact costs bits only when later text depends on it, and why predicting a text can require more computation than writing it did.
5. What the objective does not promise: it creates a demand without guaranteeing that training meets it, a good loss does not prove a coherent internal model, and what is probable in text may differ from what is true.

## Opening

Show the first sentence of a short passage: "Ingrid asked her brother how many divisors 360 has." What comes next? The reader is about to guess, piece by piece, against a language model. State that the model was trained only to do this: given the text so far, assign a probability to every possible next piece. Nothing in that objective mentions brothers, exponents or divisors. Yet the models built on it pick up a good deal about all three. Why does so narrow an objective teach so much?

One sentence says what the reader will be able to explain. One fixes the convention: a token is a piece of text, often a word or part of one, and the next lesson says exactly what. One explains the figure's unit: a token given probability $p$ costs $-\log_2 p$ bits, so probability 1/8 costs 3.

Then `<Check>` 1, then Figure 1. Do not quote anything after "has." before the figure.

(This is the first lesson, so there is no earlier lesson to pick up. The models are Qwen2.5 0.5B and 1.5B base models, measured by us; name them in the text.)

## Sequence (target about 1,850 words)

### 1. One token at a time is still the whole document (about 250 words)

- **Point:** the task looks local, but it defines a probability for every possible document.
- **Reasoning:** chain rule: $p(x_1,\dots,x_n)=\prod_t p(x_t\mid x_{<t})$. No approximation is made, and any distribution over sequences can be written this way. So a model of next tokens is a model of whole texts. Fitting it by maximum likelihood means minimizing $-\sum_t \log p(x_t\mid x_{<t})$, which is the cross-entropy loss. The reader knows MLE: one clause of reminder is enough. What is unusual is the conditioning set. The context is everything written so far, so one network must supply the right conditional distribution after a recipe, a proof and an argument between neighbours.
- Supervision is free and dense: the text supplies the target, and every token is a graded prediction. A 1,000-token page gives about 1,000 of them. (This is the first answer to "how much information does the signal carry?". Say only that each token is a target; later lessons contrast it.)
- One sentence: images can enter the same stream as further tokens; this course follows text.
- **Example:** the Ingrid passage: 88 tokens, 88 predictions.

### 2. The loss is a length, and a few tokens account for most of it (about 330 words)

- **Point:** in base 2, the loss on a token is the number of bits needed to encode it given the past, and those bits are spent very unevenly.
- **Reasoning:** arithmetic coding turns any next-token predictor into a lossless compressor whose output is within about two bits of the total surprisal. So "lower loss" and "shorter file" are the same statement, apart from the size of the model itself. Papers usually report losses in nats; 1 nat is 1.44 bits. One sentence on perplexity.
- **Numbers:** the passage is 208 bytes, or 1,664 bits raw. The 1.5B model needs 212.8 bits and the 0.5B model 236.2. For the 1.5B model, 25 of the 88 tokens cost more than 3 bits each and make up 87% of the total, while 31 tokens cost under 0.1 bit.
- **The bar to discuss:** after "4 × 3 ×", a reader who has followed the rule says 2, because the exponent of 5 is 1. The 0.5B model gives 6 a probability of 99.7% and pays 9.1 bits for the mistake. The 1.5B model still prefers 6, at 63%, and pays 5.4. Nothing told either model about divisors. The rule is worth learning only because it makes the next token cheaper.
- **Published anchor:** on enwik9 (the first $10^9$ bytes of English Wikipedia XML), Chinchilla 70B with arithmetic coding compresses to 8.3% of the original size, against 32.3% for gzip. Two caveats belong in the text: the figure excludes the model, which is larger than the file, and Wikipedia was part of the model's training mix. https://arxiv.org/abs/2309.10668
- **Figure:** refers back to 1 (signature).

### 3. Part of the loss belongs to the source (about 200 words)

- **Point:** expected loss = entropy of the source + the model's error. Only the second part can be trained away.
- **Reasoning:** $\mathbb{E}_{x\sim p}[-\log q(x)] = H(p) + D_{\mathrm{KL}}(p\,\|\,q)$, read out in words. A perfect predictor of a fair die still pays $\log_2 6 = 2.585$ bits a roll. (The reader knows the identity: write KL with a clause of reminder, and do not make it a `<Term>`, since KL distance is owned by `overoptimization`.)
- **Whose process defines the floor.** Give this its own sentence before any number: the floor belongs to whatever process produced the text. After "I flipped a fair coin and it came up", the 1.5B model gives heads 69% and tails 26%. Against real flips that is error. Against sentences people write, it may be correct, because a writer chose the word.
- **Unknown for real text:** so an absolute loss cannot be read as "how far from perfect". One sentence: in 1951 Shannon had a person guess the next letter of a book and bounded printed English between 0.6 and 1.3 bits per letter, given 100 letters of context. https://languagelog.ldc.upenn.edu/myl/Shannon1950.pdf

### 4. Every ignored distinction has a price (about 420 words)

- **Point:** this is the answer to the central question. Model error remains wherever the next token depends on something the model has not represented.
- **Reasoning, on the small world of Figure 2:**
  1. The next token is caused by something: who is speaking, what a variable was set to, what a sum comes to. The ideal predictor averages over what could have caused the text so far, weighted by its posterior, then predicts. (Exact link to Bayes: the posterior predictive.) In the small world the speaker is never named. After three uses of "big", the ideal predictor has inferred which speaker it probably is and expects "big" again with probability 0.79.
  2. A predictor that cannot tell two situations apart pays whenever they lead to different next tokens. Ignoring a ten-valued code costs $f\log_2 10$ bits per passage, where $f$ is how often the code is needed again. At $f$ = 1 that is 3.3 bits, and at $f$ = 0.05 it is 0.17. Ignoring a detail that never returns costs nothing.
  3. So the loss gives a reason to represent every distinction that changes the continuation, in proportion to how often it does. Rare distinctions are cheap to get wrong.
- `<Check>` 2 before the figure.
- **Predicting a text can be harder than writing it.** Ingrid's brother could work out 24 on paper and write down only the result. The predictor sees only what came before, and has to supply the result at the point where it is written. Show it as a small two-row `DataTable`, cost of "24" for the 0.5B / 1.5B model: after "The number of positive divisors of 360 is", 1.93 / 2.12 bits; after the same sentence with "(3+1)(2+1)(1+1) = 4 × 3 × 2 =" written out, 0.00 / 0.00. Wherever the working is missing from the page, the loss rewards doing it internally. Do not name the later technique of writing steps; link forward to `chain-of-thought` in one clause.
- **Figure:** 2.

### 5. A demand is not a guarantee (about 330 words)

- **Point:** the objective says what would be rewarded. Whether a model gets there is a separate question.
- **Reasoning:** almost every long context is new, so stored continuations rarely apply, and a general procedure removes more loss per parameter than a stored case. That creates the demand. An n-gram model fitted to the same objective would never learn the divisor rule. Whether the demand is met depends on architecture, capacity, data and optimizer, the subjects of the next two sections of the course.
- **What one size step changed (Figure 3):** over the passage the larger model saves 49.2 bits on some tokens and loses 25.8 on others, a net gain of 23.4. The first time the rule is applied, it saves about 14 bits, most of them on the "4" (10.0 to 2.2, counting the space before it) and the "2" (9.1 to 5.4). The second time, on "3 × 3 = 9", it does worse by about 3: it puts 69% on 6 for the first 3. Much of the rest of the gain is on numbers copied or formatted and on wording. Better on average, uneven in detail. One passage shows how to read a loss difference; it does not measure the models.
- **Evidence that representations of the source can form:** one sentence each, both small synthetic settings. A network trained only on Othello move sequences developed a representation of the board that could be edited to change its predictions (Li et al.). Small transformers trained on a known hidden process represent the ideal predictor's belief about the hidden state (Shai et al.).
- **Evidence for the limit:** Vafa et al. trained sequence models on game, logic and navigation data. They passed standard diagnostics, and yet their implied world models were far less coherent than they looked and broke on slightly changed tasks. That is consistent with the small world: an error that is rarely exposed costs little.
- **Figure:** 3.

### 6. Probable is not the same as correct (about 180 words)

- **Point:** the objective is fidelity to a distribution of text. Truth and usefulness come along only as far as they make text predictable.
- **Reasoning:** where the text contains errors, jokes and fiction, the ideal predictor reproduces them at their rate, in the contexts where they occur. The finished model is a conditional distribution: what it says depends on which kind of document the context looks like.
- **Example:** McCoy et al. asked GPT-4 to decode a simple cipher. Accuracy was 51% when the answer was a high-probability word sequence and 13% when it was a low-probability one, although the task is deterministic. https://arxiv.org/abs/2309.13638
- Do not list what the signal leaves unspecified. That is the job of later lessons.
- **Figure:** none.

### 7. Every later stage changes the signal (about 150 words)

- **Point:** orientation. Pretraining is one stage of several. What distinguishes the stages is the signal being optimized.
- **Reasoning:** go through Figure 4 in three or four sentences, by signal first: the next token of existing text; demonstrations of good answers; comparisons between two answers; a reward from a checker or a judge. Olmo 3 32B is the example because its schedule is public: about 47 days of pretraining (including mid-training and long context) and about 9 of later stages, on a cluster of 1,024 GPUs. https://arxiv.org/abs/2512.13961
- Then the hand-off.
- **Figure:** 4.

## Figures

Forms: guessing game on annotated real text (1), operable small world with exact loss (2), difference map with a cumulative strip (3), timeline (4).

### Figure 1 (signature): What one passage costs, token by token

- **Shown:** the Ingrid passage as large running text (not small chips), 88 tokens, each revealed token with a background from `--seq-lo` to `--seq-hi` by surprisal. Below it, a strip of thin bars in reading order, heights in bits, with a running total. Selecting a revealed token opens a panel with the model's top 3 guesses as horizontal bars, the true token's probability and rank, its cost in bits and the entropy of the prediction.
- **Initial state:** the first 15 tokens (through "has.") revealed and shaded, with the panel open on " div", the most expensive of them (17.6 bits for the 1.5B model). The rest of the text and its bars are hidden, and the space it will take is not marked with any words. The first stop is ready.
- **Reader changes:**
  - *Guess:* at seven stops the reader picks from four options (the model's top guesses plus the true token), then sees the distribution and the model's cost. Between stops the text fills in by itself. Stops: " fact", " exponent", "4", the "2" after "4 × 3 ×", "2" of "24", the second " In", "9". Do not score the reader in bits, because a single pick is not a distribution; show only "you / model's first guess / actual".
  - "Reveal all" ends the game at any time. After the last stop or "Reveal all", the whole passage is shaded and every token can be selected, and the panel rests on the "2" after "4 × 3 ×".
  - Model toggle 0.5B / 1.5B, available once everything is revealed; the game uses 1.5B.
  - A readout of bits so far against raw bits (8 per byte).
- **Computed / sourced / illustrative:** all probabilities measured by us from Qwen2.5 0.5B and 1.5B (base), embedded as JSON below. The passage was written for this lesson, so say so: it shows a mechanism and is not a sample of web text. Source link: https://huggingface.co/Qwen/Qwen2.5-1.5B
- **Notice:** cost collects where the text could have gone elsewhere: "divisors" (what is this about?), "factored" (what will he do?). The first "Ingrid" costs 18.4 bits, the second 2.5. The "24" is nearly free, because the product beside it already determines it.
- **Build notes:** tokens arrive as fragments ("In"+"grid", " fact"+"ored", " div"+"isors", single digits), so join them visually with no gap and keep each selectable. The caption says that the pieces are the model's own tokens and that the next lesson explains them. Do not use `Tokens` chips here; `tokens-and-sampling` uses that look. On mobile the bar strip shrinks to 3px bars. Colour alone must not carry the value: the selected token shows its number.

### Figure 2: What it costs to ignore something

- **Shown:** left, a generated passage from a small text source, with the tokens affected by each hidden fact underlined. Right, one horizontal stacked bar, expected bits per passage: the floor (`--neutral`), then one segment for each distinction the predictor ignores.
- **The source:** a passage states a code (10 equally likely digits) and a box colour (4 equally likely). Then come 12 slots where the speaker writes "big" or "large". There are two speakers, equally likely and never named: one writes "big" 80% of the time, the other 20%. In a share $f$ of passages, a last line asks for the code again and gives it. Which kind of passage it is counts as known, so it costs nothing.
- **Reader changes:** three toggles, "tracks the code", "tracks the speaker", "tracks the colour", and one slider, $f$ from 0 to 1. "New passage" redraws the text; the bar is exact and does not move.
- **Computed exactly in the browser, bits per passage:** floor = $\log_2 10 + 2 + 9.624$ = 14.946, where 9.624 is the entropy of the 12 words with the speaker unknown (a sum over the count of "big"). Ignoring the code adds $f\log_2 10$. Ignoring the speaker means giving both words 50% each time and adds 12 − 9.624 = 2.376. Ignoring the colour adds 0.
- **Initial state:** code and colour ignored, speaker tracked, $f$ = 0.5: floor 14.95 plus 1.66.
- **Notice:** the colour toggle never moves the bar, although the colour is stated as clearly as the code. The code's segment shrinks to nothing as it stops being needed. No setting goes below the grey part.
- **Label:** `illustrative="Exact calculation on an invented source"`. The caption says that the toggles describe the predictor and say nothing about whether training would find it.

### Figure 3: What one size step changed

- **Shown:** the whole passage again as running text, each word tinted blue where the 1.5B model pays less than the 0.5B model and red where it pays more, neutral near zero. Below it, a strip of the cumulative saving in reading order, ending at 23.4 bits.
- **Merging:** add up fragments before comparing: word pieces, and each number or power with the space before it. Punctuation stays separate. The two models place the uncertainty at different points inside a word, and comparing fragments would show that as gain and loss. Example: "with" gains 4.6 bits and the "36" after it loses 4.8.
- **Reader changes:** selects a word for both models' cost and top guesses; filters to "rule, first use" (exponent, 4, 3, 2, 24) or "rule, second use" (3, 3, 9). Everything outside the filter dims but stays visible.
- **Computed** from the JSON below. Check values after merging, bits for 0.5B and 1.5B: "4" 9.95, 2.20; "2" 9.09, 5.39; "exponent" 2.26, 0.48; first "3" of "3 × 3" 3.91, 8.11; second "3" 2.89, 0.43; "9" 0.02, 1.09; "divisors" 13.01, 17.62. First use of the rule: saves 13.9. Second use: loses 2.8.
- **Notice:** the same rule is applied twice in the passage, and the larger model improves only on the first. The caption says that the filter is our grouping and that one passage is an example.

### Figure 4: The pipeline, by signal

- **Shown:** a horizontal timeline of Olmo 3 32B, segment widths proportional to reported days, about 56 in total. Segments are labelled by signal, with the stage's name second. Selecting a segment shows input, signal and output in one line each.
- **Segments (reported):**
  - Next token of existing text: pretraining, 5.5T tokens, about 9.5 days on 512 GPUs, then 35 days on 1,024; mid-training about 1.5 days (two parallel 100B-token runs, merged); long-context stage about 1 day.
  - Next token of demonstrations (supervised fine-tuning): about 2 days, of which 36 hours of training and about 12 of evaluation, merging and checks.
  - Comparisons between two answers (direct preference optimization, DPO): "multiple days", with 18 hours per learning-rate sweep, extended by cluster instability, no total given.
  - A reward from a checking program or a model acting as judge (reinforcement learning, RL): about 5 days for the final runs, including at least a day lost to instability.
- **Sourced:** the report. The DPO width is inferred as the remainder of "about 9 days" (about 2) and must be drawn hatched and labelled "inferred". The caption says that days are wall-clock time, not compute, since later stages used fewer GPUs per job.
- **Notice:** four different signals, and the first takes over 80% of the time.
- Keep it small. Do not include a column for what each signal misses.

## Terms introduced here

| Key | Term | Definition |
|---|---|---|
| `autoregressive` | Autoregressive model | A model that gives a sequence its probability one token at a time, each conditioned on everything before it: $p(x)=\prod_t p(x_t \mid x_{<t})$. |
| `next-token-loss` | Next-token loss | The average of $-\log p$ over the tokens that actually came next. Also called cross-entropy loss. Lower means the text was better predicted. Measured in bits (log base 2) or nats (natural log); 1 nat = 1.44 bits. |
| `surprisal` | Surprisal | The cost of one outcome, $-\log_2 p$ bits. A token given probability 1/8 costs 3 bits. |
| `entropy-floor` | Entropy floor | The part of the loss that comes from real uncertainty in the text's source. Even a perfect predictor pays it. |
| `model-error` | Model error | The part of the loss above the entropy floor, caused by the model's probabilities differing from the true ones. Training can reduce only this part. |
| `perplexity` | Perplexity | The loss exponentiated, $2^{\text{bits per token}}$: the number of equally likely options that would be as hard to predict. |
| `pretraining` | Pretraining | The first and usually longest training stage, in which the model learns to predict the next token of a very large body of existing text. |

"Post-training" is defined in `supervised-fine-tuning`; here write "the later stages". Say "training text", since "corpus" is defined in `web-to-corpus`. "Token" is used in plain words and linked forward; the term is owned by `tokens-and-sampling`.

## Terms and ideas assumed

None from earlier lessons. From the reader's background: MLE, cross-entropy, entropy, KL divergence, softmax, posterior predictive.

## Misconceptions to correct

1. **"It only learns surface statistics, because it only predicts the next word."** The target is one token, but the best prediction of it can depend on anything in the context, including a calculation.
2. **"A loss of zero is the goal."** The floor is above zero, and unknown for real text.
3. **"Predicting well proves understanding."** Good average prediction is compatible with an incoherent internal model (Vafa et al.).

## Check prompts

1. (Opening, before Figure 1) *A text factors 12 as 2^2 × 3 and goes on: "(2+1)(1+1) = 3 × 2 = 6". Which should be harder to predict, the 3 or the 6?* Answer: the 3. It requires applying "add one to each exponent". Once the product is written, the 6 is determined. (The passage's own numbers are avoided, so the game is not spoiled.)
2. (Section 4, before Figure 2) *Two contexts are identical except for the value assigned to a variable 300 tokens earlier. When does the loss give the model a reason to remember that value?* Answer: only if some later token depends on it. If the value changes the distribution of a continuation, a model that ignores it pays the difference, weighted by how often that happens. If nothing later depends on it, there is no gradient towards keeping it.

## Self-test questions

1. **A model predicts one token at a time. In what sense is it still a model of whole documents?** By the chain rule, the product of its next-token probabilities is a probability for the entire document, with nothing lost. Minimizing summed next-token loss is maximum likelihood over documents.
2. **Two models score 2.0 and 1.8 bits per token on the same text. What does this say in terms of compression, and what does it not say?** With arithmetic coding the second would encode the text in 10% fewer bits, not counting the model. It does not say how far either is from perfect, because the entropy floor of the text is unknown.
3. **After "I flipped a coin and it came up", a model gives heads 69%. Is that model error?** Against real coin flips, yes. Against the text it was trained on, possibly not: the word was chosen by a writer, and writers may prefer heads. The floor and the right probabilities belong to the process that produced the text.
4. **Why can predicting a text demand more than writing it did?** The writer may have worked out a result elsewhere and written down only the answer. The predictor sees only the preceding text and must supply the answer at that point. "24" costs a small model about 2 bits after "The number of positive divisors of 360 is", and almost nothing once "4 × 3 × 2 =" is on the page.
5. **Most long contexts are new, so a general procedure saves more loss per parameter than stored cases. Does it follow that training will find the procedure?** No. That shows what the objective rewards. An n-gram model fitted to the same objective never learns a divisor rule. Whether a network does depends on its architecture, capacity, data and optimizer.
6. **A network trained on game transcripts nearly always predicts legal moves. Can you conclude that it represents the rules coherently?** No. The loss charges for a missed distinction in proportion to how often it matters in the data, so rare errors are cheap. Vafa et al. found models that passed such tests, while their implied world models were incoherent and failed on slightly altered tasks.

## Contested or unknown

- The entropy floor of real text. Shannon's bounds concern letters, one book and one reader. OpenAI made the same point about code in November 2026 ("we do not know what the inherent entropy of the data is"): https://openai.com/index/perplexity-and-intelligence/ (used in detail in `loss-and-capability`; at most one clause here).
- How coherent the internal models of large language models are. Othello and hidden-process results come from small networks on synthetic data.
- Whether prediction loss alone could lead to any given ability is open. Do not argue it; `loss-and-capability` treats loss against ability.

## Optional depth

One block. **`<Deeper title="How a predictor becomes a compressor">`** Arithmetic coding in about 120 words: start with [0, 1), split it in proportion to the next-token probabilities, keep the slice of the actual token, repeat. The final width is the product of the probabilities, that is $p(x)$, and naming a point inside an interval of width $p$ takes about $-\log_2 p$ bits. The decoder runs the same model to recover the slices. The model's size is the hidden cost.

## Hand-off

We have a table of probabilities over "pieces of text" and a loss that rewards good tables. Two things were left vague: what the pieces are, and how a table of probabilities becomes a paragraph. The next lesson takes both, and the second changes what the model is: sampled repeatedly, it defines a distribution over whole answers.

## Sources

| Title | Authors | Year | URL | Supports |
|---|---|---|---|---|
| Language Modeling Is Compression | Delétang et al. | 2023 (ICLR 2024) | https://arxiv.org/abs/2309.10668 | Prediction and compression equivalence; enwik9 rates in Table 1 |
| Prediction and Entropy of Printed English | C. E. Shannon | 1951 | https://languagelog.ldc.upenn.edu/myl/Shannon1950.pdf | Bounds of 0.6 and 1.3 bits per letter at 100 letters (p. 64) |
| Emergent World Representations (Othello) | Li et al. | 2022 | https://arxiv.org/abs/2210.13382 | A board representation that can be edited to change predictions |
| Transformers represent belief state geometry in their residual stream | Shai et al. | 2024 | https://arxiv.org/abs/2405.15943 | Beliefs over hidden states represented in activations |
| Evaluating the World Model Implicit in a Generative Model | Vafa et al. | 2024 | https://arxiv.org/abs/2406.03689 | Good diagnostics with incoherent world models |
| Embers of Autoregression | McCoy et al. | 2023 | https://arxiv.org/abs/2309.13638 | 51% against 13% on the cipher task |
| Olmo 3 | Olmo Team | 2025 | https://arxiv.org/abs/2512.13961 | Stage durations and signals |
| Qwen2.5 Technical Report | Qwen Team | 2024 | https://arxiv.org/abs/2412.15115 | The model family measured here |
| CS336: Language Modeling from Scratch | Stanford | 2026 | https://cs336.stanford.edu/ | Further study only; no claim rests on it |

**Verification status.** Read in full text: Delétang (Table 1 and section 3), Olmo 3 (timeline section), Shannon (pages 50-64 of the scan). From the abstract only: Li, Shai, Vafa, McCoy. Open those papers before adding any detail beyond the sentences above.

**Departure from the curriculum's figure idea.** The curriculum expects names, numbers and the "24" to carry the loss. When measured, the "24" costs 0.1 to 0.8 bits once the product is written. The cost sits on the first name, the topic, the choice of wording and the factors 4 and 2. The outline follows the measurement.

## Measured data (for figures 1 and 3, and sections 3 and 4)

Measured on 2026-12-28 with Hugging Face `transformers`, float16, `<|endoftext|>` prepended as the start token. Models: `Qwen/Qwen2.5-0.5B` (commit `060db649`) and `Qwen/Qwen2.5-1.5B` (commit `8faed761`), both base models. Surprisal of token *i* is $-\log_2$ of its probability given all earlier tokens. Small differences on another device are expected.

Passage (208 bytes, 88 tokens): `Ingrid asked her brother how many divisors 360 has. He factored it, 360 = 2^3 × 3^2 × 5, added one to each exponent, and multiplied: 4 × 3 × 2 = 24. Ingrid checked with 36 = 2^2 × 3^2 and got 3 × 3 = 9.`

Totals: 0.5B 236.2 bits (2.68 per token), 1.5B 212.8 bits (2.42 per token). Tokens above 3 bits: 27 (84% of bits) and 25 (87%). Tokens under 0.1 bit: 30 and 31.

After "I flipped a fair coin and it came up", probabilities of heads / tails: 0.5B .874 / .089, 1.5B .693 / .259.

Cost of "24" by context (bits, 0.5B / 1.5B). Section 4 uses the first and last rows:

| Context | 0.5B | 1.5B |
|---|---|---|
| The number of positive divisors of 360 is | 1.93 | 2.12 |
| 360 = 2^3 × 3^2 × 5. The number of positive divisors of 360 is | 3.43 | 4.66 |
| … is (3+1)(2+1)(1+1) = | 2.25 | 1.30 |
| … is (3+1)(2+1)(1+1) = 4 × 3 × 2 = | 0.00 (P = .9995) | 0.00 (P = .9972) |

The factorization alone does not make the answer cheaper for these models. Say so in one sentence.

Token rows: `[token, surprisal in bits, entropy of the prediction in bits, rank of the true token, [[top guess, probability] × 3]]`

Qwen/Qwen2.5-0.5B:

```json
[
["In",7.53,6.33,20,[["Human",0.386],["import",0.052],["#",0.042]]],
["grid",14.89,7.6,1692,[[" the",0.207],[" a",0.12],[" this",0.051]]],
[" asked",11.97,9.26,472,[[" is",0.077],[" has",0.065],[" B",0.038]]],
[" her",3.98,7.59,2,[[" the",0.12],[" her",0.063],[" a",0.061]]],
[" brother",6.08,6.82,14,[[" friend",0.14],[" friends",0.084],[" mother",0.077]]],
[" how",4.93,7.17,6,[[" to",0.13],[" for",0.099],[",",0.098]]],
[" many",1.26,2.2,1,[[" many",0.418],[" old",0.375],[" much",0.113]]],
[" div",12.98,8.44,671,[[" times",0.039],[" hours",0.035],[" eggs",0.032]]],
["isors",0.03,0.17,1,[["isors",0.978],["iders",0.02],["isi",0.0]]],
[" ",5.3,4.96,9,[[" her",0.161],[" the",0.161],[" she",0.156]]],
["3",3.4,3.77,4,[["1",0.204],["2",0.145],[" $",0.108]]],
["6",2.4,4.08,1,[["6",0.19],["0",0.187],[" has",0.094]]],
["0",4.51,1.78,3,[[" has",0.732],[" had",0.118],["0",0.044]]],
[" has",0.56,1.9,1,[[" has",0.677],[" had",0.142],["0",0.092]]],
[".",0.89,3.11,1,[[".",0.539],[",",0.192],[" and",0.029]]],
[" He",4.66,4.57,6,[[" Her",0.403],[" She",0.1],[" The",0.052]]],
[" fact",18.43,3.4,1249,[[" replied",0.406],[" said",0.174],[" answered",0.13]]],
["ored",0.01,0.11,1,[["ored",0.991],["ually",0.003],["ured",0.002]]],
[" it",1.79,2.1,2,[[" ",0.53],[" it",0.288],[" the",0.095]]],
[",",4.47,3.99,6,[[" and",0.232],[" as",0.215],[" into",0.103]]],
[" ",6.63,5.66,16,[[" and",0.284],[" but",0.079],[" said",0.06]]],
["3",2.12,1.89,2,[["2",0.605],["3",0.23],["1",0.052]]],
["6",0.12,0.79,1,[["6",0.921],[",",0.011],["^",0.009]]],
["0",0.04,0.29,1,[["0",0.975],[" =",0.006],["=",0.005]]],
[" =",0.74,1.67,1,[[" =",0.598],["=",0.341],[" ",0.004]]],
[" ",0.08,0.57,1,[[" ",0.949],[" (",0.009],[" $",0.006]]],
["2",0.19,0.85,1,[["2",0.875],["3",0.049],["1",0.032]]],
["^",2.25,3.96,2,[["3",0.213],["^",0.21],["2",0.109]]],
["3",0.08,0.32,1,[["3",0.949],["2",0.047],["4",0.004]]],
[" ×",4.9,1.96,4,[[" *",0.692],["*",0.111],[" x",0.057]]],
[" ",0.05,0.28,1,[[" ",0.964],["3",0.029],["5",0.002]]],
["3",0.01,0.04,1,[["3",0.996],["5",0.003],[" ",0.0]]],
["^",0.03,0.18,1,[["^",0.979],[" ×",0.017],["�",0.001]]],
["2",0.1,0.38,1,[["2",0.932],["3",0.066],["4",0.001]]],
[" ×",0.05,0.36,1,[[" ×",0.963],[".",0.013],["×",0.008]]],
[" ",0.03,0.19,1,[[" ",0.978],["5",0.018],["7",0.0]]],
["5",0.0,0.0,1,[["5",1.0],["3",0.0],[" ",0.0]]],
[",",4.25,2.08,3,[[".",0.448],["^",0.395],[",",0.053]]],
[" added",13.13,3.31,204,[[" and",0.565],[" so",0.145],[" then",0.046]]],
[" one",2.38,3.16,2,[[" ",0.195],[" one",0.192],[" up",0.172]]],
[" to",0.18,1.08,1,[[" to",0.88],[" for",0.022],[" factor",0.019]]],
[" each",0.26,1.08,1,[[" each",0.835],[" the",0.089],[" it",0.029]]],
[" exponent",2.26,2.33,3,[[" of",0.35],[" factor",0.291],[" exponent",0.209]]],
[",",4.38,2.26,4,[[" and",0.577],[" in",0.233],[" of",0.054]]],
[" and",0.28,1.37,1,[[" and",0.826],[" ",0.077],[" got",0.024]]],
[" multiplied",0.92,2.93,1,[[" multiplied",0.527],[" then",0.261],[" written",0.019]]],
[":",2.41,2.82,3,[[".",0.373],[" the",0.261],[":",0.188]]],
[" ",3.35,0.95,2,[[" (",0.858],[" ",0.098],[" \\",0.017]]],
["4",6.6,1.47,6,[["3",0.69],["2",0.214],["5",0.022]]],
[" ×",0.37,1.7,1,[[" ×",0.774],["×",0.059],["!",0.04]]],
[" ",0.01,0.05,1,[[" ",0.996],[" (",0.0],[" ",0.0]]],
["3",0.09,0.5,1,[["3",0.939],["4",0.019],["7",0.01]]],
[" ×",0.02,0.14,1,[[" ×",0.987],["×",0.005],[" �",0.003]]],
[" ",0.0,0.02,1,[[" ",0.999],["5",0.001],[" X",0.0]]],
["2",9.09,0.04,2,[["6",0.997],["2",0.002],["5",0.001]]],
[" =",1.98,1.1,2,[[" ×",0.72],[" =",0.253],["×",0.008]]],
[" ",0.03,0.27,1,[[" ",0.977],["2",0.005],["1",0.004]]],
["2",0.75,1.1,1,[["2",0.594],["4",0.389],["1",0.012]]],
["4",0.0,0.0,1,[["4",1.0],[" ×",0.0],["0",0.0]]],
[".",0.18,1.04,1,[[".",0.882],[",",0.038],[".\n",0.023]]],
[" In",2.52,4.77,1,[[" In",0.175],[" ",0.162],[" She",0.143]]],
["grid",0.05,0.44,1,[["grid",0.963],["gr",0.009],[" the",0.005]]],
[" checked",9.76,5.39,70,[[" was",0.163],[" said",0.131],[" replied",0.087]]],
[" with",7.98,2.15,12,[[" her",0.657],[" the",0.112],[" his",0.096]]],
[" ",4.93,3.36,5,[[" her",0.404],[" a",0.206],[" another",0.118]]],
["3",1.63,2.62,1,[["3",0.323],["2",0.215],["1",0.199]]],
["6",0.21,1.3,1,[["6",0.865],["0",0.019],["4",0.015]]],
[" =",13.77,0.45,27,[["0",0.954],["1",0.012],["5",0.008]]],
[" ",0.09,0.73,1,[[" ",0.938],[" (",0.012],[" ?",0.004]]],
["2",0.06,0.33,1,[["2",0.962],["3",0.018],["6",0.009]]],
["^",0.07,0.42,1,[["^",0.953],[" ×",0.024],["4",0.003]]],
["2",0.07,0.28,1,[["2",0.955],["3",0.043],["4",0.001]]],
[" ×",0.02,0.13,1,[[" ×",0.988],["×",0.003],[" x",0.003]]],
[" ",0.02,0.09,1,[[" ",0.989],["3",0.01],[" (",0.0]]],
["3",0.0,0.01,1,[["3",0.999],["5",0.0],["9",0.0]]],
["^",0.02,0.14,1,[["^",0.983],[" ×",0.015],[",",0.001]]],
["2",0.0,0.03,1,[["2",0.998],["3",0.001],["1",0.001]]],
[" and",4.03,2.58,4,[[" ×",0.413],[",",0.259],[".",0.143]]],
[" got",2.1,3.49,2,[[" found",0.402],[" got",0.233],[" ",0.093]]],
[" ",0.34,0.95,1,[[" ",0.792],[" the",0.18],[" a",0.014]]],
["3",3.57,2.91,5,[["1",0.26],["5",0.196],["6",0.131]]],
[" ×",0.48,1.76,1,[[" ×",0.718],["0",0.083],[" +",0.06]]],
[" ",0.0,0.01,1,[[" ",0.999],["2",0.0],[" (",0.0]]],
["3",2.89,1.29,2,[["2",0.739],["3",0.135],["4",0.086]]],
[" =",0.69,1.15,1,[[" =",0.621],[" ×",0.36],[".",0.006]]],
[" ",0.01,0.05,1,[[" ",0.995],["9",0.005],[" +",0.0]]],
["9",0.01,0.07,1,[["9",0.993],["2",0.005],["3",0.001]]],
[".",0.52,2.03,1,[[".",0.698],[",",0.119],[";",0.048]]]
]
```

Qwen/Qwen2.5-1.5B:

```json
[
["In",6.68,5.65,14,[["Human",0.432],["import",0.052],["#",0.043]]],
["grid",11.69,7.6,225,[[" the",0.172],[" this",0.088],[" a",0.066]]],
[" asked",10.87,9.82,218,[[" is",0.049],[",",0.033],["'s",0.027]]],
[" her",3.24,6.87,2,[[" the",0.15],[" her",0.106],[" me",0.063]]],
[" brother",6.17,6.9,16,[[" students",0.116],[" friends",0.067],[" son",0.048]]],
[" how",5.03,5.7,7,[[" to",0.282],[",",0.087],[" if",0.08]]],
[" many",0.88,1.98,1,[[" many",0.543],[" old",0.286],[" much",0.087]]],
[" div",17.62,8.26,3445,[[" cars",0.034],[" toys",0.031],[" apples",0.029]]],
["isors",0.0,0.03,1,[["isors",0.998],["iders",0.001],["i",0.0]]],
[" ",3.69,4.6,5,[[" the",0.183],[" of",0.156],[" he",0.109]]],
["3",3.47,3.54,4,[[" $",0.274],["2",0.149],["1",0.147]]],
["6",1.78,3.11,1,[["6",0.292],["0",0.238],["2",0.111]]],
["0",1.98,2.98,2,[[" has",0.375],["0",0.254],[" and",0.093]]],
[" has",1.12,2.23,1,[[" has",0.46],["0",0.347],[" had",0.086]]],
[".",0.63,2.68,1,[[".",0.646],[",",0.092],[".\n",0.053]]],
[" He",4.42,5.39,7,[[" Her",0.244],[" ",0.079],[" She",0.078]]],
[" fact",19.2,4.04,2054,[[" replied",0.296],[" answered",0.217],[" said",0.166]]],
["ored",0.0,0.01,1,[["ored",1.0],["oring",0.0],["ually",0.0]]],
[" it",2.59,1.5,2,[[" ",0.735],[" it",0.167],[" the",0.035]]],
[",",6.88,2.28,7,[[" as",0.544],[" into",0.223],[" and",0.081]]],
[" ",4.33,4.89,3,[[" and",0.373],[" found",0.052],[" ",0.05]]],
["3",0.62,1.96,1,[["3",0.652],["2",0.17],[" $",0.047]]],
["6",0.04,0.27,1,[["6",0.975],["*",0.005],["x",0.004]]],
["0",0.0,0.04,1,[["0",0.998],[" =",0.001],["=",0.0]]],
[" =",0.58,1.3,1,[[" =",0.67],["=",0.292],[" is",0.007]]],
[" ",0.09,0.48,1,[[" ",0.937],[" (",0.044],["2",0.007]]],
["2",0.1,0.52,1,[["2",0.936],["3",0.019],["1",0.018]]],
["^",0.3,1.54,1,[["^",0.813],["*",0.03],["4",0.028]]],
["3",0.06,0.42,1,[["3",0.961],["4",0.013],["2",0.009]]],
[" ×",4.55,2.58,4,[[" *",0.535],["*",0.14],[" x",0.137]]],
[" ",0.06,0.31,1,[[" ",0.959],["3",0.033],["5",0.005]]],
["3",0.01,0.05,1,[["3",0.995],["2",0.002],[" ",0.002]]],
["^",0.02,0.15,1,[["^",0.987],["2",0.003],["²",0.002]]],
["2",0.02,0.14,1,[["2",0.986],["3",0.01],["1",0.001]]],
[" ×",0.05,0.3,1,[[" ×",0.968],["×",0.019],[" *",0.002]]],
[" ",0.02,0.14,1,[[" ",0.985],["5",0.012],["\n",0.0]]],
["5",0.0,0.03,1,[["5",0.998],[" ",0.001],["3",0.0]]],
[",",3.81,0.99,2,[["^",0.844],[",",0.071],[".",0.037]]],
[" added",12.01,1.58,57,[[" and",0.817],[" then",0.075],[" so",0.016]]],
[" one",1.4,1.54,2,[[" ",0.561],[" one",0.379],[" the",0.016]]],
[" to",0.15,0.75,1,[[" to",0.904],[" more",0.033],[" plus",0.031]]],
[" each",0.03,0.21,1,[[" each",0.98],[" the",0.006],[" every",0.004]]],
[" exponent",0.48,1.17,1,[[" exponent",0.715],[" of",0.251],[" power",0.013]]],
[",",0.99,1.89,1,[[",",0.505],[" and",0.347],[" to",0.053]]],
[" and",0.39,1.26,1,[[" and",0.765],[" multiplied",0.155],[" then",0.051]]],
[" multiplied",0.27,1.2,1,[[" multiplied",0.828],[" then",0.097],[" got",0.027]]],
[":",3.85,3.17,7,[[" the",0.306],[".",0.132],[" them",0.132]]],
[" ",1.86,2.0,2,[[" (",0.603],[" ",0.276],[" \\",0.024]]],
["4",0.34,1.27,1,[["4",0.788],["3",0.069],["2",0.062]]],
[" ×",0.14,0.68,1,[[" ×",0.908],["(",0.041],["×",0.025]]],
[" ",0.01,0.08,1,[[" ",0.993],[" (",0.005],[" X",0.001]]],
["3",0.0,0.01,1,[["3",1.0],["4",0.0],[" ",0.0]]],
[" ×",0.0,0.02,1,[[" ×",0.999],["×",0.001],[" x",0.0]]],
[" ",0.0,0.04,1,[[" ",0.997],[" X",0.002],["5",0.0]]],
["2",5.39,1.45,4,[["6",0.626],["1",0.269],["5",0.057]]],
[" =",0.38,1.24,1,[[" =",0.769],[" ×",0.177],["=",0.009]]],
[" ",0.02,0.22,1,[[" ",0.985],["1",0.001],[" <",0.001]]],
["2",0.13,0.6,1,[["2",0.914],["1",0.045],["4",0.023]]],
["4",0.0,0.05,1,[["4",0.997],[" ×",0.001],["^",0.0]]],
[".",0.25,1.36,1,[[".",0.841],[" div",0.038],[",",0.025]]],
[" In",2.52,4.59,2,[[" How",0.203],[" In",0.174],[" What",0.144]]],
["grid",0.01,0.06,1,[["grid",0.996],[" the",0.0],[" grid",0.0]]],
[" checked",9.17,5.03,53,[[" knew",0.213],[" was",0.191],[" thought",0.102]]],
[" with",3.35,2.83,2,[[" her",0.557],[" with",0.098],[" the",0.084]]],
[" ",8.77,1.54,9,[[" her",0.831],[" a",0.046],[" the",0.025]]],
["3",2.13,2.58,2,[["2",0.409],["3",0.229],["1",0.146]]],
["6",0.7,2.42,1,[["6",0.615],["5",0.144],["7",0.068]]],
[" =",14.25,1.46,35,[["1",0.582],["0",0.353],["2",0.03]]],
[" ",0.01,0.11,1,[[" ",0.99],[" (",0.006],["2",0.001]]],
["2",0.18,0.77,1,[["2",0.885],["6",0.042],["4",0.028]]],
["^",0.07,0.36,1,[["^",0.954],[" ×",0.029],["2",0.008]]],
["2",0.01,0.06,1,[["2",0.995],["1",0.003],["3",0.001]]],
[" ×",0.02,0.15,1,[[" ×",0.986],["×",0.008],[" *",0.002]]],
[" ",0.01,0.05,1,[[" ",0.996],["3",0.003],[" X",0.0]]],
["3",0.0,0.01,1,[["3",0.999],["2",0.001],["5",0.0]]],
["^",0.0,0.02,1,[["^",0.998],[" ×",0.001],["²",0.0]]],
["2",0.01,0.07,1,[["2",0.994],["1",0.003],["3",0.001]]],
[" and",3.96,1.68,3,[[" ×",0.67],[",",0.198],[" and",0.064]]],
[" got",5.05,4.14,9,[[" ",0.34],[" found",0.133],[" her",0.064]]],
[" ",0.94,1.61,1,[[" ",0.521],[" the",0.406],[" a",0.02]]],
["3",7.17,1.4,6,[["6",0.686],["8",0.219],["1",0.036]]],
[" ×",1.02,3.45,1,[[" ×",0.492],[".",0.113],[",",0.072]]],
[" ",0.01,0.06,1,[[" ",0.996],["2",0.001],[" (",0.001]]],
["3",0.42,1.17,1,[["3",0.746],["2",0.161],["4",0.072]]],
[" =",0.23,0.69,1,[[" =",0.851],[" ×",0.141],["=",0.002]]],
[" ",0.01,0.07,1,[[" ",0.996],["3",0.001],["6",0.0]]],
["9",1.08,1.17,2,[["6",0.51],["9",0.472],["3",0.006]]],
[".",1.02,2.31,1,[[".",0.494],[",",0.319],[" div",0.037]]]
]
```
