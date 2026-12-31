# Outline: An assistant that answers from your documents (`design-llm-assistant`, 9.4)

**Central question:** How does a design change when its central part is slow, expensive, variable and sometimes wrong?

Hard ideas (two only): (1) work, limits and cost are measured in tokens, so requests are far from equal; (2) "up" does not mean "right", so quality needs its own tests and signals before and after a release. Supplying documents and permissions apply earlier lessons.

Show "Last checked: <date>" near the top. All prices and limits go in dated notes, never in the argument itself.

## After this lesson the reader can explain
1. Why limits, queues and cost for a model are counted in tokens, and why a count of requests can look healthy while the system is full.
2. Why the order of a prompt is a design decision with a visible effect on cost and delay.
3. How three ways of giving a model the documents differ in delay, cost and predictability.
4. Why permissions must be applied in the search, before the model sees any text.
5. How a team can tell that a change made answers worse when every server is healthy.

## Opening
9.3 ended with one participant replaced by a model. Open on two gauges. An assistant for a company's own documents has run quietly for weeks. One morning the legal team starts asking it about whole contracts, nine a minute, and answers begin to be refused across the company. The dashboard shows 356 requests a minute against an allowance of 13,000. Nothing is down, and nobody is near the limit that everyone was watching. The other limit, text read per minute, stood at 83% before the contracts and has now been passed. Say plainly that the requests are the wrong thing to count, and introduce the unit.

## The running case (illustrative load; prices and limits sourced and dated)
- A company with 20,000 employees and 2 million documents, with permissions by team. 100,000 questions a day, 4 to a conversation, so 25,000 conversations. Average 1.2 questions/s; at a fivefold peak 5.8/s, or **347 a minute**.
- **Prompt for question 1:** instructions 1,000 + tool descriptions 2,000 + documents found 8,000 + question 100 = **11,100 tokens**. Answer: 400.
- Later questions resend everything before them: 19,600, then 28,100, then 36,600. **One conversation: 95,400 tokens in, 1,600 out.** Average prompt 23,850.
- **Peak:** 347 × 23,850 = **8.3 million input tokens a minute**, and 139,000 output tokens.
- **The contracts:** 200,000 tokens each. Nine a minute add 1.8 million, which makes 10.1 million.
- **Time for an average question (speeds illustrative):** 23,850 tokens read at 20,000 a second + 400 written at 45 a second = 1.2 + 8.9 = about **10 s**.
- **Dated note (31 Dec 2026):** Claude Sonnet 5.6, "Scale" tier: 13,000 requests, 10 million input tokens and 2 million output tokens a minute. Price $2 per million input tokens and $10 per million output. https://platform.claude.com/docs/en/api/rate-limits ; https://platform.claude.com/docs/en/about-claude/pricing . So the normal peak is 2.7% of the request limit, 83% of the input limit and 7% of the output limit. (The lower tiers cap monthly spending at $500 and $1,000, far below this case.)
- **Cost without reuse:** $0.191 + $0.016 = about **$0.21 a conversation**, $5,200 a day.
- Used as an example of a category. State once that other providers sell similar things at other prices.

## Corrections from the simulator
These replace any different number below.
- Third setting: the token limit applies to long jobs only. If it covers everyone, the kept place does not protect short questions (10% and 27% of them are refused at 10% and 20% long). With the limit on long jobs alone, no short question is refused, and about 25% and 49% of long ones are.
- At the starting mix, plain token counting refuses more short questions than request counting (about 9.8% against 2.7%), though those admitted wait far less. Say so.

## Sequence

### 1. "A different unit of work"
- **Point:** a model's time and price follow the number of tokens it reads and writes. Requests that look alike can differ a hundredfold in what must be read.
- **Define:** a token is a piece of text, often part of a word. One clause: it has nothing to do with the signed tokens, fencing tokens or refilling allowances of earlier lessons. The model reads the whole prompt, then writes one token after another. So time = tokens read ÷ reading speed + tokens written ÷ writing speed. The first part is most of the time to the first token; for a typical answer the second part is most of the wait, and a written token costs five times a read one. In this case the bill is still mostly reading, because so much more is read than written. Internals: link to the site's language-model course, [inference cost](/llms/inference-cost) and [tokens and sampling](/llms/tokens-and-sampling), as ordinary links (`LessonLink` works only inside one course).
- **Requirements and invariants:** answers from the company's documents, with links to them; first words within about 2 s; says when it has not found an answer. **Invariants:** (a) nobody receives text from a document that they may not open; (b) every answer can be traced to the documents, prompt and model version that produced it. *A target, and not an invariant:* answers are right often enough, a number to be measured. Say why correctness cannot be an invariant here: no check decides it in every case.
- **Consequences of slowness:** at 5.8 questions/s and about 10 s each, roughly 58 answers are in progress (rate × time, `latency-throughput`). Show words as they come (streaming), which shortens the wait felt and not the work. If the reader leaves, stop the model call, because tokens keep being billed; or finish and save, if the answer is wanted later. Choose one on purpose.
- **The draft from an agent (constructed, labelled):** 1) on each question, search all 2 million documents by meaning and take the best 20 passages; 2) put them in the prompt with the user's team and the instruction "do not reveal documents this team may not see"; 3) the instructions begin with the date, the time and the user's name, and are followed by documents, history and question; 4) limit each user to 20 requests a minute; 5) a separate vector database cluster; 6) released when "the answers looked good" in a demonstration. Several faults are ordinary; one, line 2, breaks an invariant.

### 2. "Limits and queues in tokens"
- **Point:** a limit on requests admits wildly unequal amounts of work. Count tokens, before and after.
- **Steps:** a short question and a 200,000-token contract each count as one. In the queue, short jobs wait behind long ones (variable sizes, `queueing`). Estimate the input before the call (it can be counted), and correct afterwards. Give each user and team an allowance in tokens that refills (`overload`), keep a place that long jobs cannot take, and cap the output length. Providers do the same: separate limits for requests, input and output tokens, refilled continuously; a refusal may state how long to wait. The cited provider also limits how fast use may grow, so a sharp morning rise can be refused below the stated limit.
- **When the provider is slow or refuses:** a deadline and one retry layer (`timeouts`, `retry-storms`), with a wrinkle: a retry of a long prompt costs the full price again. Fall back to showing the search results without an answer. A second model as a fallback is an untested release unless it has been through section 6.
- **Figure 1 (queue simulator)** here. **Check prompt 1** before it.

### 3. "What comes first in the prompt"
- **Point:** a provider can keep the work done on the beginning of a prompt and reuse it when the next prompt begins identically. So stable text goes first and changing text last.
- **Steps:** a conversation resends its past, so most of each prompt has been read before. Reuse works on an exact beginning: one changed token invalidates everything after it. This is a cache (`caching`), but keyed by a prefix; it never returns an old answer, only saves reading. With the cited provider a prompt is built as tool descriptions, then instructions, then messages. The draft's clock at the start of the instructions leaves only the tool descriptions reusable.
- **Numbers (one conversation, in units of one normal input token; write 1.25, read 0.05, instructions and tools already warm):** reads 61,800 × 0.05 = 3,090; writes 33,600 × 1.25 = 42,000; total **45,090 against 95,400**. With output, $0.21 falls to $0.11. With the clock at the start of the instructions, 8,000 tokens are read from the cache and 87,400 written: 109,650, worse than no reuse at all ($0.24). At the 0.1 read price most models have, the good order costs 48,180.
- **It also helps the limit:** with this provider, tokens read from the cache do not count towards input tokens a minute. The peak falls from 8.3 to 2.9 million, 29% of the limit, and the nine contracts fit. The same change saved money and made room.
- **Limits of the trick:** entries expire (five minutes, renewed by use; an hour costs 2.0 to write). A reader who thinks for ten minutes pays for writing again. Very short prompts are not cached. Never share across permissions what must differ.
- **Dated note:** 1.25 for a five-minute write, 0.1 for a standard read, 0.05 or 0.025 on some recent models. https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- **Figure 2 (signature)** here.

### 4. "Three ways to give it the documents"
- **Point:** the choice trades predictable cost against the ability to follow a lead. There is no general winner.
- **All in the prompt.** 2 million documents do not fit. One handbook does. Anthropic's 2024 advice: below about 200,000 tokens, consider including everything. Nothing is missed by a search; the first answer is slow. https://www.anthropic.com/news/contextual-retrieval
- **One search before the call** (called retrieval-augmented generation, RAG). Fixed steps, about 8,000 tokens, predictable delay. If the search misses, the model cannot know. https://arxiv.org/abs/2005.11401
- **The model searches, reads and searches again.** It can rephrase and follow references. Each round is another call with a longer prompt, so cost and delay vary per question and need a cap. This is the step towards 9.5.
- **Table in the text (computed from the prices and speeds above, illustrative; input only, without reuse unless stated).** Assumptions to print under it: 0.4 s before reading starts, 0.2 s a search, 50 tokens written to ask for a search, and a repeated search that starts at 3,100 tokens and adds 4,000 a round.

  | Way | Tokens read | Input cost | First word after |
  |---|---|---|---|
  | All in the prompt | 200,000 | $0.40 once, or $0.50 to store it and then $0.02 a question | 10.4 s, then 0.4 s |
  | One search | 11,100 | $0.02 | 1.2 s |
  | Repeated search, 2 to 6 rounds | 21,300 to 105,700 | $0.04 to $0.21 | 5 to 16 s |

  What to say about it: the first two are single values and the third is a range. Predictability is what the plain search buys.
- **Which search?** An index from words to rows (`indexes`) finds "form B-17"; an index of meanings (`choosing-database`) finds "time off for a new baby" under "parental leave". Each misses what the other finds, so use both. Details in the optional depth.
- **The index is a copy** (`event-logs`): fed from document changes, late by design, rebuildable. Test search on its own: "was the right passage found?" is a separate question from "was the answer right?".
- **The separate vector cluster goes.** The index is about 16 GB, which the existing database can hold and search next to the permissions that section 5 needs. `choosing-database`'s rule: no extra store before a named limit.

### 5. "What the model never sees, it cannot reveal"
- **Point:** apply the user's permissions in the search. This repairs the flaw that breaks invariant (a).
- **Steps:** follow one question. Someone in sales asks "what changes next quarter?". The best passage is in a board paper on job cuts. In the draft it enters the prompt, with a request not to mention it. The model usually complies, and "usually" is the fault: an instruction is text that influences, and enforces nothing (`reviewing-agent-designs`). A rephrased question, or a summary that hints, is enough. So filter by the user's groups inside the query. Filtering *after* taking the best 20 is safe but may leave two passages, or none, with no explanation.
- **The index lags.** Permissions copied into it may be ten minutes old (`login-permissions`, stale permissions). Check the 20 chosen documents against the source of permission before building the prompt: 20 checks, not 2 million. The same applies to old conversations: a saved answer may quote a document the reader has since lost.
- **Links:** the answer names its passages. That allows a reader to check, and proves nothing: a model can cite a passage that does not support the sentence.
- **Documents may contain instructions** addressed to the model. Here the worst result is a bad answer. One sentence; the next lesson deals with it.
- **Figure 3** here. **Check prompt 2.**

### 6. "Every light is green and the answers got worse"
- **Point:** health signals say that a reply was sent. Quality needs a fixed set of questions before each release, scores by group, and live signals after it.
- **Steps:** a prompt change asks for shorter answers. Delay, errors and cost improve. The average score on 500 fixed questions rises from 80.2% to 84.2%. Questions about exceptions to a policy fall from 39 of 50 to 29 of 50: the exception was what got cut. The average hid it (`latency-throughput`, `reliability-targets`: the same lesson about averages, a third time).
- **The set:** begin with 20 to 50 real failures; grow from complaints. Two uses: questions it cannot do yet, where a low score is fine, and questions it must keep doing, near 100%. Mark by code where possible (right document found? number correct?), by another model where not, checked against people. https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- **How sure is any of this?** Compared as two separate samples, the overall rise of 4 points has a standard error of about 2.4 and the fall of 20 points one of about 9, so neither is beyond doubt. The same 500 questions were put to both versions, so compare question by question. Among the exceptions, 12 got worse and 2 got better, a split that chance alone would give about once in 80 times. Overall, 58 got better and 38 worse, about two standard errors. With four groups inspected, one alarm by chance is not rare, and the same question can get a different answer on a second run. So: enough to stop the release, read the 12 answers and run the set again. It is not proof, and the overall rise is no surer.
- **A change of prompt, model, search or document mix is a release** (`safe-releases`): test set, a small share of traffic, comparison, way back. Record versions with each answer, invariant (b). Live signals by group: people rephrasing, asking for a person, not opening any link, thumbs down; and a sample read by humans. Each is weak alone.
- **Evidence that this is hard for experts:** Anthropic, August-September 2025: three overlapping infrastructure bugs lowered answer quality. One began by affecting 0.8% of one model's requests and reached 16% in its worst hour. Its own evaluations "simply didn't capture the degradation users were reporting". It then moved towards more sensitive tests and running them continuously on production. https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues
- **Figure 4** here.

### 7. "Filter first, count tokens, compare answers before shipping"
- **Final design in order:** check user, search with permission in the query, re-check the few, build the prompt with stable parts first, admit by tokens, stream, record versions, score.
- **Rejected:** permission by instruction; request limits only; clock near the front; vector cluster; release by impression. Also a cache of finished answers by question text: the same words from two people may need different answers.
- **Cost statement:** about $0.11 a conversation, $2,700 a day for 25,000, of which search and servers are small. Compare with the minutes saved, which is the number that decides.
- **Still fails:** confidently wrong answers remain; documents that contradict each other; the provider is one shared dependency.
- **What would change the answer:** a few hundred stable pages (skip search, include everything); answers with legal weight (a person approves, or show passages only); question volume so low that a good search page is enough.
- **Five questions:** *Where does the work wait?* in a queue measured in tokens. *Which copy is the truth?* the documents and their permissions, never the index. *What if it happens twice?* it costs twice and may say something else. *Do we need this yet?* try the search page first.

## Figures
Forms: shared simulator, prompt strips, permission grid, release console. The comparison of the three ways to supply documents is a table in the text.

1. **Shared queue simulator: short and long questions.** Specification:
   - **What it models:** reading only, because the limit that is reached is on text read. Print on the figure: "Reading only. Writing adds about 9 s to each answer and is left out."
   - **System:** 4 workers (label "places at the model"); each reads 20,000 tokens a second. Random arrivals. Job size in tokens; service time = tokens ÷ 20,000.
   - **Two kinds of job, drawn at different lengths and colours:** short question, 10,000 tokens (0.5 s); long document, 200,000 tokens (10 s).
   - **Starting state:** 2.2 requests/s, 10% long. Mean job 29,000 tokens, load 80%. Of all work, 69% comes from the long 10%. One shared line. Admission limit: "by request count", at most 20 requests waiting or running.
   - **Controls:** main: share of long requests, 0 to 30%. Second: admission *by request count (20)* / *by tokens (600,000 waiting or running)* / *by tokens, one place kept for short questions* (the other three take either kind, short ones first). Play, pause, reset. Arrival rate is fixed and displayed.
   - **Readouts:** requests/s arriving (must not move when the share changes), tokens/s arriving against the 80,000 capacity, 95th-percentile wait of short questions, refusals by kind.
   - **Expected (arithmetic):** at 20% long the mean is 48,000 tokens and the load 132%, with the same 2.2 requests/s. The load passes 100% at a mean of 36,364 tokens, which is a share of 13.9%. In the third setting the long jobs need 2.2 places at the starting mix, so the three places they may use suffice; at 20% they need 4.4, and long jobs are refused while short ones pass. The line is bounded in every setting, so overload shows as waits of several seconds and as refusals, never as an endless queue. Let the simulation compute waits; do not hard-code any.
   - **Notice:** the request meter does not move while short questions wait longer and are refused. Counting tokens limits the work admitted, and the reserved place protects the short questions.
   - *Simulated in the browser; illustrative.*

2. **SIGNATURE. One conversation, read again and again.** *Form: large prompt strips to scale.*
   - **Layout:** four horizontal strips, one per question, drawn to a common token scale (0 to 36,600). Segments: tools 2,000, instructions 1,000, then for each past turn documents 8,000, question 100, answer 400, then the new documents and question. One hue per kind of block (tools and instructions in two shades of one hue), constant through the lesson. Over each strip a treatment shows its state: *read from cache* (pale, hatched), *written to cache* (solid), *read at normal price* (outlined).
   - **Real words:** selecting any segment opens a few lines of its text (invented: a tool description, two instructions, a passage, a question, an answer, and the time stamp itself), so that the blocks are recognised as text.
   - **Starting state:** good order, cache on: strip 4 shows 28,100 reused and 8,500 written.
   - **Controls:** a small block "current time, 20 tokens" that the reader drags to the start of the instructions, after the instructions, or to the end (also three buttons for keyboard use); cache on/off; pause between questions 1 min / 10 min (10 min expires a five-minute entry). The clock cannot precede the tools, because the provider places them first; say so in a label.
   - **Motion:** when the clock moves forward, everything after it changes state from left to right.
   - **Readouts per conversation, computed:** token units, dollars, and time to first token for question 4.
   - **Values to reproduce (ignoring the 20 tokens):** good order 45,090 units, $0.106; no cache 95,400, $0.207; clock at the start of the instructions: tools are read (4 × 2,000 × 0.05), the rest written, 109,650, $0.235; clock after the instructions: tools and instructions are read (4 × 3,000 × 0.05), the rest written, 104,850, $0.226. For a 10-minute pause with good order: also 104,850, $0.226, since tools and instructions are assumed to stay warm thanks to other users; state that.
   - **Time to first token, illustrative model:** 0.4 s + tokens not read from the cache ÷ 20,000 s. Question 4: 0.8 s in good order, 2.1 s with the clock at the start of the instructions, 2.2 s without a cache.
   - *Prices sourced and dated (Sonnet 5.6: 1.25 write, 0.05 read); a selector offers the standard 0.1 read. Load and speed illustrative.*
   - **Notice:** twenty tokens in the wrong place more than double the bill and miss the target of 2 s to the first words.

3. **Who asked, and what reached the model?** *Form: grid.* Twenty-four passages as tiles in relevance order, coloured by team permission; the user is from sales. Segmented control: *instruction in the prompt* / *filter after taking the best 20* / *filter inside the search* / *plus re-check at the source*. Tiles that enter the prompt move into a box. Toggle "permission removed 10 minutes ago" changes one tile whose copy in the index is stale. Readouts: forbidden passages in the prompt, allowed passages in the prompt. *Illustrative counts, computed from the tiles:* fix them so that 17 of the best 20 are forbidden, leaving 3. Notice: only the last option gives zero forbidden and enough allowed.

4. **Would you ship it?** *Form: release console, opened in two steps.* First screen: four quiet health readings (delay, errors, cost, availability), old against new, all equal or better, and the overall score 80.2% → 84.2%. Button "show by group" opens one row per group: score before and after, and a bar divided at zero with the questions that got worse to the left and those that got better to the right. Selecting the exceptions' "worse" bar shows two invented question-and-answer pairs in which the shorter answer dropped the exception. *Illustrative.*
   | Group | Questions | Before | After | Got better | Got worse |
   |---|---|---|---|---|---|
   | Look up a fact | 250 | 205 | 225 | 30 | 10 |
   | How do I | 125 | 100 | 108 | 18 | 10 |
   | Compare | 75 | 57 | 59 | 8 | 6 |
   | Exceptions | 50 | 39 | 29 | 2 | 12 |
   | **All** | **500** | **401** | **421** | **58** | **38** |

   Notice: nothing on the first screen is false, and it still leads to the wrong decision.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `text-token` | Token (of text) | A short piece of text, often part of a word: the unit in which a language model reads, writes and is billed. |
| `prompt` | Prompt | All the text sent to a model for one answer, including instructions, documents and earlier messages. |
| `time-to-first-token` | Time to first token | The delay between sending a prompt and receiving the first piece of the answer. |
| `streaming-answer` | Streaming (an answer) | Showing an answer piece by piece while it is being written. |
| `prompt-caching` | Prompt caching | Reusing the work of reading a prompt's beginning when a later prompt begins with exactly the same text. |
| `rag` | Retrieval-augmented generation (RAG) | Searching for relevant passages and adding them to the prompt, so that the model answers from them. |
| `search-by-meaning` | Search by meaning | Finding passages whose stored numerical descriptions are close to that of the question, even with no word in common. |
| `test-set-quality` | Fixed test set | Questions with known good answers, run before each release to compare versions. |

Key `text-token` avoids a clash with "signed token", introduced in `stateless-servers`. Write "token of text" at first use.

## Terms and ideas assumed
Utilization, variable job size (`queueing`); index from words to rows (`indexes`); hit rate, staleness (`caching`); vector store, one more store costs (`choosing-database`); copy fed from a log (`event-logs`); deadline (`timeouts`); refilling allowance, refusing (`overload`); harm and averages (`reliability-targets`); small group first, comparison (`safe-releases`); permission on the object, stale permission (`login-permissions`); continuous checks (`verifying-designs`); instructions enforce nothing (`reviewing-agent-designs`).

## Misconceptions
- "We are far below the request limit, so we have capacity."
- "The model was told not to reveal it, so it may be in the prompt." What enters the prompt can leave it. (That instructions enforce nothing is `reviewing-agent-designs`; link it.)
- "The service is up and the average score rose, so the release is good."

## Check prompts
1. *The number of requests a minute has not changed since yesterday, yet short questions now wait several seconds and some are refused. What else could have changed?* The size of the requests. A few more long documents can double the work.
2. *Why not take the 20 best passages and then remove the forbidden ones?* Nothing leaks, but most of the 20 may go. The user gets a poor answer or none, and allowed passages at rank 21 to 60 were never considered.

## Self-test questions
1. Why is a limit of 20 requests a minute per user a weak protection? *One request can hold a hundred times the text of another. Limit tokens, and requests as well if you like.*
2. Why does a date at the start of the instructions raise the cost of everything behind it? *Reuse needs an identical beginning. After the first difference all text must be read again.*
3. Streaming makes an assistant feel faster. What does it not change? *The work, the cost and the time the model is occupied.*
4. When is putting all documents in the prompt the better design? *When they are few and stable enough to fit and be reused. No search can then miss anything.*
5. Why test the search separately from the answer? *A wrong answer from the right passage and a wrong answer from a missing passage need different repairs.*
6. The exceptions group fell from 39 to 29 of 50 while the average rose. What makes the fall worth acting on, and what would make it surer? *The same questions went to both versions, and 12 got worse against 2 better, with a plausible reason in the shorter answers. Four groups were inspected, so reading the 12 and running the set again would make it surer.*
7. Why is switching to a newer model a release? *Behaviour changes for every question at once, without a line of your code changing, and may be worse for some groups.*

## Contested or unknown
- Whether repeated search by the model beats one good search depends on the documents and questions. No general comparison was verified.
- Scoring by another model is common and imperfect; its agreement with people has to be checked for each use.
- Prices, limits and prompt sizes that fit change within months. The dated notes will age and the arithmetic will not.
- How providers schedule requests internally is mostly unpublished. The simulator's "places at the model" is a simplification: real servers interleave many requests in shared memory.

## Optional depth
1. **Searching by words and by meaning together.** Anthropic's test (2024): the share of relevant passages missing from the first 20 fell from 5.7% to 2.9% with both kinds plus a short description added to each passage, and to 1.9% with a second, finer sorting step. Their test sets, not a law. The size of the index of meanings: 2 million documents in two passages each are 4 million entries; at 1,024 numbers of 4 bytes, about 16 GB. https://www.anthropic.com/news/contextual-retrieval
2. **Why long and short requests interfere inside the provider too.** Each answer in progress holds memory that grows with its length; managing it better raised throughput 2 to 4 times at equal delay in the vLLM paper (2023). Link to the language-model course for the rest. https://arxiv.org/abs/2309.06180
3. **The arithmetic of one conversation,** as a table: tokens read, written and billed for questions 1 to 4.

## Hand-off
A wrong answer here is read by a person, who can doubt it. Now let the model issue the refund itself, one after another, for hours, on the strength of messages written by strangers. Next: `design-llm-agent`.

## Sources
Verified on 2026-12-31. Re-check every price and limit when writing.
- Prompt caching. Anthropic documentation. https://platform.claude.com/docs/en/build-with-claude/prompt-caching . Multipliers; the prefix is built as tools, system, messages.
- Pricing. Anthropic documentation. https://platform.claude.com/docs/en/about-claude/pricing
- Rate limits. Anthropic documentation. https://platform.claude.com/docs/en/api/rate-limits . Three limits by tier, monthly spending caps, continuous refill, cached reads not counted, limits on sharp increases.
- Introducing Contextual Retrieval. Anthropic, 2024. https://www.anthropic.com/news/contextual-retrieval . 200,000-token advice; 5.7%, 2.9%, 1.9%.
- Demystifying evals for AI agents. Grace, Hadfield, Olivares and De Jonghe, Anthropic, 2026. https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- A postmortem of three recent issues. Sam McAllister, Anthropic, 2025. https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues
- Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. Lewis and others, 2020. https://arxiv.org/abs/2005.11401 . Origin of the name; abstract only.
- Efficient Memory Management for Large Language Model Serving with PagedAttention (vLLM). Kwon and others, 2023. https://arxiv.org/abs/2309.06180 . Abstract only.
