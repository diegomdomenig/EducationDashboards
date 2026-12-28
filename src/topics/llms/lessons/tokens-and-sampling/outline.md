# Tokens and sampling: from probabilities to text

- **id:** `tokens-and-sampling`
- **Central question:** What are the units a model predicts, and what does the model define once you sample from it repeatedly?
- **Last checked:** 2026-12-28
- **The argument in one line:** a tokenizer fixes the units, a loop turns next-token probabilities into text, the loop therefore defines one distribution over whole responses, the prompt chooses which distribution you get, and sampling settings reshape it.

Main idea: **the model is a distribution over whole responses.** Sections 5-7 of the course rest on it. The second hard idea is why neither the most probable text nor plain sampling gives text like ours. Tokenization gets at most a third of the words.

## After this lesson the reader can explain

1. How byte-pair encoding builds a vocabulary, and which costs its boundaries create for digits, spelling and languages other than English.
2. How the sampling loop turns a next-token model into a distribution over whole responses, and why "the model's answer" is one draw from it.
3. Why a base model continues documents, so that a prompt is a condition and not an instruction, and how solved examples in the prompt change the distribution with no change to the weights.
4. What temperature and top-p do to that distribution, and why mild cooling can help a right answer that strong cooling eliminates.
5. Two separate reasons why generated text differs from human text: maximizing probability misses typical text even with a perfect model, and sampling an imperfect model accumulates its errors.

## Opening

Ask Qwen2.5 1.5B, a base model, "How many positive divisors does 360 have?" 200 times. One continuation begins "(A) 16 (B) 24 (C) 30" and drifts into a chemistry quiz. Another is a GMAT forum header dated 2017. Another starts a correct factorization. Nine are empty. All 200 came from the same weights and the same prompt. So what is "the model's answer"?

Link back: the previous lesson left a table of probabilities over "pieces of text". Two things have to be settled before it can answer anything: what the pieces are, and what happens when a piece is drawn, appended, and the model is asked again.

(The runs are ours; see "Measured data".)

## Sequence (target about 2,000 words)

### 1. The pieces are chosen before training, by frequency (about 200 words)

- **Point:** a token is an entry in a fixed vocabulary, built by a compression heuristic before the model exists.
- **Reasoning:** characters or bytes make sequences long, and every token costs a step of computation. Whole words leave no way to write a new word. Byte-pair encoding sits between: start from bytes, so that nothing is unwritable, merge the most frequent adjacent pair, and repeat until the vocabulary has the chosen size. Frequent strings end up as one token, and rare ones as several. Qwen2.5's output layer has 151,936 entries. https://huggingface.co/Qwen/Qwen2.5-0.5B/blob/main/config.json
- **Example:** Sennrich et al.'s own toy vocabulary, in the figure: low ×5, lower ×2, newest ×6, widest ×3. https://arxiv.org/abs/1508.07909
- **Special tokens:** reserved entries that ordinary text cannot produce. The important one here marks the end of a document. It gives the model a way to stop, so that a response has an end and can have a probability. Chat markers come later (`supervised-fine-tuning`): one clause, no template shown.
- **Figure:** 1, first tab (merges).

### 2. What the boundaries cost (about 330 words)

- **Point:** the boundaries are invisible in the text and yet decide what is easy for the model.
- **Digits:** GPT-4's tokenizer splits 7560 into 756 and 0, but 7,560 into 7, a comma and 560. In the first form the same digit position falls in different tokens from one number to the next. Singh and Strouse tested addition with the March 2023 versions of GPT-3.5 and GPT-4. Adding commas, which aligns the chunks from the right, raised 8-shot accuracy from 75.6% to 97.8% and from 84.4% to 98.9%. Same models, same sums. In later GPT-4 versions they tested, the gap narrowed and then widened again. https://arxiv.org/abs/2402.14903 Some models, including Qwen2.5, use one token per digit.
- **Spelling:** " strawberry" with a leading space is a single token in GPT-4's tokenizer. The model receives an identifier, so its letters have to be learned as facts about that token. On the spelling task of the CUTE benchmark, a byte-level model scored 99.9% and a Llama 3 model scored 1.1%. Both have 8B parameters and were trained on 1T tokens. https://arxiv.org/abs/2412.09871 (Table 3)
- **Languages:** Article 1 of the Universal Declaration of Human Rights takes 33 tokens in English in all three OpenAI tokenizers tested. In Burmese it takes 726 with GPT-2's, 512 with GPT-4's and 134 with GPT-4o's. A larger vocabulary trained on more languages helps a great deal, and a gap of four remains. Published average over FLORES-200 with GPT-4's tokenizer: 11.7 times English for Burmese and 15.05 for Shan. https://arxiv.org/abs/2305.15425
- **Alternative, one sentence:** byte-level models with learned grouping have matched Llama 3 at equal training compute, up to 8B parameters. Subword tokenizers remain the default in the models this course follows.
- **Figure:** 1, second tab (compare).

### 3. Drawing one token at a time draws a whole response (about 370 words)

- **Point:** the loop defines a distribution over complete responses. This is the main idea.
- **Reasoning:**
  1. The loop: compute probabilities for the next token, draw one, append it, repeat until the end token or a length limit. Drawn text is treated exactly like given text. The model has no other record of having chosen it, and no way to take it back.
  2. By the chain rule from the last lesson, the probability of a response is the product along its path: $p(y\mid x)=\prod_t p(y_t\mid x, y_{<t})$. The responses are the leaves of a tree and their probabilities sum to 1 (given that generation ends).
  3. So the object is $p(y\mid x)$, over whole answers. Accuracy, average length and tone are expectations under it. One answer is one sample.
- **Example, small enough to see whole (Figure 2):** the bare question leads to long and varied text. To get a bare number, show the model three solved cases first (12 has 6, 100 has 9, 84 has 12), then ask about 360. This model writes digits one at a time, so the tree has two levels. First digit: 1 (39%), 2 (37%), 3 (21%). After a 2, a 4 follows with 83%. So P(24) = 0.367 × 0.828 = 30%. The favourite is 18, at 35%. 32 has 11% and 36 has 7%.
- **Consequence to state plainly:** "Does the model know it?" has a graded answer here: 24 comes out about 3 times in 10. Asking once and marking right or wrong discards that. Use a `<Note kind="key">` for "A model is a distribution over whole responses", and say that later training stages work by moving this probability. One sentence, with no method named.
- `<Check>` 1 here.
- **Figure:** 2.

### 4. The prompt chooses the distribution (about 380 words)

- **Point:** a base model continues documents, so a prompt works by being the beginning of one.
- **Reasoning:** return to the opening. After the bare question, the likely documents are quizzes, forum pages and worked solutions, and the model spreads its probability over all of them. Nothing in pretraining marks the text as a request. Change the beginning and you change the kind of document: the weights are the same and the conditional distribution is new.
- **Example (Figure 3, signature):** after the bare question, 43 of 200 continuations state a count within 160 tokens, and 12 of those say 24. Another 77 are still working on it when the limit cuts them off. The remaining 80 are something else, from quizzes to program code, or are empty. Set as an exam question, 118 state a count, but only 20 say 24. After three solved cases the answer is always a plain number.
- **A surprise worth keeping:** solved cases that show the factorization on one line make 24 *less* likely, 17.5% against 30% for bare answers. The model copies the format, writes "(3+1)(2+1)(1+1) =" and then produces 30, 48, 36 or 24. If we also write "4 × 3 × 2 =" for it, 24 has a probability above 99.9%. That last figure is conditional on a product that we supplied: left alone, the model might write a wrong one. Report both as observations and link forward: why written steps change what the same weights can do is the subject of `chain-of-thought`. Do not explain it here.
- **Published anchor:** GPT-3 175B on two-digit addition scored 76.9% with a description only, 99.6% with one solved example and 100% with few-shot prompts. For three digits: 34.2, 65.5 and 80.4. No weights change. https://arxiv.org/abs/2005.14165 (Table 3.9). Present few-shot prompting as an observed fact and say that the mechanism is taken up in `in-context-learning`. Numbers go in prose or a small `DataTable`.
- **Figure:** 3 (signature).

### 5. Reshaping the distribution, and what that cannot do (about 330 words)

- **Point:** temperature and top-p re-weight what the model already believes. They cannot promote an answer the model ranks second.
- **Temperature:** it divides the logits by $T$ before the softmax, so each token's probability becomes proportional to $p_i^{1/T}$. Below 1 this favours the leaders, and at $T\to0$ it becomes greedy decoding.
- **Example, on the 360 tree:** cooling helps 24 at first. It rises from 30% at T = 1 to 40% at 0.5 and 42% at 0.3, because scattered errors such as 32 and 36 lose their share. Then it falls, to 22% at T = 0.05 and to zero at T = 0, where the model says 18 every time. Low temperature removes the scattered errors and keeps the favourite one.
- **Top-p** (nucleus sampling) keeps the smallest set of tokens whose probabilities reach $p$, drops the rest and renormalizes. The reason to drop the tail is that the model's probabilities are least reliable there. It holds tens of thousands of tokens, each unlikely, which together get more probability than they deserve. This is `model-error` from the last lesson, concentrated in one place. And the draws add up: with 2% of the mass in the tail, a 100-token response avoids it only 13% of the time ($0.98^{100}$).
- **Cost:** a correct but unusual token can be dropped too, and every response that needs it becomes impossible.
- **Figure:** 2 again, with its temperature and top-p controls shown.

### 6. Why neither extreme reads like human text (about 390 words)

- **Point:** two different failures. Maximizing probability misses typical text, even with a perfect model. Plain sampling from an imperfect model visits its errors.
- **First failure, in a coin:** toss a coin with 90% heads 100 times. The most probable sequence is all heads, at $2.7\times10^{-5}$. Any particular sequence with 10 tails is far less likely ($7.6\times10^{-15}$), but there are so many that 94% of samples have between 5 and 15 tails. The mode lacks a property that every real sample has. Text is similar: a writer regularly makes choices of low probability because those carry the information.
- **Second failure, same coin:** suppose the model believes tails has 13% instead of 10%. Sampled faithfully, its sequences average 13 tails, too many. Cooling to T = 0.87 brings the average back to 10. Cooling to 0 gives none. One temperature repairs this coin exactly because it has a single error. A language model has a different error in every context, so in text cooling and truncation are only patches.
- **Evidence:** Holtzman et al. (GPT-2 Large, continuing web text), with perplexity scored by the model that generates. Human text had perplexity 12.38. Beam search (which keeps the 16 best partial texts at each step) produced text at 1.48 and greedy decoding at 1.50, with repetition in 28.9% and 73.7% of passages against 0.28% for humans. Plain sampling overshot, at 22.73: a perfect model's samples would match human text, so the excess is the second failure. The authors blame an "unreliable tail". Top-p 0.95 came closest, at 13.13. https://arxiv.org/abs/1904.09751
- **Loops are a further fault of the model:** the same paper finds that the probability of a phrase rises with each repetition, so once a loop starts it feeds itself.
- **Limits of the claim:** it concerns open-ended text. Where there is one right answer, or the output closely follows the input, as in translation, high-probability decoding works well.
- `<Check>` 2 before the figures.
- **Figures:** 4 (coin) and 5 (published decoding results).

## Figures

Forms: live algorithm with token chips (1), operable tree with a curve (2), histogram beside real documents (3), live simulation of coin sequences (4), scatter from a paper that opens onto its texts (5).

### Figure 1: How text becomes tokens

- **Two tabs.** *Build:* BPE run live on the toy vocabulary above. The reader presses "merge" and sees the pair counts, the chosen pair and the words re-segmented. *Compare:* the same content in three tokenizers (GPT-2, GPT-4 `cl100k_base`, GPT-4o `o200k_base`), shown with `Tokens`.
- **Compare items:** 7560 and 7,560; "strawberry" with and without the leading space; Article 1 in seven languages.
- **Computed:** the merges, in the browser. **Measured by us** with `tiktoken`: splits and counts (tables below). Do not load a real tokenizer in the browser; embed the results.
- **Notice:** ends such as "est" merge first because newest and widest share them. A comma changes how a number is cut. The language gap narrows from GPT-2 to GPT-4o but does not close.
- For languages, show counts as bars and only a short stretch of text: tokens that split a character cannot be displayed as characters. Say so in the caption.

### Figure 2: A tree of answers

- **Shown:** the two-level digit tree for the "answers only" prompt. Branch thickness = probability. Leaves are complete answers with their probability at the right, 24 marked with `--good`, and all others neutral. The greedy path is highlighted at all times.
- **One component, placed twice.** In section 3: the tree at T = 1 and "Draw one", which walks a path and drops a mark on its leaf. In section 5: the same tree with temperature (0 to 1.3), top-p (0.5 to 1) and, beside it, a small line chart of P(18) and P(24) against T with a marker at the current setting. The chart is for top-p = 1; say so.
- **Computed:** rescaling and truncation applied live at each node to the measured probabilities (table below). Compute in logs, and treat T = 0 as taking the largest. T stops at 1.3: up to there the omitted non-digit tokens have under 1% at the first step, whereas at T = 1.6 they take 6%. State this in the caption.
- **Notice (section 5):** the curve for 24 rises, turns near T = 0.3 and collapses. Top-p at 0.75 removes every answer that starts with 3, so 32 and 36 become impossible, not merely rare.

### Figure 3 (signature): One question, many distributions

- **Shown:** a histogram of the answers to the 360 question beside the document the model believes it is continuing.
- **Layout:** left (or top on mobile), the prompt as a document with the question highlighted, and below it one continuation. Right, a histogram: x = stated count (18, 24, 30, 32, 36, 48, another number) and, set apart, "no count within 160 tokens", which is hatched. y = share of samples. 24 in `--good`, others neutral.
- **Reader changes:**
  - Framing (`Segmented`): *bare question*, *exam*, *forum*, *solved cases*, *solved cases with a line of working*.
  - For the first three framings: "next continuation" steps through the quoted ones. The histogram shows the finished tally of 200, and the last bar splits into "still working when cut off" and "something else, or empty".
  - For the two solved-case framings: "Draw 1", "Draw 20", "Run to 200", reset, and outlines of the exact probabilities.
  - Only for the line of working, a toggle "How much of the line we write for the model": up to "(3+1)(2+1)(1+1) =", or also "4 × 3 × 2 =". In the second case the solved cases show their products too.
- **Initial state:** the bare question with its tally of 200 and the quiz continuation, which answers the opening.
- **Data:** tallies and exact distributions below. Draws for the solved cases are simulated live from the measured probabilities; say so.
- **Honesty:** source label "Qwen2.5 1.5B base, sampled at temperature 1 by us, December 2026". The caption says that the first three tallies were sorted by hand, with some judgement calls. Both working-line distributions give the final number *after a line we supplied*. For the shorter line, 200 full samples in which the model wrote the whole line itself gave 24 in 39 (19.5%), in line with the exact 17.5%. No such check exists for the longer line, so do not present it as the effect of a prompt.
- **Notice:** (a) after the bare question, most continuations give no count, about half of these because the solution was unfinished; (b) solved cases fix the format at once and the correctness only partly; (c) the model prefers 18 to 24, yet after 20 draws 24 is ahead about one time in three, so a small sample can hide what the model prefers.
- **Build notes:** the histogram stays in place as the framing changes, and bars animate between distributions. Fixed seed for the first run. Keyboard: all controls are shared components. One continuation on screen at a time.

### Figure 4: Too few surprises, or too many

- **Shown:** left, two blocks of 15 sampled rows of 100 tosses as thin cells, "real coin" (10% tails) above "model's coin" (believes 13%), with the model's most probable row (all heads) pinned on top. Right, the distribution of the number of tails per row for each, overlaid.
- **Reader changes:** one control, the temperature applied to the model's coin, from 0 to 1.2. "New rows" resamples.
- **Computed** in the browser: the model's chance of tails is $0.13^{1/T}/(0.13^{1/T}+0.87^{1/T})$, with exact binomial curves. Average tails per 100: 13.0 at T = 1, 10.1 at 0.87, 2.2 at 0.5, 0 at 0.
- **Initial state:** T = 1, so the overshoot is visible.
- **Label:** `illustrative="Simulated in your browser"`.
- **Notice:** the all-heads row is the single most probable one at every setting and looks like none of the real rows. The match at 0.87 works because the model has one error, the same at every toss.

### Figure 5: Decoding methods against human text

- **Shown:** scatter from Holtzman et al., Table 1. x = perplexity of the generated text, y = share of passages stuck in repetition (log scale). The human point is marked as the target.
- **Data (perplexity, repetition %):** human 12.38, 0.28; greedy 1.50, 73.66; beam 16 1.48, 28.94; stochastic beam 16 19.20, 0.32; pure sampling 22.73, 0.22; sampling T = 0.9 10.25, 0.66; top-k 40 6.88, 0.78; top-k 640 13.82, 0.28; top-k 40 with T = 0.7 3.48, 8.86; top-p 0.95 13.13, 0.36.
- **Reader changes:** selects a point to read what the method does and, where the paper prints one, a short sample from it (its Figure 3, all continuing the same sentence about stranded whales). Repeated spans are shaded. Excerpts under "Measured data".
- **Sourced:** exact values from the table. The caption says that perplexity is scored by the generating model, GPT-2 Large, so it measures how surprised the model is by the text, not how good the text is.
- **Notice:** maximizing methods sit far left and high, plain sampling far right. The target is a level of surprise, not a maximum of probability.

## Terms introduced here

| Key | Term | Definition |
|---|---|---|
| `token` | Token | An entry in the model's fixed vocabulary: a common word, part of a word, a digit, a punctuation mark or a single byte. The unit a model reads and predicts. |
| `tokenizer` | Tokenizer | The fixed procedure that splits text into tokens and joins them back. It is built before training and does not learn with the model. |
| `bpe` | Byte-pair encoding | A way to build a vocabulary: start from bytes or characters and repeatedly merge the most frequent adjacent pair. |
| `special-token` | Special token | A reserved vocabulary entry that ordinary text cannot produce, used for structure such as the end of a document. |
| `logit` | Logit | The unnormalized score a model gives each token. Softmax turns logits into probabilities. |
| `sampling` | Sampling | Drawing the next token at random according to the model's probabilities, appending it, and repeating. |
| `temperature` | Temperature | A number $T$ that divides the logits before softmax. Below 1 it concentrates probability on the leaders, and above 1 it spreads it out. |
| `top-p` | Top-p (nucleus) sampling | Sampling only from the smallest set of tokens whose probabilities add up to at least $p$. |
| `greedy-decoding` | Greedy decoding | Always taking the most probable next token. It need not produce the most probable response. |
| `response-distribution` | Distribution over responses | The probability a model gives to every complete response to a prompt, $p(y\mid x)$: the product of its next-token probabilities along the response. |
| `base-model` | Base model | A model after pretraining only. It continues documents and has not been trained to follow requests. |
| `prompt` | Prompt | The text a model is given to continue. It conditions the distribution over what follows. |
| `few-shot` | Few-shot prompting | Putting a few solved examples in the prompt, with no change to the weights. |

Define "beam search" in a clause where it is used; it needs no term. Do not introduce `policy`, `pass@k`, `chain of thought` or `chat template`.

## Terms and ideas assumed

From `next-token-prediction`: `autoregressive`, `surprisal`, `next-token-loss`, `perplexity`, `entropy-floor`, `model-error`, `pretraining`; the chain-rule factorization; the model as a conditional distribution. From the reader's background: softmax, binomial distribution.

## Misconceptions to correct

1. **"The model has an answer, and sampling adds noise to it."** The distribution is what the model has. Greedy decoding reports one path through it, and here that path is wrong.
2. **"Temperature 0 gives the most accurate or most truthful output."** It gives the locally most probable path every time. When the favourite is wrong, it is wrong every time, even if a milder setting would often have been right.
3. **"A base model asked a question should answer it."** It continues a document, and many documents that contain a question do not go on to answer it.

## Check prompts

1. (Section 3, before showing the leaves of Figure 2) *The first digit is 2 with probability 0.367, and then 4 with probability 0.828. How often will this model answer 24, and what would you see if you asked once?* Answer: about 30% of the time. A single question most likely gives something else, and the most likely single answer is 18.
2. (Section 6, before Figure 4) *A model of a coin overstates the chance of tails, 13% where the truth is 10%. You can change only the sampling temperature. What happens to the generated sequences at T = 1, and at T = 0?* Answer: at 1 they contain too many tails, about 13 in 100. At 0 they contain none. Some temperature in between gives the right number.

## Self-test questions

1. **Why does byte-pair encoding give a common English word one token and a Burmese word many?** Merges are chosen by frequency in the tokenizer's training text. English strings were frequent enough to earn merges. Burmese strings were rarer, so their bytes stay closer to unmerged.
2. **Adding commas to large numbers improved GPT-3.5's addition from 75.6% to 97.8%. What does that show, and what does it not show?** The error came largely from how digits were grouped into tokens, since the sums were the same. It does not show that the model performs addition the way we do, or that every tokenizer has the problem.
3. **A model gives the right answer in 30% of samples. At temperature 0.3 it is right in 42%, and at temperature 0 never. How can both happen?** The right answer ranks second. Mild cooling takes probability from the many scattered errors, which helps both leaders. Strong cooling then moves everything to the first, which is wrong.
4. **Why would the most probable long text be unlike human text even if the model were perfect?** Real text regularly includes improbable choices, because those carry information. The mode takes none of them, so it is atypical, as all heads is for a biased coin.
5. **If a model were perfect, plain sampling at temperature 1 would be the right way to generate text. Why do people use top-p or a lower temperature?** Models are not perfect. Their errors are worst among low-probability tokens, which together get too much probability, and a long response draws from them many times. Truncation and cooling limit the damage, at the cost of some legitimate variety.
6. **Why does a base model sometimes respond to a question with four multiple-choice options?** Many documents in its training data that contain such a question continue with options. The prompt conditions on being inside such a document, and nothing marks it as a request.
7. **What does it mean to say that a model is a distribution over responses, and why does it matter for training?** Every complete response has a probability, the product of its token probabilities. Training can then be described as moving probability between responses, and measures such as accuracy as averages over samples.

## Contested or unknown

- Whether byte-level models will replace tokenizers. Results at equal training compute are encouraging up to 8B parameters. The large models followed here still use subword vocabularies.
- Why human text avoids high-probability sequences. Holtzman et al. conjecture that people avoid stating the obvious.
- How much of the digit problem persists in current models. The cited results are for 2023 models.

## Optional depth

One block. **`<Deeper title="Why per-token temperature is not temperature on responses">`** About 120 words. Settings act on each step, not on the whole response. Sharpening whole responses would mean sampling in proportion to $p(y\mid x)^{1/T}$, with one normalizing constant over all responses. Per-token temperature normalizes at every step, so it ignores how much probability lies further down each branch. Small example: branch A has probability 0.6 and then splits evenly over ten endings (0.06 each); branch B has 0.4 and one ending. Greedy decoding takes A. The most probable response is B.

## Hand-off

Everything here treated the model as a black box that takes a context and returns probabilities. Recall the prompt with three solved cases, which gave 24 its 30%. Something must have carried information from "How many positive divisors", from "360" and from the pattern of the examples to the last position. What function does that? The next lesson, `attention-residual-stream`, opens the box.

## Sources

| Title | Authors | Year | URL | Supports |
|---|---|---|---|---|
| Neural Machine Translation of Rare Words with Subword Units | Sennrich, Haddow, Birch | 2015 | https://arxiv.org/abs/1508.07909 | BPE for text; toy vocabulary (Algorithm 1) |
| Tokenization counts | Singh, Strouse | 2024 | https://arxiv.org/abs/2402.14903 | Digit grouping and addition accuracy; later versions in its section 6 |
| Language Model Tokenizers Introduce Unfairness Between Languages | Petrov et al. | 2023 | https://arxiv.org/abs/2305.15425 | Token counts relative to English |
| Byte Latent Transformer | Pagnoni et al. | 2024 | https://arxiv.org/abs/2412.09871 | Byte-level alternative; spelling scores (Table 3) |
| The Curious Case of Neural Text Degeneration | Holtzman et al. | 2019 (ICLR 2020) | https://arxiv.org/abs/1904.09751 | Top-p; the unreliable tail; decoding against human text (Table 1); printed samples (Figure 3) |
| Language Models are Few-Shot Learners | Brown et al. | 2020 | https://arxiv.org/abs/2005.14165 | Zero-, one- and few-shot arithmetic (Table 3.9) |
| Qwen2.5 Technical Report | Qwen Team | 2024 | https://arxiv.org/abs/2412.15115 | The model sampled here |
| Universal Declaration of Human Rights, translations | United Nations; plain-text files by E. Muller | 1948 | https://efele.net/udhr/ | Article 1 in seven languages |

**Verification status.** Read in the paper's text: all numbers from Sennrich, Singh, Petrov, Pagnoni, Holtzman and Brown. Not verified: which tokenizers current closed models use. Brown et al. give 100.0 and 80.4 in Table 3.9 but 80.2 for three-digit addition in the prose; use the table.

**Neighbouring lessons.** The 360 histogram returns in `supervised-fine-tuning` (base against fine-tuned) and the sampling lab in `inference-time-compute`. Here the variable is the *framing of the prompt*, with weights fixed. Do not add answer checking, voting or training. `in-context-learning` uses solved divisor cases to ask *how*; this lesson only shows *that*.

## Measured data

All model numbers: `Qwen/Qwen2.5-1.5B` (base, commit `8faed761`), float16, `<|endoftext|>` prepended, measured 2026-12-28 with `transformers`. Small differences on another device are expected.

### Tree for Figure 2 ("answers only" prompt, T = 1)

Prompt, ending in a space: three blocks `Question: How many positive divisors does N have?\nAnswer: A\n\n` for (12, 6), (100, 9), (84, 12), then the same for 360 with the answer left open. After two digits the model stops with a probability of at least 99.6% in the four cases checked (18, 24, 32, 36).

| Node | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | non-digit |
|---|---|---|---|---|---|---|---|---|---|---|---|
| first digit | .0000 | .3908 | .3671 | .2092 | .0210 | .0023 | .0033 | .0005 | .0020 | .0038 | .0001 |
| after 1 | .0024 | .0011 | .0174 | .0134 | .0028 | .0051 | .0380 | .0066 | .9071 | .0059 | .0001 |
| after 2 | .0659 | .0116 | .0143 | .0032 | .8283 | .0192 | .0071 | .0149 | .0321 | .0028 | .0006 |
| after 3 | .0674 | .0168 | .5305 | .0103 | .0028 | .0058 | .3534 | .0027 | .0069 | .0029 | .0004 |
| after 4 | .3499 | .0052 | .0270 | .0082 | .0102 | .0481 | .0096 | .0028 | .5252 | .0075 | .0062 |

First digits 5 to 9 total 1.2%: show them as one "other" branch.

Answer probabilities at other temperatures, to test the implementation. The rows from 0.3 up were computed from the full model output; rescaling the ten digits alone matches them to three decimals up to T = 0.7 and to within 0.005 at T = 1.3. The rows below 0.3 come from the node table:

| T | 18 | 24 | 32 | 36 |
|---|---|---|---|---|
| 0 | 1 | 0 | 0 | 0 |
| 0.05 | .778 | .222 | .000 | .000 |
| 0.1 | .651 | .348 | .001 | .000 |
| 0.2 | .563 | .412 | .022 | .003 |
| 0.3 | .516 | .419 | .051 | .013 |
| 0.5 | .459 | .403 | .090 | .040 |
| 0.7 | .419 | .371 | .107 | .060 |
| 1.0 | .354 | .304 | .111 | .074 |
| 1.3 | .282 | .231 | .101 | .073 |

### Final answers for Figure 3

Exact, T = 1, one or two digits only (this covers over 99.5% in each case):

| Framing | 18 | 20 | 24 | 30 | 32 | 36 | 40 | 48 | other |
|---|---|---|---|---|---|---|---|---|---|
| answers only | .354 | .024 | .304 | .014 | .111 | .074 | .007 | .011 | .101 |
| one line of working, ending "(3+1)(2+1)(1+1) = " | .000 | .000 | .175 | .312 | .000 | .211 | .018 | .266 | .018 |
| product written out, ending "(3+1)(2+1)(1+1) = 4 × 3 × 2 = " | .000 | .000 | > .999 | .000 | .000 | .000 | .000 | .000 | < .001 |

Solved cases for the one-line framing: `12 = 2^2 × 3^1, so (2+1)(1+1) = 6.`, `100 = 2^2 × 5^2, so (2+1)(2+1) = 9.`, `84 = 2^2 × 3^1 × 7^1, so (2+1)(1+1)(1+1) = 12.` For the last framing each also writes the product, for example `= 3 × 2 × 2 = 12`. The 360 line is given up to the point shown.

Sampled, one-line framing without the given 360 line, 200 full samples: 30 ×62, 48 ×49, 36 ×42, 24 ×39, seven other numbers once each, one with no number.

Sampled, 200 continuations of up to 160 tokens each, sorted by hand. A count is the first number the text offers as the number of divisors of 360, including a chosen quiz option or a number a forum user reports. The sorting was done once, from extracts of each text, and some cases are judgement calls. Say "sorted by hand", and treat the counts as good to a few samples:

| Framing | 18 | 24 | 30 | 32 | 36 | 48 | another number | no count: still working when cut off | no count: something else | no count: empty |
|---|---|---|---|---|---|---|---|---|---|---|
| bare question | 3 | 12 | 5 | 0 | 0 | 1 | 22 | 77 | 71 | 9 |
| exam | 5 | 20 | 6 | 1 | 6 | 5 | 75 | 52 | 30 | 0 |
| forum | 4 | 6 | 3 | 2 | 4 | 3 | 47 | 18 | 113 | 0 |

"Something else" covers other questions and documents, page furniture, program code that would compute the count, and solutions that move on without giving a number. In the forum framing, the line between the two largest no-count groups is approximate.

Prompts: bare, `How many positive divisors does 360 have?`; exam, `Number Theory, Final Exam\n\nProblem 1. <question>\n\nSolution.`; forum, `Forum > Homework help\n\nuser: <question> I keep getting different numbers.\n\nreply:`

Real continuations that can be quoted (truncate with an ellipsis, do not edit):

- bare: `(A) 16 (B) 24 (C) 30` then `Nature of Metals. The metals may be generally divided into three classes: active metals, Non-active metal and mild.`
- bare: `: GMAT Data Sufficiency (DS)` then `Check GMAT Club Decision Tracker for the Latest School Decision Releases …` then `It is currently 23 Jan 2017, 05:05`
- bare: `To find the total number of positive factors of a given number, we first need to determine its prime factorization. Starting with 360, we can perform prime factorization: 360 = 2^3 * 3^2 * 5^1 …`
- exam: `Factor $$360 = 2^3 3^2 \cdot 5^1$$ into primes. This tells you that the integer 360 has $$4 \cdot 3 \cdot 2 = 24$$ positive divisors.`
- exam: `First we factor 360 into prime factors … yielding $$3 \cdot 2 \cdot 1 = 6$$. Therefore the number of divisors is $$6$$.`
- forum: `There are 45 divisors for 360.`
- forum: `There are 24 positive divisors of 360: I think they're all fairly standard...`
- forum: `Don't worry so much, ask your question. In other words, don't be so aggressive regarding this question.`

Some raw samples contain offensive text. Use only the ones above unless new ones are read first.

### Printed samples for Figure 5

From Figure 3 of Holtzman et al., all continuing "An unprecedented number of mostly young whales have become stranded on the West Australian coast since 2008." Quote exactly, truncating with an ellipsis. The figure also prints one for top-k 640; the remaining methods in Table 1 have none there.

- Human: `Poor nutrition has led to a rise in the number of stranded humpback whales on the West Australian coast, veterinary researchers have said. …`
- Beam search, width 16: `The number of stranded whales has increased by more than 50 per cent in the past year, with the number of stranded whales on the West Australian coast increasing by more than 50 per cent in the past year. The number of whales stranded on the West Australian coast has increased by more than 50 per cent in the past year, …`
- Pure sampling: `The Australian Food Safety Authority has warned Australia's beaches may be revitalised this year because healthy seabirds and seals have been on the move. …`
- Sampling, T = 0.9: `Last week's intense storms and a series of powerful cyclones have been officially blamed for the deaths of at least nine large fin whales near Whitsundays - the largest loss of any species globally. …`
- Top-k 40 with T = 0.7: `The whale's fate was confirmed late last week when the animal was found by fishermen off the coast of Bundaberg. …`
- Top-p 0.95: `There has been an unprecedented number of calves caught in the nets of whaling stations that operate in WA. Pilot whales continue to migrate to feeding grounds to feed their calves. …`

### Tokenizer results for Figure 1 (`tiktoken`)

| Text | GPT-2 | GPT-4 (`cl100k_base`) | GPT-4o (`o200k_base`) |
|---|---|---|---|
| `7560` | 75·60 | 756·0 | 756·0 |
| `7,560` | 7·,·560 | 7·,·560 | 7·,·560 |
| `1234567` | 123·45·67 | 123·456·7 | 123·456·7 |
| `1,234,567` | 1·,·234·,·5·67 | 1·,·234·,·567 | 1·,·234·,·567 |
| `strawberry` | st·raw·berry | str·aw·berry | st·raw·berry |
| ` strawberry` (leading space) | 1 token | 1 token | 1 token |
| ` divisors` (leading space) | div·is·ors | div·isors | divis·ors |

Article 1 of the Universal Declaration, one translation each (a single short text, so the ratios differ from the FLORES averages):

| Language | Characters | UTF-8 bytes | GPT-2 | GPT-4 | GPT-4o |
|---|---|---|---|---|---|
| English | 170 | 170 | 33 | 33 | 33 |
| Spanish | 171 | 173 | 58 | 44 | 38 |
| Chinese (simplified) | 43 | 129 | 86 | 50 | 35 |
| Arabic | 116 | 212 | 120 | 88 | 44 |
| Hindi | 189 | 499 | 296 | 182 | 54 |
| Burmese | 262 | 746 | 726 | 512 | 134 |
| Shan | 263 | 771 | 762 | 601 | 300 |

BPE merges on the toy vocabulary, computed with the paper's algorithm (ties broken by first occurrence; `_` marks the end of a word): e+s 9, es+t 9, est+_ 9, l+o 7, lo+w 7, n+e 6, ne+w 6, new+est_ 6, low+_ 5, w+i 3.
