# Outline: From web crawl to corpus (`web-to-corpus`)

**Central question:** What makes text good training data, and how is it found at scale?
**Two main ideas:** deduplication; quality filtering. The claim owned here: a filter encodes a definition of quality, and the model inherits it. Sources opened 2026-12-28.

## After this lesson the reader can explain
1. The path from a web crawl to a training corpus, and where most of it is lost.
2. How near-duplicates are found among billions of pages, and why removing them all can lower quality.
3. How a quality classifier is built, and why its positive examples amount to a definition of quality.
4. Why quality is settled by training models, and why human judgement predicts it poorly.
5. What filters throw away, including whose writing.

## Opening
Lesson 3.4 supplied the tool: train small models that differ in one choice and compare curves. Turn it on the data. Olmo 3's team began with 252.6 billion web documents and kept 9.7 billion, under 4%, before any choice of proportions. The rest was menus, copies, spam and also some good writing. Who decided, and how did they know they were right?

## Sequence (about 2,200 words)

### 1. Most of a crawl is not text anyone wrote to be read (300 words)
- **Point:** extraction and simple rules remove most of the volume, and even extraction affects the model.
- **Reasoning:** a crawl stores pages as HTML. Extraction must pull prose out of navigation, cookie notices and scripts. FineWeb trained the same small model on two extractions of the same pages and the careful one won. Then rules: language, length, share of symbols, repetition, blocked addresses. In Olmo 3 these take 252.6B documents to 38.8B, a loss of 84.6%.
- **Also:** the two starting points differ (FineWeb: 96 crawls, about 36T tokens after rules).
- **Sources:** Olmo 3 section 3.4.1 https://arxiv.org/abs/2512.13961 ; FineWeb https://arxiv.org/abs/2406.17557
- **Figure 1** here.

### 2. Copies, exact and nearly exact (480 words, first main idea)
- **Point:** duplicates waste budget and cause verbatim recall, but removing them needs a decision about what counts as the same.
- **Reasoning:**
  1. Scale: one 61-word sentence appeared 61,036 times in the widely used C4 corpus. Identical text: compare hashes. In Olmo 3 this removed 67% of what was left (38.7B to 12.8B).
  2. Nearly identical pages defeat hashes. Comparing all pairs is impossible (about 1e20 pairs at this size). MinHash: describe a page by its set of short word sequences; apply a random hash to every sequence and keep the smallest value. Two pages agree on that minimum with probability equal to their overlap (shared sequences divided by all distinct ones), because the smallest hash over the union is equally likely to be any member. Repeat with about a hundred hashes and the share of matches estimates the overlap, so each page needs only a short fingerprint. Olmo 3: 12.8B to 9.8B.
  3. Repeated passages inside different pages: a third step removed 14% of the bytes.
  4. Benefit: models trained on deduplicated C4 emitted memorized 50-token stretches about ten times less often (over 1% of output to about 0.1%). Storage itself is 3.8.
- **Sources:** Lee et al. https://arxiv.org/abs/2107.06499 ; Olmo 3
- **Figure 2** here.

### 3. The result that broke the simple rule (300 words)
- **Point:** more deduplication is not always better, since repetition is weak evidence of value.
- **Reasoning:** FineWeb removed duplicates across all 96 crawls at once: 36T tokens became 4T, and models barely improved. Working newest first, they stripped up to 90% of old crawls. What remained in a 2013 crawl was *worse* than what was removed: pages nobody kept or copied, full of advertisements and keyword lists. Deduplicating each crawl separately kept 20T and helped. Hypothesis from the authors: the gain comes from removing huge clusters. Olmo 3 made the opposite engineering choice for the same reason: remove all copies, then deliberately repeat documents that score well.
- **Check prompt 1** at the start of this section.

### 4. Teaching a small model to recognise "good" (500 words, second main idea)
- **Point:** a classifier turns examples of good text into a score for everything, so choosing the examples is choosing the definition.
- **Reasoning:** pick positives, take random web pages as negatives, train a very cheap classifier, keep the top share. DCLM kept the top 10% and compared positives with the same recipe at 7B: instruction-style text plus popular explanations from a forum gave 41.0 on its core average; Wikipedia 35.7; a GPT-3-like mix of Wikipedia, linked web pages and books 37.5. Explaining beats encyclopaedic style on these tests. FineWeb-Edu used another definition: a language model rated 460,000 pages 0-5 for educational value at school level, a small regressor copied the ratings, and pages scoring 3 or more were kept (15T to 1.3T tokens). In 1.7B models MMLU rose from 33% to 37% and ARC from 46% to 57%; the threshold was chosen because stricter ones hurt HellaSwag, the commonsense test.
- **The circle to watch for the rest of this section:** MMLU and ARC are school questions, and the filter prefers school-like text. The gain is real on those tests, but filter and test share one definition of quality, so the experiment cannot say whether the text is better in general. What the filter costs shows only on a test that does not resemble it, as HellaSwag did here. Any data choice made by benchmark has this limit.
- Olmo 3 trains its classifier with examples of assistant conversations as positives, which is a third definition.
- **Sources:** DCLM https://arxiv.org/abs/2406.11794 (Table 5); FineWeb section 4; Olmo 3 section 3.4.1
- **Figure 3** (signature) here. **Check prompt 2** before it.

### 5. Nobody can see quality by looking (180 words)
- **Point:** quality for training is an empirical property, and people are poor instruments for it.
- **Reasoning:** DCLM had 16 AI graduate students and professors label about 500 pages; pairs agreed 71% of the time. Filters that matched the human labels better did not give better models (R² below 0.3 where a trend was visible, and of either sign). So decisions rest on ablations, which inherit the choice of benchmarks.

### 6. What the filter believes (200 words)
- **Point:** this is selection bias, installed on purpose and then copied into the model.
- **Reasoning:** C4's word blocklist removed 42% of documents classed as African American English and 32% of those classed as Hispanic-aligned English, against 6.2% for white-aligned English. A replica of GPT-3's filter preferred school newspapers from richer, more educated and more urban areas, and its score did not track factual accuracy. Neither team intended this. A narrower corpus also means the model represents fewer voices.
- **Figure 4** here.

### 7. What should not be in there (250 words)
- **Point:** three problems that no quality score detects: test answers, planted text and text whose authors object.
- **Decontamination:** remove benchmark items, or a score measures memory. DCLM removed detected overlap and scores did not fall (51.8 to 52.7 on MMLU). Validity in general is 8.1.
- **Poisoning (one paragraph):** in one study 250 planted documents sufficed to install a trigger that produces gibberish, in models from 600M to 13B parameters; the number did not grow with the corpus. The behaviour was simple and the scale small. https://arxiv.org/abs/2510.07192
- **Consent (one paragraph):** most of this text was collected without asking; sites have increasingly refused crawlers since mid-2023. The Common Pile shows an 8 TB corpus of public-domain and openly licensed text can train 7B models close to Llama 1 and 2 at similar compute. Do not enter the legal debate. https://arxiv.org/abs/2506.05209

## Figures
1. **"From 252.6 billion pages to 9.7 billion"** (static funnel, sourced). Drawn to scale by document count, each stage's loss peeling away and labelled: 252.6B; rules, 38.8B; exact copies, 12.8B; near copies, 9.8B; repeated passages, 9.7B (this step removes 14% of bytes). Then the pool of 8T tokens. The report gives 38.8B and 38.7B for the same point; print as reported. *Notice:* most of the loss comes before anyone asks whether the writing is good. Mobile: vertical.
2. **"When are two pages the same?"** (live calculation). Two editable short passages; the set of word triples each contains, shared ones tinted; true overlap; 112 hash minima drawn as two rows of cells with matches filled, and the overlap they estimate. Computed in the browser. (FineWeb uses 112 hashes.) *Reader task:* edit one passage until half the minima match. *Notice:* the estimate from 112 numbers is close, whatever the page's length.
3. **SIGNATURE. "You are the filter"** (sheet of documents with a live classifier).
   - A sheet of 28 constructed short documents (recipe, forum answer in dialect, product list, textbook page, templated weather page, poem, duplicated press release, medical page containing a "bad" word, and so on). Click to read one.
   - Step 1: the reader marks the ones worth keeping. Step 2: the reader chooses what a classifier is trained on: encyclopaedia-like examples, popular explanations, or the reader's own marks. A small word-based classifier trains in the browser and marks the same sheet, with each document scored by a model that has not seen its label.
   - *Primary control:* the positive examples. *Second:* share kept (top 10% to 100%).
   - *Outputs:* the sheet with three states (kept by both, only by you, only by the classifier); share kept by type of writing; the words that raised or lowered a selected document's score.
   - *Status:* documents constructed, classifier computed; label illustrative. The example sets must be large enough for the scores to be stable (test over several seeds before building the text around a result). *Initial state:* trained on encyclopaedia-like examples, half kept, with the forum answer and the recipe visibly lost.
   - *Reader task:* find a set of examples that keeps everything you kept. *Notice:* changing the examples changes the corpus, and every definition loses something another would keep.
   - Mobile: sheet as a 4-column grid, selected document below.
4. **"Removed by a word list"** (small bar chart, sourced). Share of documents removed by dialect class, 42, 32, 7.2, 6.2%. Caption: dialect was assigned by a model, so classes are estimates.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `corpus` | Corpus | The full collection of text a model is trained on. |
| `web-crawl` | Web crawl | An automatic download of web pages; Common Crawl publishes the one most open corpora start from. |
| `deduplication` | Deduplication | Removing repeated text, whether identical or nearly so. |
| `minhash` | MinHash | A short fingerprint of a document that makes the overlap of two documents cheap to estimate. |
| `quality-filter` | Quality filter | A rule or classifier that decides which documents are good enough to train on. |
| `contamination` | Contamination | Test questions or answers present in the training data. |
| `data-poisoning` | Data poisoning | Planting documents in training data to give a model a chosen behaviour. |

## Terms and ideas assumed
Ablation, benchmark, likelihood scoring, the names MMLU, ARC and HellaSwag (`loss-and-capability`); tokens per parameter (`scaling-laws`); base model as continuer (`tokens-and-sampling`).

## Misconceptions
- "Models are trained on the internet." On a few percent of a crawl, chosen by explicit rules.
- "Quality filters remove bad text." They remove text unlike their examples.
- "Duplicates are pure waste." Being copied is weak evidence of worth.

## Check prompts
1. Section 3: *Removing copies within each crawl helped. Predict what removing them across all 96 crawls does to old crawls.* It leaves the pages that never recur, which are mostly junk.
2. Section 4: *You replace encyclopaedia articles by popular explanations as positive examples. What changes in the corpus?* It shifts to explanatory, question-led text.

## Self-test questions
1. Why can hashing not find near-duplicates? One changed character changes the hash.
2. Why does MinHash estimate overlap? The smallest hash over the union belongs to both sets with probability equal to the shared fraction.
3. Why did global deduplication leave worse text in a 2013 crawl? Pages still online later were removed as copies, leaving those that vanished.
4. In what sense is a quality classifier a value judgement? Its positive examples define what counts as good.
5. Why is an ablation on school-style benchmarks weak evidence that a school-style filter finds better text? Test and filter share one definition of quality; a test that does not resemble the filter is needed.
6. Why is the poisoning result surprising? The number of documents needed stayed constant while clean data grew over 20 times.
7. Why does deduplication reduce verbatim output? Repetition is a main driver of memorization.

## Contested or unknown
- Closed labs seldom disclose sources, filters or proportions.
- Whether benchmark-chosen filters harm abilities nobody measures.
- Whether the poisoning result extends to larger models or subtler behaviour.

## Optional depth
1. *Deeper:* finding the pairs without comparing all of them. Split the 112 minima into 14 bands of 8 and compare only pages that agree on a whole band. The chance of being flagged is $1-(1-s^8)^{14}$ for overlap s, which rises steeply near s = 0.72.

## Hand-off
Filtering shrank a finite supply. Olmo 3's 9.7B documents are an 8T-token pool; the best tenth is far less than a large run needs. What fills the gap?

## Sources
- The FineWeb Datasets, Penedo et al., 2024, https://arxiv.org/abs/2406.17557
- DataComp-LM, Li et al., 2024, https://arxiv.org/abs/2406.11794
- Deduplicating Training Data Makes Language Models Better, Lee et al., 2021, https://arxiv.org/abs/2107.06499
- Olmo 3, 2025, https://arxiv.org/abs/2512.13961
- Documenting Large Webtext Corpora, Dodge et al., 2021, https://arxiv.org/abs/2104.08758
- Whose Language Counts as High Quality?, Gururangan et al., 2022, https://arxiv.org/abs/2201.10474
- Poisoning Attacks Require a Near-Constant Number of Samples, Souly et al., 2025, https://arxiv.org/abs/2510.07192
- The Common Pile v0.1, Kandpal et al., 2025, https://arxiv.org/abs/2506.05209

**Checked:** dialect removal rates are from Dodge et al., section 5: African American English 42%, Hispanic-aligned 32%, white-aligned 6.2%, other 7.2%.
