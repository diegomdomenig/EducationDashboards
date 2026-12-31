# Outline: Redundancy: why two of everything still goes down (`redundancy`, 6.4)

**Central question:** Why do systems with two of everything still go down?

Hard ideas (two only): (1) correlated failure: the calculation for spare copies assumes independence that real systems lack; (2) limiting reach: arranging the system so that one fault touches few customers.

## After this lesson the reader can explain
1. How availability multiplies along a chain and improves side by side, and what assumption the second calculation needs.
2. Why a third copy adds almost nothing once a shared cause dominates.
3. Why spare capacity has to be running before the failure, and how much three buildings need.
4. Why a system should be able to continue without the part that starts and configures it.
5. How cells reduce the number of customers a fault reaches, and why they do not reduce the number of faults.

## Opening
After 6.3 Balcony can turn work away and stay up. Now its operator doubles everything: two balancers, two groups of servers, two caches, two payment accounts, a database with a follower ready to lead. The arithmetic promises about 13 seconds of failure a month. That night a security certificate, installed on both balancers on the same day a year earlier, expires on both in the same second. Nothing broke, and every spare is in perfect condition.

## Sequence

### 1. Thirteen seconds a month
- **Point:** parts needed one after another multiply their availabilities; spare copies multiply their unavailabilities, if they fail independently.
- **Reasoning, chain:** a purchase needs five parts (balancer, servers, cache, database, payment provider). With each at 99.9%, all five work 0.999^5 = 99.5% of the time: about 3.6 hours of failure in 30 days, against 43 minutes for one part (`requirements`). Every added necessary part lowers the total. This is another argument for fewer parts.
- **Reasoning, side by side:** two copies, each down 0.1% of the time, are both down 0.1% × 0.1% = one millionth of the time. Five such pairs in a chain: 99.9995%, or 13 seconds in 30 days.
- The second result multiplied two probabilities. That is allowed only when one failure says nothing about the other.
- **Figure 1.**

### 2. What the copies share
- **Point:** copies fail together through what they have in common, and that common part sets the limit.
- **Reasoning:** add a shared cause that takes both copies down 0.1% of the time. Two copies at 99% then give 99.89%. A third copy brings 99.90%, and a tenth no more. Past the second copy, money spent on copies is wasted until the shared cause is addressed.
- **Kinds of shared cause, each with a Balcony line:** place (one building's power and cooling); change (the same release or configuration on both, `safe-releases`); time (certificates, leap days, disks bought together); identity (one credential that controls all copies); dependency (both copies ask the same name service or provider); load (when one dies the survivor gets everything).
- **Evidence:** in Google's one-year study of its storage machines, 37% of node failures belonged to a burst of at least two nodes, and larger bursts tended to share a rack. The authors found that models of availability stand or fall on how they treat correlated failures. (Ford and others, 2010) https://www.usenix.org/legacy/event/osdi10/tech/full_papers/Ford.pdf
- **What to do:** make copies differ where it is cheap. Different buildings; releases that reach one building at a time; certificates that expire on different days. Amazon's article describes deploying to two zones of a region on different days. Complete difference (two separately written programs) is rarely worth its cost.
- **Figure 2** (signature) here.

### 3. The spare must already be running
- **Point:** a copy helps only if the survivors can carry the load without anybody starting anything.
- **Capacity:** Balcony needs 575 busy cores at peak, which means 896 cores at a healthy utilization (`timeouts`). In one building that is 56 servers. For three buildings to survive the loss of one, any two must hold 56: 28 in each, 84 in total. That is 50% more, the figure Amazon gives for three zones. With two buildings it would be 100% more. With all 84 running, the daily peak keeps 43% of 1,344 cores busy. The sums of `overload` stand: the on-sale is planned on the 56 that remain if a building is lost.
- **The other plan:** keep 56 and start 28 when needed. It is cheaper until the day it is needed. Starting machines uses the **control system** (define: the part that starts, places and configures the others), and a lost building is when everyone asks it at once. The part that does the daily work keeps running without it.
- **Name:** static stability. Amazon's article: "the overall system keeps working even when a dependency becomes impaired". https://builder.aws.com/content/3K9SiqiJ369TGkkGzqPM95BuYWI/static-stability-using-availability-zones . Link back in one sentence to 6.2: in October 2025, running EC2 machines were unaffected while launching new ones failed for hours. Machines that were already running kept running. That is the narrow lesson: a plan that needed new machines could not get them. (Other parts of the incident hurt running systems too, so do not claim that those with spares noticed nothing.)
- **The same principle small:** servers keep their last good configuration when the configuration service does not answer. Cost: they may run on old settings, so revoking something takes effect late.
- **Figure 3.**

### 4. Make the fault smaller
- **Point:** some shared causes cannot be removed, such as a bug in your own program. Then limit how many customers one instance of it reaches.
- **Reasoning:** one organizer's page triggers a bug that crashes whichever server handles it. The balancer passes the request to the next server, and the next. With one pool of eight groups of servers, all customers go down. Now give each eighth of the organizers its own group and never cross over: the fault takes down one eighth, 12.5%. The number of faults is the same.
- **Name:** cell, a complete slice that serves some customers and shares as little as possible with the others.
- **Honest limits for Balcony:** its orders sit in one database by decision (`sharding`). Cells of servers contain a server fault and do nothing for a database fault. Going further would mean splitting orders, which was rejected for good reasons. Whatever assigns customers to cells is itself shared, so keep it small. An uneven customer (the famous artist) fills a cell alone.
- **Evidence:** Slack moved to a layout in which services in one zone talk only to others in the same zone, after a network fault in one zone on 30 June 2021 that different parts saw differently. They wanted to be able to empty a zone within 5 minutes, in steps as small as 1% of traffic. https://slack.engineering/slacks-migration-to-a-cellular-architecture/
- **Figure 4.**

### 5. Is a second region worth it?
- **One paragraph.** A second region protects against the rarest shared cause and charges for it every day: a second set of servers and data, either a delay on every purchase while the far copy confirms or some lost orders at a switch (`replication`), and a switch that must be practised. Taking writes in both reopens the conflicts of `failover`. It does not cover a bad release sent to both, a stolen credential or the payment provider. For Balcony three buildings in one region are enough. A second region becomes reasonable when an outage of several hours costs more than running it, or a law or contract requires it. A backup kept in another region is far cheaper, and comes next.

### 6. Every copy agrees
Hand-off.

## Figures
1. **A chain of pairs.** *Form: calculator drawn as the chain itself.* Five parts in a row. Click a part to give it a second copy; slider for the availability of each copy (99% to 99.99%). Readout: total availability and failure per 30 days, computed. Start: single copies at 99.9%, showing 99.5% and 3.6 hours. All doubled: 99.9995%, 13 s. A line under the result reads "assuming failures are independent". *Illustrative.*
2. **SIGNATURE. A year of cards.** *Uses the shared BALCONY MAP.* *Form: map with a deck of events and one strip for the year.*
   - *What the map must show:* user; balancers; program servers; cache; orders database (leader and one follower; the second follower is left out for simplicity); payment accounts, with the provider outside Balcony's boundary; activity store; control system; a release and settings source feeding the servers. Every copy is a separate, breakable shape, and selecting it shows its attributes: building, release group, settings group, certificate date, credential, provider.
   - *Starting attributes:* two copies of each part, one in building East and one in West. Everything else is shared: both server groups in release group 1 and settings group 1, both balancers with a certificate ending 3 November, both payment accounts at provider P.
   - *Cards name one attribute value or one machine.* A card strikes every shape that has the value. The map then computes whether purchases still work: each part of the chain needs one copy that was not struck. If one has none, purchases stop for the card's repair time. If each still has one, the loss is only the switch-over.
   - *Deck (repair times illustrative):* a disk fails; a server dies; building East loses power (30 min); release group 1 gets a bad release (40); settings group 1 gets a wrong setting (25); certificates of 3 November expire (90); provider P is down (60); the control system is down (120; strikes nothing that carries purchases). *Switch-over losses:* new database leader 1 min; a release or setting that hits one of two server groups harms half the purchases for 5 min = 2.5; second provider 2 min; the rest 0.
   - *Two reader actions on a selected part:* "add a third copy" (new building, all other attributes inherited) and "make copies differ" (gives the copies different values of one attribute the reader picks).
   - *Controls:* draw next card, play the year, reset.
   - *Year strip, at true scale:* two bars on one linear axis of minutes: the calculated 2.6 minutes a year (five pairs of 99.9% parts, independent failures) as a hairline, and the total of the cards. Switch: "independent failures only" or "shared causes too".
   - *Starting state:* the whole deck already played on the starting attributes: 1 + 40 + 25 + 90 + 60 = 216 minutes, 99.96%, with the certificate card open and both balancers struck.
   - *Computed:* a third copy of anything leaves 216. Making release groups, settings groups, certificate dates and providers differ gives 1 + 2.5 + 2.5 + 0 + 2 = 8 minutes, about 99.998%.
   - *Notice:* adding copies does nothing to the bar; changing what the copies share does. No broken machine contributes.
3. **Lose a building.** *Form: three stacked columns against a demand line.* Choose 56, 70 or 84 servers and remove one building. Demand 575 cores; mark 65% and 100% busy. Computed: 56 leaves 37 servers (597 cores, 96% busy: up, and past the sharp rise of `queueing`); 84 leaves 56 (64%). Toggle "control system can start machines", with a delay slider. Notice: 56 survives only on paper.
4. **Eight groups, one poisonous request.** *Form: customer grid.* 280 organizers as small squares, coloured by group; one sends the bad request. Switch: one pool (100% down) or eight cells (12.5%, 35 organizers). *Computed.* Notice: the same fault each time, and a different number of people. The optional block shows the same grid with a third arrangement, each organizer on two groups of the eight (28 pairs, 3.6% lose both).

## Terms introduced here
| key | term | definition |
|---|---|---|
| `correlated-failure` | Correlated failure | Several copies failing together because of something they share. |
| `control-plane` | Control system (control plane) | The part that starts, places and configures the parts that do the daily work. |
| `static-stability` | Static stability | Continuing to work on what is already running, with no change needed at the moment something fails. |
| `cell` | Cell | A complete slice of a system that serves some of the customers and shares as little as possible with other slices. |
| `availability-zone` | Zone | One or more data centres in a region, separated so that they should not lose power or network together. In this course, "building". |

## Terms and ideas assumed
Availability, 99.9% = 43 minutes (`requirements`); failover time and stranded writes, region (`failover`); majorities, why three buildings (`consensus`); health checks (`load-balancing`); unsplit orders (`sharding`); headroom (`queueing`); refusing excess (`overload`).

## Misconceptions
- "Two of everything is twice as safe." It removes independent faults, which were seldom the large ones.
- "Machines can be added when a building fails." That relies on the control system at its worst moment.
- "Cells prevent failure." They decide who is affected.

## Check prompts
1. *Two copies, each 99% available, and a shared cause that stops both 0.1% of the time. What does a third copy add?* Almost nothing: 99.89% becomes 99.90%.
2. *Three buildings, 56 servers needed. How many should run in total?* 84, so that any two buildings hold 56.

## Self-test questions
1. Why does adding a required part lower availability even if the part is good? *The request now needs it to work as well, so its failures add to the others.*
2. What assumption lies behind "one in a million" for two copies? *That their failures are independent.*
3. Name three things two servers in different buildings still share. *The release, the configuration, the credential; also certificates, name lookup, the database.*
4. Why is running at 43% busy not waste? *It is the capacity that carries the load when a building is lost, without starting anything.*
5. The control system is down for an hour. Which design notices? *One that needs to start, move or reconfigure something in that hour.*
6. A bug crashes any server that handles one customer's page. Why do more servers not help? *The request is sent on to each of them. Only separation limits it.*
7. When is a second region a poor purchase? *When the likely outages come from releases, credentials or providers, which it would share.*

## Contested or unknown
- Real failure rates and correlations are rarely published. The Google study is from 2010 and one company.
- How far to divide into cells: more cells mean less reach, more spare capacity and more to operate. No general rule.
- Whether several regions are worth it for a middling business is argued both ways; the answer depends on the cost of an outage.

## Optional depth
1. **Shuffle sharding** (with the third arrangement of Figure 4). Give each customer two of eight workers. There are 28 pairs, so a customer whose requests kill both workers takes down only the 1 in 28 who share exactly that pair; those who share one worker still have the other (they must try it). Amazon's DNS service used 2,048 virtual name servers with four per domain, about 730 billion combinations. https://builder.aws.com/content/3F06NpJ8YeoIGP8VHTw4n81pFn8/workload-isolation-using-shuffle-sharding

## Hand-off
Three buildings, three copies of the orders, each exact and up to date. At 14:07 a script deletes every order on the leader. Within a second all three copies agree that they are gone. Next: `backups-recovery`.

## Sources
- Static stability using Availability Zones. Becky Weiss and Mike Furr (the page names Furr only), Amazon Builders' Library, 2019. URL above. Definition, control and data plane, 50% extra, zones released on different days.
- Workload isolation using shuffle-sharding. Colm MacCárthaigh, 2019. URL above.
- Slack's Migration to a Cellular Architecture. Cooper Bethea, Slack, 2023. URL above.
- Availability in Globally Distributed Storage Systems. Ford and others, Google, OSDI 2010. URL above. 37% (text of PDF read).
- Summary of the DynamoDB disruption, AWS, 2025. https://aws.amazon.com/message/101925/ . Running instances unaffected by the launch failures; the database service was down and load balancer checks removed good capacity.
- The certificate story and the card durations are invented and must be labelled.
