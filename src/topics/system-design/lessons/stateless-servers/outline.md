# Outline: Making servers interchangeable (`stateless-servers`, 3.2)

**Central question:** What must change before a second copy of the server is safe to run?

Hard ideas (two only): (1) a copy is safe only when nothing a later request needs is kept in the server itself; (2) moving that state out sends load and connections to the shared store.

## After this lesson the reader can explain
1. Why a bigger machine is often the right first answer, and which two problems it cannot solve.
2. Where a server hides state, and what users see when a second copy is started without moving it.
3. Why a scheduled job needs one owner, and how a uniqueness rule in the database supplies it.
4. Why adding servers can exhaust the database's connections while the database is mostly idle.
5. When code that a platform runs per request fits, and what it brings with it.

## Opening
Balcony needs about 58 cores of work at peak, about 90 with headroom. That does not require a second machine: a cloud provider rents single machines with 192 cores and 768 GiB of memory (AWS m8a.48xlarge, 2026; https://aws.amazon.com/ec2/instance-types/m8a/). Moving to one needs no change to the code. Then on a Tuesday afternoon a security update has to be installed and the machine must restart. All of Balcony restarts with it. The team starts a second copy of the program on another machine, and within minutes visitors report being logged out on every other click.
Each of the 192 processors is a physical core, as `estimating-load` records; keep the two lessons identical.

## Sequence

### 1. Buy the bigger machine first
- **Point:** scaling up is a legitimate answer, and its limit is usually not size.
- **Reasoning:** it changes no code, keeps one queue for all cores (3.1), and creates no coordination. Costs: price climbs, a largest size exists, and above all one machine is one thing that can stop. It stops for faults and for every release or update, and then the available capacity is zero. A second machine is needed for replacement before it is needed for capacity. Give the rough rule: stay on one while its size is comfortable and minutes of planned downtime are acceptable.
- Define scaling up and scaling out here.

### 2. A second copy breaks whatever the first one remembers
- **Point:** the program assumed that the next request would reach the same memory and the same disk.
- **Walk the failures on Balcony, with two copies taking turns:** login sessions kept in memory (each click has an even chance of reaching the server that knows you); an uploaded event poster saved on one server's disk (missing on half the views); a counter that locks an account after 5 wrong passwords (with six servers it allows up to 30); the nightly reminder email (sent once per server). Each is the same fault: state kept in one copy.
- **Quote:** "Any data that needs to persist must be stored in a stateful backing service, typically a database." https://12factor.net/processes. Also from that page: a restart usually wipes local memory and files even with one process, so the fault existed before the second copy and only showed during restarts.
- **Figure 1 (signature).**

### 3. Give each piece of state one home that all copies can reach
- **Point:** "stateless" describes where state lives. It has not gone away.
- **Reasoning, in order:** sessions become a row in the database, and the browser keeps only a random identifier. Counters become rows too. Uploads go to object storage: a separate store for whole files, each fetched by name. It suits large files that are read whole, and keeps them out of the database (`data-models` promised this).
- **Two alternatives, with their cost.** Sending every visitor back to the same server (sticky sessions) avoids moving anything, but that server's loss logs its visitors out, and new servers receive only new visitors. The twelve-factor text rejects it outright; present that as a strong position, since it is workable for a while. Signed tokens: the browser carries the session itself, signed by the server so it cannot be altered. No lookup is needed, and it is hard to withdraw before it expires. First look only; `login-permissions` continues.
- **Price:** one more database read for every request, 1,150 per second at peak. Mark it as a debt that `caching` pays.

### 4. A scheduled job needs exactly one owner
- **Point:** let the database decide who runs it.
- **Reasoning:** every server wakes at 09:00 and tries to insert the row (reminders, today's date). A uniqueness rule lets one insert succeed. The others see the conflict and stop. This is the argument from `concurrency`: a rule enforced in one place decides a race that checking first cannot. PostgreSQL can skip the losing insert without an error (`ON CONFLICT DO NOTHING`, https://www.postgresql.org/docs/current/sql-insert.html).
- **What it does not solve:** if the winner crashes halfway, the row says "claimed" and half the reminders are missing. Claimed is not finished. `queues` and `idempotency` take this up.
- Running the job on one special server works too, and that server is again the one you cannot lose.
- **Figure 2.**

### 5. Interchangeable means any server can be stopped at any time
- **Point:** this is what the work bought.
- **Reasoning:** updates proceed one server at a time, a faulty machine is replaced and not repaired, and capacity changes by adding copies. Hamilton's test (2007): operators should be able to take down any server at any time without first draining its work. https://www.usenix.org/legacy/event/lisa07/tech/full_papers/hamilton/hamilton_html/ (`load-balancing` shows the gentler stop for planned work.) One sentence on containers: the program packaged with everything it needs, so each copy starts the same way.
- **What it now demands:** while servers are updated one at a time, two versions of the program run side by side on the same stored state, so each must understand what the other writes. `safe-releases` takes this up.
- **Size Balcony:** the peak needs 57.5 busy cores. Buy 96, and the number of pieces decides what losing one costs. Two servers of 48: one stopped leaves 48, too few. Three of 32: 64 left, 90% busy. Six of 16: 80 left, 72% busy, and with two stopped 64 left, 90%. Twelve of 8 lose even less, and each brings its own connections to the database, which is the next section. Balcony takes six.
- **Figure 3.**
- When local memory is fine: anything that can be lost and rebuilt.

### 6. Every copy brings its own connections to the one database
- **Point:** connections run out by count, not by work.
- **Reasoning:** a connection is a held resource on the database side, and PostgreSQL's default maximum is typically 100 (https://www.postgresql.org/docs/current/runtime-config-connection.html). If each server keeps 20 open, five servers use 100 and the sixth is refused. Yet by requests in progress = rate × time, 1,150 requests per second that each need the database for 10 ms (illustrative) use only 11.5 connections at once. A pool shared by all servers, placed in front of the database, lends a connection for a transaction and takes it back. 25 shared connections would be 46% busy.
- **Condition:** holding a connection while waiting for something else (a slow card call inside a transaction, from `transactions`) defeats the pool.
- **Real anchor:** OpenAI's managed PostgreSQL allows 5,000 connections per instance. In their benchmark, pooling cut average connection time from 50 ms to 5 ms. They report past incidents from connection storms that used up all connections. https://openai.com/index/scaling-postgresql/
- **Signal:** connections in use against the limit, and time spent waiting for one.
- **Figure 4.**

### 7. The extreme case: a copy per request
- **Point:** if servers hold nothing, a platform can start them on demand and charge by use (often called serverless). It is the same design taken to its end. One block, a category and not a product tutorial.
- **Start-up delay:** AWS reported in 2021 that such cold starts occur in under 1% of invocations and take from under 100 ms to over 1 second. https://aws.amazon.com/blogs/compute/operating-lambda-performance-optimization-part-1/
- **Connections:** in the simplest form each running instance handles one request and opens its own database connection. 1,150 per second at 100 ms each is 115 instances, over the default limit of 100, so an outside pool is needed. (Newer forms let one instance serve several requests at once.)
- **Price:** cheap when idle, dearer when steadily busy. By AWS's December 2026 prices the crossing is very roughly at 40% busy, if requests do not spend their billed time waiting. https://aws.amazon.com/lambda/pricing/
- **Fit:** rare or very spiky work, such as resizing an uploaded poster. Balcony keeps servers for its pages: its load is predictable, it wants its database connections open and reused, and it depends less on one platform.

## Figures

1. **SIGNATURE: twelve screens of one visit.** *Form: filmstrip of small screens, computed from rules.*
   - **Main view:** 12 consecutive screens seen by one visitor, in a row (3 rows of 4 on a narrow screen). Each is a small Balcony page framed in the colour of the server that answered it and labelled with the server's number. One kind of state is shown at a time, and only the part of the screen that depends on it is drawn strongly.
   - **Controls:** what to follow (login / poster / wrong-password limit); where it lives (login: server memory, database row, signed token; poster: server disk, object storage; limit: server memory, database row); number of servers, 1 to 6; switch "replace server 1 after screen 6".
   - **Starting state:** login, in server memory, 2 servers, no replacement. The visitor logs in on screen 1, and "Hello Ana" is present on six screens and gone on the other six.
   - **Rules to implement:** servers take turns, so screen i goes to server ((i - 1) mod n) + 1. What was written on server 1 at screen 1 (login, poster) is found only there until it is moved. For the limit, every screen is one wrong password; a server refuses after 5 it has counted itself, so n servers allow up to 5 × n in total. Replacing server 1 erases its memory and disk. With one server, the screen during the replacement is an error page for the whole site. With more, the others answer.
   - **Readouts:** screens that came out wrong, of 12 (for the limit, guesses accepted after the fifth); extra database reads per request (login row 1, signed token 0, object storage 0, limit row 1 per attempt); for the limit, total guesses allowed (5, 10 ... 30).
   - *Illustrative; computed from these rules.* **Notice:** the flicker follows the server and has nothing to do with load. With one server and a replacement, the login is lost as well, so the fault was there from the start. Moving the state steadies the strip, and any server can then be replaced unseen.

2. **Six clocks strike nine.** *Form: stepped sequence with the actual table row.* Use the site's `Stepper`. Steps: all six wake; all check "sent today?" and find nothing; six batches go out. Switch to "claim a row": six inserts, one accepted, five conflicts. Final optional step: the winner crashes after 400 of 1,000 emails. *Illustrative.* *Notice:* the last step leaves a row that says claimed and 600 people without an email.

3. **The same 96 cores, cut into pieces.** *Form: aligned bars, one row for each way of cutting.* Rows: 1 × 96, 2 × 48, 3 × 32, 6 × 16, 12 × 8. Each bar is divided into its servers, with one line across all rows at the 57.5 cores needed. *Reader changes:* servers stopped, 0 / 1 / 2 (start: 1). Stopped servers are drawn as outlines and the rest close up, so each bar ends at the capacity left. Labels: with one stopped 0, 48, 64 (90% busy), 80 (72%), 88 (65%); with two stopped 0, 0, 32, 64 (90%), 80 (72%). Below the line, "too few". *Computed.* *Notice:* total capacity is equal in every row. What differs is how much one failure or one update takes away.

4. **Connections run out while the database is idle.** *Form: unit chart.* 100 slots (the default limit). Colour: open and idle, in use, refused. *Reader changes:* servers 1 to 12, connections kept per server 5 to 50, shared pool on / off (25). Start: 6 servers × 20 = 120, pool off, 20 refused. *Computed;* the 10 ms holding time is illustrative, the limit of 100 is sourced. *Notice:* about 12 are in use however many are open.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `scale-up` | Scaling up | Moving to a bigger machine. |
| `scale-out` | Scaling out | Adding more machines that share the work. |
| `stateless` | Stateless server | A server that keeps nothing a later request needs, so any copy can answer any request. The state lives in a shared store. |
| `session` | Session | What the system remembers about a logged-in visitor between requests. |
| `sticky-sessions` | Sticky sessions | Sending each visitor back to the same server every time. |
| `signed-token` | Signed token | Data given to the browser with a signature that lets any server verify it was not altered. |
| `object-storage` | Object storage | A separate store for whole files, each saved and fetched by name. |
| `connection-pool` | Connection pool | A set of open database connections that are lent out for a short time and returned. |
| `serverless` | Code run per request (serverless) | Code that a platform starts when a request arrives and charges for by use. |

## Terms and ideas assumed
Server process, memory versus storage (`request-path`); requests in progress = rate × time (`latency-throughput`); uniqueness deciding a race (`concurrency`); long transactions hold resources (`transactions`); headroom, utilization, one shared queue (`queueing`). `transactions` is not in the curriculum's dependency list for this lesson; it is only recalled in a clause.

## Misconceptions
- "Stateless means the application has no state." It means the state has another home, which now carries the load.
- "You need many servers for capacity." At this size the first reasons are failure and updates.
- "Adding servers relieves the database." It adds connections to it.

## Check prompts
1. *Six copies run, each locking an account after 5 wrong passwords, counted in memory. How many guesses can an attacker make?* Up to 30, because no copy sees the others' counts.
2. *Six servers hold 20 connections each. Is the database busy?* That cannot be told from the number. About 12 may be in use, but a limit of 100 is already exceeded.

## Self-test questions
1. A single large machine has enough capacity. Give two reasons to run a second one. *It can fail, and it must be restarted for updates. Either stops everything.*
2. Why do users lose their login on some clicks after a second server is added? *The session is in the memory of the server that handled the login. Requests reaching the other find nothing.*
3. What does storing sessions in the database cost? *A read for each request, all going to the same database.*
4. Why does inserting a unique row work when checking "has it been sent?" does not? *All copies can pass the check before any records the result. The database accepts only one insert.*
5. What can still go wrong after one server has claimed a job? *It may crash partway. The claim shows who started, not that the work finished.*
6. Why can a connection limit be reached while the database does little work? *Each server holds connections open whether or not it uses them. The count grows with servers.*
7. When does running code per request suit a job, and when does it not? *It suits rare or spiky work, since nothing is paid while idle. Steady load usually costs more that way, and many instances at once can exhaust the database's connections.*

## Contested or unknown
- Twelve-factor says sticky sessions "should never be used". Many systems use them for a time, and open connections (`design-chat`) bring them back.
- Cold-start figures are the provider's own, from 2021. How often they occur depends on how uneven traffic is.

## Optional depth
1. **Pool modes.** Lending per transaction reuses connections best, and breaks features that rely on staying on one connection.

## Hand-off
Balcony now has six identical 16-core servers, enough for the peak with headroom and for updating one at a time. Who picks one for each request? Next: `load-balancing`.

## Sources
- The Twelve-Factor App, VI. Processes. Adam Wiggins. https://12factor.net/processes. Share-nothing processes, sticky sessions, local state lost on restart. (Author and year not shown on the page opened.)
- On Designing and Deploying Internet-Scale Services. James Hamilton, LISA 2007. https://www.usenix.org/legacy/event/lisa07/tech/full_papers/hamilton/hamilton_html/. Stateless, no affinity, any server can be taken down.
- Scaling PostgreSQL to power 800 million ChatGPT users (title to confirm). OpenAI, January 2026. https://openai.com/index/scaling-postgresql/. Connection limit, pooling benchmark, connection storms.
- PostgreSQL documentation, connection settings and INSERT. https://www.postgresql.org/docs/current/runtime-config-connection.html ; https://www.postgresql.org/docs/current/sql-insert.html. Default of typically 100; ON CONFLICT DO NOTHING.
- Operating Lambda: Performance optimization, Part 1. James Beswick, AWS, 2021. https://aws.amazon.com/blogs/compute/operating-lambda-performance-optimization-part-1/. Cold starts.
- AWS Lambda pricing. https://aws.amazon.com/lambda/pricing/. Opened Dec 2026. The simplest form costs $0.0000166667 per GB-second and $0.20 per million requests; a newer form serves several requests per instance and is priced differently. The 40% was calculated for this outline from the simplest form, one virtual processor, 50 ms per request, against a rented server at about $0.045 per virtual processor per hour. Recheck when writing and keep it as a rough figure.
- AWS M8a instances. https://aws.amazon.com/ec2/instance-types/m8a/. 192 vCPUs, 768 GiB.
