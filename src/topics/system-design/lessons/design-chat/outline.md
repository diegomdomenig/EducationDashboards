# Outline: Chat (`design-chat`, 9.3)

**Central question:** How does a message reach every device, once and in order, when devices keep disappearing?

Hard ideas (two only): (1) live connections make servers stateful again, with the reconnection surge as the price; (2) a stored order per conversation, with each device's position in it, makes delivery repairable.

Show "Last checked: <date>" near the top.

## After this lesson the reader can explain
1. Why a message is stored before it is delivered, and what the pushed copy is then for.
2. Why one numbered order per conversation is enough, and an order across all conversations is neither needed nor affordable.
3. How a device that was offline for a second or a month catches up by the same rule, and how a connected device finds out that the very last message was lost.
4. Why servers that hold connections cannot be treated like the interchangeable servers of Section 3.
5. Why losing connection servers is mainly a problem of everyone returning, and what makes the return safe.

## Opening
Pick up 9.2: late, unordered and incomplete was fine there. Start on a transcript with one line missing. Two friends arrange to meet. Ana's phone shows "Not at the station" as delivered. Ben's phone was in a tunnel and never showed it. He goes to the station. Both phones believe they are up to date, and neither has any way of finding out that they differ. That last point is the problem to solve: losing a push is ordinary, and *not being able to notice* is the fault.

## The running case (all illustrative; use unchanged)
- 20 million people a day, 5 million connected at the busiest moment. One server can hold 160,000 open connections and is kept at 100,000, so 50 servers for that peak. The gap is what makes losing some of them survivable.
- 40 messages a person a day: 800 million a day, about 9,300/s on average, 46,000/s at a fivefold peak.
- Each message goes to about 10 other devices: 93,000 pushes/s on average.
- 300 bytes a message: 240 GB a day, about 88 TB a year.
- Conversation 88 contains Ana (phone, laptop) and Ben (phone). Its latest message is number 41. This is not Balcony; the two names are reused.

## Sequence

### 1. "What a tick on the screen promises"
- **Point:** the invariants decide the design. (a) A message shown to its sender as sent is never lost. (b) All devices show a conversation in the same order, with no message twice. (c) A connected device learns within 30 seconds that it is missing something, and a returning device learns it at once.
- **May be late or wrong:** delivery to a device without a network, "online" dots, "typing", "seen". **Non-goals:** calls, search, order between different conversations.
- **Estimate:** 88 TB a year passes the splitting test of `sharding`; the key is the conversation, with a time period so that no partition grows without end. Discord does this (channel plus time window), and its message ids sort by time. https://discord.com/blog/how-discord-stores-trillions-of-messages . The unusual number is the 5 million open connections.
- **The draft from an agent (constructed, labelled):** 1) every device keeps a connection open; 2) the server receiving a message pushes it at once to the recipients' connections and shows the sender a tick, "for the lowest delay"; 3) it then stores the message through a queue; 4) a global ordering service gives every message in the system one number; 5) "online" status is stored in the main database; 6) while the leader of a shard is being replaced, its conversations refuse new messages. Two sentences on why the draft is attractive. Say that one of the lines that looks worst is right, and leave the reader to judge.

### 2. "A server that remembers who is connected"
- **Point:** the server must be able to speak first, so a connection stays open, and that server now holds state that no other has.
- **Steps:** in every earlier lesson the browser asked. One paragraph on ways to push: ask again every few seconds (simple, wasteful, late); one request held open until there is news; a one-way stream; a two-way connection (WebSocket). For chat take the last; for a page that updates once a minute the first is fine. Consequences: the request is over but the connection remains, so `stateless-servers`' interchangeable machine is gone; the balancer decides once per connection and not per message, so new servers stay empty; stopping a server cuts 100,000 people off.
- **Keep the state small and rebuildable:** which devices are here and which conversations they follow. Nothing on this server may be the only copy of a message.
- **Finding the device:** (i) a registry from person to server; or (ii) a server per conversation to which connection servers subscribe. Slack uses the second: channel servers chosen by consistent hashing, and gateway servers that hold connections near the user and subscribe. It reports delivery across the world in 500 ms, up to about 16 million channels on one host at peak, and a replacement channel server in under 20 s. https://slack.engineering/real-time-messaging/ . Either answer can be stale, since a phone may have moved a second ago. So design for pushes that go nowhere, which is section 3.
- **Figure 1** here.

### 3. "Store first, then deliver"
- **Point:** the message becomes true when stored; the push is a hint that may be lost. This repairs the draft's flaw.
- **Steps:** in the draft a crash between push and store leaves a message that Ben has read and that no longer exists: a device that was offline never sees it, and Ben's phone holds something the service denies. If messages carry numbers (next section), the restarted service gives the same number to the next one, so two different messages are called 42. Reverse the order. Store, then tick, then push. A crash after storing loses only the tick and the push. (Same shape as bytes and names in 9.1: the lasting record before anything that refers to it.)
- **Cost:** one durable write before the tick, some milliseconds. People do not notice. For "typing…" they would not care if it were lost, so it is never stored. Slack: such transient events "are not persisted in the database" and take a different path.
- **Sending twice:** Ana's phone gets no tick and sends again. The phone chose an id when she pressed send, and the store refuses a second message with that id in that conversation (`idempotency`, unchanged). So sending is at least once, with one effect.
- **The draft's sixth line is right.** For some seconds after a shard loses its leader, nobody may decide which message comes next. Accepting messages anyway means either a tick for something not stored, which breaks (a), or two leaders ordering messages at once (`failover`). So the service refuses, the phone keeps the message marked "not sent yet" and repeats it with the same id.
- **Check prompt 1** at the start of this section.

### 4. "A number for each message, a position for each device"
- **Point:** consecutive numbers inside a conversation give order, make gaps visible and make catching up one question. The last message needs one thing more.
- **Steps:** arrival order differs between devices; phone clocks disagree (`failover`). So one place decides: the leader of the shard holding conversation 88 gives the next number in the same transaction that stores the message. 41, 42, 43. Each device keeps the last number it has without gaps. It shows 43 after 41? It knows 42 is missing and asks for "everything after 41". A repeat of 42? Already have it, drop it. It is a reader's position in a log (term `log-position`, `replication`), with the devices as readers.
- **The lost last message.** A gap shows only when something later arrives. In the opening, "Not at the station" was the last message and Ben's connection stayed up, so numbers alone tell him nothing. The connection already needs a small regular exchange, a heartbeat, because silence does not say whether the other side is there. Let it carry the check: every 30 seconds the device learns the latest number of each of its conversations that changed since the last beat, and compares. With 5 million devices that is 167,000 small questions a second, answered from memory. The comparison is made against the stored conversations, at the two ends, so it also catches a push lost between two servers.
- **A month away.** The phone has hundreds of conversations. The server keeps for each person the list of their conversations and can give the latest number of each. The device compares that list first, marks what is unread, and fetches the messages of a conversation when it is opened.
- **A detail that matters:** ids that merely sort by time give order and do not reveal a gap. You need consecutive numbers, or a "previous message" reference.
- **Remove the global ordering service.** Nobody can observe the order between two conversations that share no reader's attention, so nothing depends on it. It would put 46,000 messages/s through one agreed counter and make every conversation fail together. Order costs coordination; buy it only where it is seen (`sharding`: order only within a partition).
- **What remains imperfect:** two people writing at the same moment get the order of arrival at the store, which may differ from what either saw as they typed. Accepted.
- **Evidence:** Discord's public connection protocol numbers events *per session*; a client that reconnects sends its last number, and missed events are replayed in order, unless too much time has passed, when it must start afresh. https://docs.discord.com/developers/events/gateway . A second level: a cheap replay for short breaks, the stored conversation for long ones.
- **Figure 2 (message stepper)** and **Figure 3** here. **Check prompt 2.**

### 5. "Everyone comes back at once"
- **Point:** when connection servers disappear, the messages are safe and the returning crowd is the danger.
- **Steps:** one server restarts: 100,000 devices reconnect within a second. Accepting one is far more expensive than keeping it (log in, look up conversations, catch up). Say the fleet can accept 5,000 a second. The last waits 20 s. If devices give up after 10 s and start again, half the accepted work is for devices that have left: the loop of `retry-storms`. Random waits over 30 s give 3,300 a second and no queue. Lose a third of all servers and it is 1.67 million devices, which need at least 333 s however they are ordered. A fixed 30 s wait fails here. They must also fit: the surviving servers go from 100,000 to 150,000 connections each, just under their ceiling of 160,000. So: waits that grow and are random, a limit on admissions at the door (`overload`), room kept free on every server, and old messages on the screen meanwhile, with a line saying "reconnecting".
- **Stop servers gently:** move connections off a few at a time before stopping (draining, `load-balancing`).
- **Real case, home of this incident (tell it here once, in five or six sentences):** Discord, 25 March 2026. A routine change made session servers fewer and larger. In the first of three zones, half were stopped, and the time allowed for shutting down ran out before the handover of sessions began. About 17% of all sessions ended at once. A limit on starting sessions had not been adjusted, more were let through, and connection servers in one zone ran out of memory and restarted. The reconnections then set off a flood of new outgoing connections in the voice system, which could not catch up; recovery took repeated restarts, admission limits and doubled capacity. Discord gives the degradation as lasting from 12:13 to 15:30, over three hours in all. It now blocks shrinking such a group until its members have handed over. https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage
- **Figure 4 (signature)** here.

### 6. "Presence: cheap data that may be wrong"
- **Point:** the "online" dot can cost more than the messages, and is worth much less. Treat it accordingly.
- **Steps:** a dot means "we heard from this device in the last minute", since silence is ambiguous (`failover`). Suppose each person changes state 20 times a day and 100 contacts are told: 20 million × 20 × 100 = 40 billion notices a day, about 463,000/s, five times the 93,000 message pushes. Tell only people who have that contact on the screen, say 10: 46,000/s, with no loss that anyone sees. Slack does this: a client receives presence notices only for the users visible on its screen, from separate servers that keep presence in memory. https://slack.engineering/real-time-messaging/ . Keep it out of the main database (repairing the draft's fifth line). It is the first thing to drop under load. No figure; the two sums carry it.

### 7. "The stored conversation decides, and connections only make it quick"
- **Rejected:** push before store; global order; presence in the database; one stored queue per device (a second copy of every message, 40 million queues to manage, where a position does the job).
- **Still fails:** a conversation refuses messages for the seconds in which its shard has no leader, by choice. A person's phone is off and only a system notification can reach it, through a company you do not control.
- **What would change the answer:** a group of 200,000 readers is a feed (`design-feed`): fetch on open, push only to those looking. **End-to-end encryption, one paragraph:** if only the devices can read messages, the server can still store, number and deliver them, but cannot search them, scan for abuse by content, summarize them, or restore history to a new device unless the keys are moved somehow. It is a requirement to settle at the start, since adding it later changes what every feature may do. For a few thousand users: one server, one table, asking every few seconds.
- **Signal to watch:** time from stored to shown, and gaps found per thousand messages. Connection count alone stays flat while deliveries fail.
- **Five questions:** *Which copy is the truth?* the stored conversation. *What if it happens twice?* the sender's id and the message number. *What else goes down with it?* everyone on that server, and then everyone they collide with on return. *Where does the work wait?* at the door, after a loss.

## Figures
Forms: routing map, shared stepper, side-by-side transcript, particle simulation.

1. **Where is Ben's phone?** *Form: spatial routing map.* Four connection servers with small device dots, a store, and a registry table. Press "send", and the path lights: store, look-up, server, phone. Then "Ben changes network": his dot moves to another server while the registry still names the old one for 5 s; send now and the push arrives at a server without him. A switch replaces the registry by "conversation server with subscribers" (Slack's way) and shows the same gap during a resubscription. *Illustrative.* Notice: in both, a push can go nowhere and the store already has the message.

2. **Shared message stepper: conversation 88 on bad networks.** Specification:
   - **Actors (horizontal lanes, time running right):** Ana's phone (sender), the service (server and store drawn as two marks in one lane, so that "pushed" and "stored" are separate events), Ana's laptop, Ben's phone.
   - **Starting state:** message 41 is the latest on every device. All four improvements off. Order in the service: "deliver, then store" (the draft). Preset 1 loaded and paused at the start. Script: Ana sends "Not at the station" (will be 42) and "Come to the café" (43). In preset 6 she sends only the first.
   - **Reader's controls:** on any message in flight: drop, delay (arrives after the next one), duplicate. On the service lane: crash between its two steps, restart. On a device: go offline, come back. Step, play, reset. Order switch: *deliver then store* / *store then deliver*. Four toggles, meant to be added in this order: **A. numbers** (messages carry 42, 43); **B. sender's id** (the phone repeats until ticked, the store keeps one per id and answers a repeat with the tick); **C. position and catch-up** (a device asks for everything after its last number without gaps on noticing a gap or on reconnecting); **D. heartbeat** (every 30 s of scene time the device learns the conversation's latest stored number and, if it is behind, asks as in C). C needs A, and D needs C.
   - **The two steps of the service:** *deliver then store*: number the message in memory, push and tick; then store. *Store then deliver*: number and store in one step; then tick and push. After a restart the service continues from the last number in the store.
   - **Presets:** (1) push to Ben of 42 dropped, 43 follows; (2) tick to Ana lost, so she sends 42 again; (3) 43 overtakes 42; (4) service crashes between its two steps while handling 42, then restarts; (5) Ben offline for both, then returns; (6) push to Ben of 42 dropped, nothing follows, his connection stays up.
   - **Computed readouts:** transcript on each device as the reader would see it; under each: "missing", "twice", "out of order", and "does the device know?" yes/no; the stored conversation; a warning "two different messages numbered 42" when it applies.
   - **Expected results the implementation must reproduce:**
     - Preset 1 with nothing on: Ben lacks 42 and does not know. With A only: he knows at 43 but cannot repair. With A and C: repaired.
     - Preset 2 without B: the message is stored twice, under two numbers. With B: once.
     - Preset 3 with nothing on: out of order. With A: shown in order.
     - Preset 4 with *deliver then store*: Ben and Ana's laptop have "Not at the station" as 42, the store lacks it, and Ana has a tick. "Come to the café" is then stored as 42 too. With A on, Ben's phone takes it for a repeat and drops it, and catch-up reports that nothing is missing. No toggle repairs this. With *store then deliver*: 42 is stored, unticked and unpushed. Ana's phone sends again, so B is needed to keep it single; A and C bring it to Ben at 43.
     - Preset 5 needs A and C.
     - Preset 6 with A, B and C: Ben lacks 42 and does not know. With D: he learns it at the next beat and fetches it.
   - **What to notice:** each toggle cures one fault, only storing first cures the crash, and the lost last message, which opened the lesson, needs a check that does not wait for news.
   - *Illustrative; rules computed.*

3. **Three orders for the same five messages.** *Form: side-by-side transcripts.* A short exchange with a question and answers. Segmented control: order by arrival at each device / by each phone's clock (Ben's is 40 s slow) / by conversation number. Two phone-like columns of text; lines that differ are joined by connectors. *Illustrative; sorted live.* Notice: by clock, an answer appears above its question, on both phones alike. Agreement alone is not enough.

4. **SIGNATURE. Everyone comes back.** *Form: canvas simulation, one main control.*
   - **Scene:** a band of connection servers at the top, each a container filled with its connections as fine dots up to 100,000, with its ceiling of 160,000 drawn as a line above them. On "restart", the lost servers empty, their dots fall free, wait, and rise towards a narrow door labelled with its rate, then settle evenly on the servers that remain. Dots that gave up and queued again change to the "bad" colour with a legend.
   - **Main control:** random wait before reconnecting, 0 to 600 s (start 0). **Second control:** what was lost: one server (100,000 devices; one dot = 100, and only a few servers are drawn) / a third of the fleet (1.67 million; one dot = 1,000 devices, relabel, all 50 servers drawn). **Toggle:** admission limit at the door (refuse cheaply and tell the device when to return).
   - **Model:** devices reconnect uniformly at random over the chosen window (window 0 means within 1 s). The door completes 5,000 attempts a second, first come first served. A device leaves after 10 s without an answer and tries again after a fresh wait from the same window (minimum 1 s); the door still spends full effort on its abandoned attempt. With the limit on, attempts beyond 5 s of queue are refused at 2% of the cost and told a random time in the period needed to drain everyone. Seeded.
   - **Chart beneath, same time axis:** arrivals/s and useful completions/s against the 5,000 line. **Readouts:** time until 99% are back, share of door work wasted, connections per surviving server.
   - **Checks for the builder (arithmetic):** the least possible time is 20 s for one server and 333 s for a third of the fleet. A 30 s window gives 3,333/s for one server (no queue) and 55,600/s for a third (far above the door's rate). Survivors end at about 102,000 connections each after losing one server and 150,000 after losing a third.
   - **Notice:** the wait that solves the small loss fails for the large one, and everyone fits only because the servers were not kept full.
   - Starts paused with the one-server, no-wait run completed as a still at its worst moment. *Label:* "Simulated in your browser; capacities are illustrative".

## Terms introduced here
| key | term | definition |
|---|---|---|
| `persistent-connection` | Persistent connection | A connection kept open between a device and a server so that either side can send at any time. |
| `connection-server` | Connection server | A server whose job is to hold open connections and pass messages to the devices on them. |
| `conversation-number` | Conversation number | A consecutive number given to each message within one conversation, which fixes its order and makes gaps visible. |
| `catch-up` | Catch-up | Asking for everything after the last item received without a gap. |
| `heartbeat` | Heartbeat | A small message sent at regular intervals over an open connection to show that both ends are still there. |
| `presence` | Presence | An estimate of whether a person is online, based on when a device was last heard from. |
| `reconnection-surge` | Reconnection surge | The load created when many devices lose their connections together and all try to return. |
| `end-to-end-encryption` | End-to-end encryption | Encryption in which only the participants' devices, and not the service, can read the contents. |

## Terms and ideas assumed
State, interchangeable server (`stateless-servers`); draining (`load-balancing`); shard key, order within a partition (`sharding`, `hot-spots`, `event-logs`); consistent hashing (`hot-spots`); key chosen by the caller, at least once (`idempotency`, `queues`); position in a log (term `log-position`, `replication`); ambiguity of silence, clocks that disagree (`failover`); random growing waits, self-sustaining failure (`retry-storms`); admission limit (`overload`); zone (`redundancy`).

## Misconceptions
- "The push delivers the message." The stored conversation does. The push says when to look.
- "Timestamps give the order." Clocks disagree, and time alone cannot reveal a missing message.
- "Numbered messages reveal every loss." Only when a later one arrives. The last message needs a regular check.
- "A server restart is harmless if no data is lost." The return of its clients is a load of its own.

## Check prompts
1. *The server can push to Ben first and store second, saving a few milliseconds. What can go wrong?* It crashes in between. Ben has read a message that no device catching up later, not even Ben's next phone, will ever see.
2. *Ben's phone receives 41 and then 44. What should it do, and what should it show?* Keep 44 aside or mark a gap, and ask for everything after 41.

## Self-test questions
1. Why is a lost push harmless in the final design? *The message is stored and numbered. The device sees the gap at the next message or on reconnecting. If neither comes, the next heartbeat tells it that a later number exists.*
2. Why number messages per conversation and not across the service? *Order matters only where somebody can see it. A global number needs one agreed counter for every message and ties all conversations to it.*
3. Why are time-sorted ids not enough to notice a missing message? *They say which came first and not whether something lay in between. Consecutive numbers do.*
4. What makes a connection server harder to replace than an ordinary web server? *It holds live state. Stopping it cuts off its clients, who all return as new, more expensive work.*
5. Random waits of up to 30 s worked for one lost server. Why not for a third of them? *The arrivals per second still exceed what the door can accept. The wait has to grow with the size of the loss, or the door must hand out times.*
6. Why keep presence out of the main database? *It changes constantly, loses its value within a minute and may be wrong. It would add more load than the messages.*
7. What does end-to-end encryption leave the server able to do? *Store, order and deliver. It rules out whatever needs the text: search, filtering by content, summaries.*

## Contested or unknown
- Slack's post does not say whether an ordinary message is stored before it is broadcast. Do not claim that it is.
- Capacity per connection server varies enormously with what each connection does. 160,000 and 100,000 are assumptions.
- Discord's account is the company's own, and gives neither the exact time limit nor the session count.

## Optional depth
1. **Two levels of catching up.** A short buffer per connection for breaks of seconds, and the stored conversation for the rest, using Discord's published protocol: last number, resume, replay, or start afresh.

## Hand-off
Both ends here are quick and cheap, and a message costs next to nothing to carry. Replace Ben by a language model. It takes ten seconds or more to finish an answer, bills by the piece of text, says something different each time, and may be wrong while every connection is healthy. Next: `design-llm-assistant`.

## Sources
Verified on 2026-12-31 through a summarizing reader.
- Real-time Messaging. Sameera Thangudu, Slack, 2023. https://slack.engineering/real-time-messaging/ . Channel, gateway and presence servers; presence only for users on screen; 500 ms; replacement in under 20 s; transient events.
- You've Got (Too Much) Mail: Behind the Scenes of the 3/25/26 Voice Outage. Bo Ingram and Stephen Birarda, Discord, 2026. https://discord.com/blog/behind-the-scenes-of-the-3-25-26-voice-outage . The incident.
- How Discord Stores Trillions of Messages. Bo Ingram, 2023. https://discord.com/blog/how-discord-stores-trillions-of-messages . Partition by channel and time window; sortable ids.
- Gateway. Discord developer documentation. https://docs.discord.com/developers/events/gateway . Sequence numbers, resume, replay, random first heartbeat.
