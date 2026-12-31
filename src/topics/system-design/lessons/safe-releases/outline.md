# Outline: Safe releases: shipping a change that may be wrong (`safe-releases`, 6.7)

Show a "last checked" date.

**Central question:** How do you release something that may be wrong?

Hard ideas (two only): (1) gradual exposure, with a comparison and time to notice; (2) everything that changes behaviour is a release.

## After this lesson the reader can explain
1. Why tests before release leave a class of faults that only production shows.
2. Why a small first group must beat the ordinary failure rate before it proves anything, and which faults pass through it unseen.
3. Why the watching time matters as much as the size of the group.
4. How configuration, data and scaling slip past a careful release process.
5. Why taking a change back is the first response, and what cannot be taken back.

## Opening
In 6.6 a faulty version harmed one buyer in ten of one organizer for 35 minutes. It had passed every test: the test data held no discount rule stored in the old form. What kept it small was that the new version ran on a tenth of the servers. What let it last was that nobody was comparing the two versions: the new one was failing 15% of its purchases and the old one none. Suppose it had run on all of them. Then ask what else could reach all of them at once.

## Sequence

### 1. The fault that tests did not contain
- **Point:** tests check the cases someone thought of. Production has the others.
- **Reasoning:** real data in odd shapes, real load, real neighbours, old and new running together, hours of running time. More tests help and never finish the list. So treat each release as a question put to production, and ask it of a few users first.
- **Agents raise the rate:** more changes, written faster, read less closely. Survey evidence: DORA's 2025 report (nearly 5,000 respondents) associates AI adoption with higher delivery throughput and still with higher delivery instability. It is a survey, and shows association. https://services.google.com/fh/files/misc/2025_state_of_ai_assisted_software_development.pdf

### 2. A few users first
- **Point:** exposure limits harm; comparison finds the fault; an automatic stop acts on it.
- **Reasoning:** Balcony has 10 million visits a day, about 6,900 a minute. A fault breaks 20% of visits and is noticed and undone within 3 minutes. Sent to all: about 4,170 people harmed. Sent to 1% first: about 42. Google's workbook makes the same sum for the budget: 20% errors on a 5% group add 1% to the total. https://sre.google/workbook/canarying-releases/
- **Compare with what?** With unchanged servers at the same moment, not with yesterday. Friday evening differs from Friday noon by more than most faults do. Compare user-facing measures (`reliability-targets`), few of them, broken down by version.
- **Automatic stop:** the comparison is made by a program that can halt and take back. At 03:00 nobody is reading a chart.
- **Release along the lines of failure:** one building at a time (`redundancy`), so that a bad release is a lost building, for which spare capacity exists.
- **Figure 1** (signature) starts here.

### 3. What the small group cannot see
- **Point:** some purchases always fail. A small group has to show clearly more failures than that, so it needs enough events, and it misses rare and slow faults.
- **Rare:** normally 1 purchase in 1,000 fails. A fault adds 1 in 500. In 2,500 purchases it adds 5 failures to 2.5 ordinary ones. The ordinary count wanders by about 1.6 (its square root), so 5 extra is three times the usual wobble: about the least a program should act on. A 1% group sees 1.4 of Balcony's 139 purchases a minute, so this takes about 30 hours; a 10% group takes 3.
- **Rarer still:** a fault in 1 of 5,000 adds 5 failures to 25 ordinary ones in 25,000 purchases, which looks like nothing. It takes about 225,000 purchases: 11 days at 10%. When the extra rate is far below the ordinary rate, dividing it by ten multiplies the wait by a hundred. No stage catches this; the breakdowns of `reliability-targets` or a complaint will.
- **Two consequences:** lowering the ordinary failure rate makes every release easier to judge. And a release to everyone leaves no unchanged group to compare with. For the 1 in 500 fault about five people are harmed before it shows, whatever the group size. The small group saves the harm between that moment and the decision, and costs a day.
- **Slow:** a leak fills memory after six hours. Any stage shorter than that looks perfect, and then all servers of the last stage fail together.
- **Conditional:** a fault that needs Northlight, or midnight, or the daily peak, shows only if the group contains it.
- **So:** stages grow, and watching times are set by the slowest harm worth catching. Amazon's published practice (2020): a first stage on one machine or at most a tenth of requests; at least an hour there, at least 12 hours after the first group of regions, 2 to 4 hours after each later one, and sometimes a minimum number of requests; four or five working days in all. https://builder.aws.com/content/3ErTKQOTKc5NIw031UePBPxTQ6I/automating-safe-hands-off-deployments
- **Cost:** a repair waits in the same line. Urgent fixes need a faster path, and that path is where mistakes go. For two people and thirty requests a second, two stages and an hour are plenty.
- **Figure 2.**

### 4. Installing it is not switching it on
- **One paragraph.** Put the new behaviour behind a switch that is off (feature flag), install it everywhere slowly, then switch it on for staff, for one venue, for 1% of visitors. Switching off takes seconds, and the group can be chosen by customer. Each switch doubles the possible behaviours, so old ones must be removed. The point that the next section needs: a switch is a setting, and a setting can reach everyone at once.

### 5. Everything that changes behaviour is a release
- **Point:** the most careful process protects nothing that goes around it.
- **Google Cloud, 12 June 2025:** new code for a quota check had been released region by region from 29 May. The path was never exercised in that release, because it needed a kind of policy that nobody had yet. It lacked error handling and a switch. On 12 June a policy with blank fields was written, copied worldwide within seconds, and the code crashed everywhere. The cause was found within 10 minutes and an off switch was rolled out within about 40; the largest region took up to 2 hours 40 minutes, as restarting tasks together overloaded what they depended on (the loop of 6.2). https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW
- **Cloudflare, 18 November 2025:** a change in database permissions made a query return duplicate rows. A file of features for detecting bots, rebuilt every five minutes and sent to the whole network, doubled in size and passed a limit of 200 features, where about 60 were in use. The program stopped with an error. Failures began about 11:20 UTC, the main impact ended at 14:30 after a known good file was sent, and everything at 17:06. https://blog.cloudflare.com/18-november-2025-outage/
- **Discord, 25 March 2026:** servers were made larger and fewer, a routine scaling change. Half of those in the first zone stopped before handing over, about 17% of all sessions. One sentence; the story is in `design-chat`. https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **Common shape:** data or settings, not a new program, reached every place faster than anyone could notice. Program code had stages; these did not.
- **Rule:** give data and settings the same stages, the same comparison and the same way back. Check generated files as strictly as input from strangers. When a new file is bad, keep the last good one.
- **Tension:** some data must spread at once: a revoked key, a blocked attacker. Give these a narrow format that can do little else.
- **Figure 3.**

### 6. Take it back first
- **Point:** when harm follows a change, undo the change before explaining it. This works only if undoing was prepared.
- **Reasoning:** the last version is known to work, and the diagnosis is not known at all. Undoing in stages is quick when the old version is still installed or the switch exists.
- **Old and new run side by side** in every gradual release, and again when taking back. So each must read what the other writes. Amazon's article: the usual reason a release cannot be undone is a change in format between parts. Its remedy takes two releases: first teach every server to read the new form, later start writing it. https://builder.aws.com/content/3F04j2yRAAMBuPSPs50xwXZqg01/ensuring-rollback-safety-during-deployments
- **Worked on the Northlight fault:** Balcony wants discount rules stored in a new form. The faulty version read and wrote only the new form, and Northlight's rules were still in the old one. Repaired: release one reads both forms and still writes the old. When it is everywhere, release two starts writing the new form. If release two is taken back, release one can read whatever it wrote. Reading the old form is removed only when no old rule is left. The rules of compatibility are `api-design`; the order for data is `live-migration`.
- **What cannot be taken back:** emails sent, cards charged, rows deleted or written wrongly. For these the change back is a repair (`workflows`, `backups-recovery`), so their first group should be smaller still. A new page layout can be switched off, an extra column can be undone with care, an email campaign can only be followed by another email.

### 7. Why did it make sense at the time?
- **One paragraph.** The engineer who released the faulty version ran the full test set, and it passed. A review that ends in "someone was careless" changes nothing that the next careful person will meet. Ask what they could see, what made the step look safe, and which stage could have caught it. Outcome here: add stored rules in the old form to the test data, and compare versions broken down by organizer. Google's definition of a blameless review: identify contributing causes "without indicting any individual or team". https://sre.google/sre-book/postmortem-culture/ The follow-up work still has an owner and a date.

### 8. Section 6 on the map
Recap with Figure 4, then hand-off.

## Figures
1. **SIGNATURE. Harm is an area.** *Form: large area chart with one thin row of servers above it.*
   - *View:* time runs across, share of visitors on the new version runs up. A staged release is a staircase, an all-at-once release a wall. The part of the area in which people are being harmed is saturated, and its size is the number of people harmed (share × time × visits a minute × fault rate). The thin row shows the 84 servers in three buildings, coloured by version.
   - *Controls:* main control: release plan, "all at once", "1% → 10% → one building → all", or custom stage sizes and watching time (10 min, 1 h, 12 h). Fault: obvious (20% of visits, seen and undone in 3 minutes), rare (1 purchase in 500), slow leak (a server fails after 6 hours). Automatic stop on or off.
   - *Model:* ordinary failure rate 0.1%. The stop fires when the changed group shows at least five failures more than the unchanged group would, and the excess is at least three times the square root of the ordinary count (state the rule on the figure). For the obvious fault the 3 minutes include taking back.
   - *Readouts:* people harmed, share of the fleet reached when stopped, hours until fully released if the change is good.
   - *Starting state:* obvious fault, staged plan, stopped at 1%: a sliver of about 42 people, with the all-at-once wall of about 4,170 as a pale outline behind it.
   - *Notice:* the staircase removes nearly all the harm of the obvious fault. The leak passes under every step shorter than six hours and fills the area later.
   - *Computed; illustrative.* 1% of 84 servers is one server.
2. **How long until the difference is visible?** *Form: log-log chart.* X: group size, 0.1% to 50% (beyond half, the unchanged group becomes the small one). Y: time. Lines for faults that add 1 failure in 5, 50, 500 and 5,000 purchases. Computed: purchases needed = the larger of 5 / f and 9 × b / f², where f is the added rate and b the ordinary one; time = that ÷ (139 a minute × share). The unchanged group is treated as large, a stated simplification. Control: ordinary failure rate b (0, 0.1%, 1%). Horizontal marks at 1 hour, 12 hours, 1 week. Start: 0.1%, where 1 in 500 at 10% takes 3 hours and 1 in 5,000 takes 11 days. Notice: raise the ordinary rate to 1% and the 1 in 500 line rises ninefold, while the obvious fault hardly moves. At 1% for an hour only faults above about 1 in 17 are seen.
3. **Two roads to production.** *Form: side-by-side paths, played once.* Left, code with four gates. Right, a settings file that goes to every server within seconds. The same fault is sent down each. Toggle: put the settings on the staged road; keep last good file. Below, a small sourced table: Google, Cloudflare, Discord; what changed, how fast it spread, what stopped it. Mechanism illustrative, table sourced.
4. **Balcony after Section 6.** *Uses the shared BALCONY MAP in recap mode.*
   - *Must show:* the Section 5 architecture plus: time limits on the calls to the payment provider and search; the waiting room at the edge; three buildings with 28 servers each and one copy of the orders database in each; backups under a separate account; a target attached to the purchase path; a staged release path entering one building at a time. The payment provider and the email sender stay outside Balcony's boundary.
   - *Starting state:* new parts highlighted, older ones muted. No fault active.
   - *Controls:* select a new part to read three lines: what was added, what broke to justify it, what new problem it brought. "Break this" on each part.
   - *Text for the new parts:* time limits / a slow provider stopped the listing page / unknown outcomes. Waiting room / 500,000 arrivals / people refused, one more part on the worst day. Three buildings / shared causes / 50% idle capacity. Backups / a copied deletion / drills, and data that is hard to erase. Target / nobody knew how much failure was acceptable / a budget that must be respected. Staged releases / a change that reached everyone / slower repairs, two versions at once.
   - *Readouts:* the lens of this recap is how far a fault gets: breaking a part shades everything it reaches, and a small buyer's page shows which actions stop and which continue.
   - *Notice:* most additions prevent nothing. They decide how far a fault gets.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `canary` | Canary release | Giving a change to a small part of production first and comparing it with the unchanged rest. |
| `bake-time` | Watching time (bake time) | How long a stage is observed before the change goes further. |
| `feature-flag` | Feature flag | A switch that turns behaviour on or off for chosen users without installing a new program. |
| `roll-back-release` | Taking back a release (rollback) | Returning to the previous version. Not the rollback of a transaction. |
| `blameless-review` | Blameless review | An account of an incident that asks why each action made sense at the time, in order to change the conditions. |

`transactions` owns "rollback" for a transaction. Say once that the word has two uses.

## Terms and ideas assumed
Error budget, breakdown by version, the Northlight story (`reliability-targets`); three buildings, spare capacity, correlated failure (`redundancy`); draining a server (`load-balancing`); restarting together (`retry-storms`); compensation (`workflows`).

## Misconceptions
- "It passed the tests, so it is safe to send to everyone."
- "It is only a configuration change." Settings reach every machine faster than code does.
- "A 1% stage catches problems." It catches frequent, fast ones.

## Check prompts
1. *A fault hits 1 purchase in 500. You release to 1% for one hour. Will you see it?* Almost certainly not: about 83 purchases, 0.17 expected failures from the fault, and 0.08 ordinary ones.
2. *Code is released in four stages. A file of rules, rebuilt every five minutes, goes to all servers at once. What is the size of your first stage?* All of it. The file can change behaviour as much as code can.

## Self-test questions
1. Why compare with unchanged servers now, not with the same servers yesterday? *Load and visitors differ by the hour, which can hide or imitate a fault.*
2. The ordinary failure rate falls from 1% to 0.1%. Why do releases get safer, with no change to the release process? *The same added fault stands out after far fewer purchases, so it is stopped earlier.*
3. A leak kills servers after six hours. Which part of the plan catches it? *Watching time longer than six hours. Stage size does not matter.*
4. Why did Google's region-by-region release not reveal the fault? *The code path needed data that did not exist yet, so nothing exercised it.*
5. Why does taking back need old and new to understand each other's data? *Both run during the change, and the old version must read what the new one wrote.*
6. Why undo before understanding? *Harm continues while you think, and the earlier version is known to work.*
7. Which changes deserve the smallest first group? *Those whose effects cannot be undone, such as charges, emails and deletions.*

## Contested or unknown
- The right stages and times are set by experience. Published schedules such as Amazon's come from organizations far larger than most.
- DORA's result on instability is an association in survey answers, and its cause is debated.
- Whether to make data that must spread quickly wait at all is a real conflict for security companies.

## Optional depth
1. **Two complete copies instead of stages.** Run the new version beside the old and switch all traffic over (often called blue-green). Going back is instant, but every user meets the fault at once, and it needs double capacity for a while. It answers "can I return?" and not "how many are harmed?"

## Hand-off
Balcony can now survive a slow provider, a crowd, a lost building, deleted orders and a bad release. Each release is safe on its own. But Balcony now has eighty engineers, with agents writing much of the code, and every change touches the same code. Next: `boundaries-services`.

## Sources
- Canarying Releases. Google SRE workbook, 2018. https://sre.google/workbook/canarying-releases/
- Automating safe, hands-off deployments. Clare Liguori, Amazon Builders' Library, 2020. URL above.
- Ensuring rollback safety during deployments. Sandeep Pokkunuri, Amazon Builders' Library. URL above.
- Google Cloud incident report, 12 June 2025; Cloudflare, 18 November 2025; Discord, March 2026. URLs above. Google's page gives slightly different start and end times in its two reports; use only the times above.
- DORA, State of AI-assisted Software Development, 2025. URL above. Text searched for throughput and instability; respondents' number from Google's announcement.
- Postmortem Culture. Google SRE book. https://sre.google/sre-book/postmortem-culture/
