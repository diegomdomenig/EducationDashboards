# Outline: What happens between a click and a page (`request-path`, 1.1)

**Central question:** What does a system do to answer one request, and where can it go wrong?

**The argument in one line:** one click is a chain of messages between separate machines; each message costs a trip and can be lost, and when the lost one is the reply, the person asking cannot tell success from failure.

Hard ideas (two): (1) no reply is compatible with "it happened" and with "it did not"; (2) the number of round trips, multiplied by distance, often decides how long a page takes. The parts themselves are the easy half and are defined as they fail.

Last checked: 2026-12-31.

## After this lesson the reader can explain
1. What the browser, the server and the database each do for one purchase, and in what order.
2. Why a buyer who sees an error may still own the ticket, why silence alone cannot settle it, and why a better network would not settle it either.
3. Which facts survive a restart of the server, and why the design has to choose where each fact lives.
4. Why adding distance or database calls can slow a page more than a slow program does.

## Opening
First lesson, so nothing to pick up. Open on the event itself. A buyer presses "Buy" for seat 14C on Balcony, a small ticketing site. The page waits, then says the connection was lost. Do they have the ticket? The site sent no "yes" and no "no". To answer, follow the press of the button through every machine it touches.

Introduce Balcony in one sentence: an invented site that sells tickets for local venues, whose figures are illustrative throughout the course. Do not give its traffic numbers; `estimating-load` does.

## Sequence

### 1. One purchase is a chain of messages
- **Point:** a purchase is a conversation among three programs, and each one knows only what it has been told.
- **Reasoning:** the browser asks (client). Balcony's program answers (server). The server keeps no lasting record of its own, so it asks a third program, the database. Each arrow is a message across a network, and none of the three can look inside another. Walk the successful purchase once, naming each part when its message is sent. Before the purchase message, the browser needs the server's address (name lookup) and an open connection: one short paragraph each. Request and response get one paragraph, with the message shown as three lines of code in the prose: `POST /events/88/orders`, `Host: balcony.example`, `{"seat": "14C"}`. One clause each for *service* and *API*: a partner's program could send the same three lines, and the set of requests that Balcony accepts, with the answers it promises, is its API.
- **Example:** order 1001, seat 14C, one buyer. State the simplification: taking payment is left out and arrives later.
- **Source:** MDN's HTTP overview: the client always starts the exchange, and a connection must exist before a request can be sent.
- **Figure 1** (all links working) opens the section.

### 2. A missing reply does not say what happened
- **Point:** the same blank screen covers two opposite outcomes.
- **Reasoning, in this order:** (a) Cut the request on its way to the server: nothing was sold, and the buyer sees no reply. (b) Cut the reply on its way back: seat 14C is sold, and the buyer sees no reply. (c) The two screens are identical, so no cleverness in the browser can tell them apart from the silence alone. (d) The same gap exists one hop further in, between server and database. There the server is alive and does answer, with an error, and that error can be as uninformative as silence: the server does not know either. (e) A failed name lookup or connection is different: the purchase was never sent, so the buyer can be sure nothing happened.
- **Which endings settle it:** a reply settles the matter when it reports what the application did ("order 1001", "seat already taken"). "Something went wrong" reports only that the server has no answer. **Figure 2.**
- **Why the network cannot fix it:** a network can confirm that a message was delivered. The buyer needs to know that the purchase was made, and the target can fail between the two. Saltzer, Reed and Clark (1984) say the confirmation that matters can come only from the target application: "I did it", or "I didn't". https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf
- **The web's rules acknowledge this.** The HTTP standard says that a client should not repeat such a request by itself after a lost connection, unless it has some way to know that repeating is safe or that the first one was never applied. A purchase gives a browser no such way by default. RFC 9110, section 9.2.2. https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2 Do not use the word "idempotent"; `idempotency` owns it.
- **Why not reload and look?** The buyer can ask a second question that changes nothing: "show my orders". If the answer is "order 1001, seat 14C", the matter is settled. If the answer is "no orders", it is not, because the first request may still be on its way or in progress. Asking again helps in one direction only.
- Promise the rest of the answer: `idempotency` makes it safe to press the button again. For now the fact stands.
- **Check prompt 1** before the reader cuts the reply in **Figure 1**.

### 3. What each machine still knows afterwards
- **Point:** after a failure, the only facts left are those written to storage that lasts.
- **Reasoning:** section 2 ended with the database holding the sale while everyone else was unsure. That makes the database the place to look, provided it still has the record. Memory is fast and is cleared when a program stops; durable storage keeps its contents without power. The server handles a request by using processor time, memory and waiting; when it ends or crashes, that memory goes. So every fact needs a decision: where does it live, and what if that place is lost?
- **Example:** Balcony's first server keeps logins in its own memory and uploaded posters on its own disk. Restart it: the buyer is logged out, the poster is still there, order 1001 is safe in the database. This is deliberate groundwork for `stateless-servers`; do not discuss the cure.
- What makes the database's "saved" true is `storage-engines`; say so in one sentence.
- **Figure 3.**

### 4. Every message also takes time
- **Point:** even when nothing fails, a page needs several round trips, and each costs distance.
- **Reasoning:** a question and its answer cannot be faster than the signal's journey. In optical fibre light covers about 200,000 km per second, so New York to London and back (5,585 km each way) takes at least 56 ms. https://hpbn.co/primer-on-latency-and-bandwidth/ Measured medians between data centres are longer than this floor, because cables do not run straight and equipment on the way adds time: London to Virginia 78 ms, London to Sydney 261 ms (the floor for Sydney is about 170). https://learn.microsoft.com/en-us/azure/networking/azure-network-latency
- **Count the trips:** opening an ordinary connection takes one, agreeing on encryption takes one more with TLS 1.3 (two in version 1.2), and the request itself takes one. A first page from Virginia to London therefore spends 3 × 78 = 234 ms travelling before any work is counted. Reused connections skip the first two.
- **The same multiplication occurs behind the server.** Twenty database calls, one after another, are cheap when the database is in the same building (20 × 0.5 ms of travel) and ruinous when it is far away (20 × 78 ms = 1.56 s).
- **Where Balcony is:** its venues, buyers and machines are in London, and stay there for the course. The worked case is a supposition: a cheaper offer would put the machines in Virginia.
- **Worked totals (computed from the model under Figure 4):** user in London, server and database in Virginia, 1 call: 307 ms. With 20 calls: 354 ms. Move only the server to London and leave the database in Virginia: 171 ms with 1 call, 1,691 ms with 20. Moving the server closer made the page almost five times slower, because twenty trips were lengthened to shorten three.
- **Figure 4.** Check prompt 2 before it.

### 5. One person is served. How many can be?
Two or three sentences; see Hand-off.

## Figures

1. **SIGNATURE. One purchase, and what each side believes.** *Form: message sequence.* **Uses the shared message stepper.** Specification:
   - **Participants, one horizontal lane each, time running to the right.** From top to bottom: Browser, Balcony server, Database. A small fourth marker, "Name lookup", sits beside the browser lane and is used only in step 1. Same names, icons and colours as in the Balcony map.
   - **Seat strip:** one seat, 14C, drawn large beside the database, showing the stored truth: "free" or "sold, order 1001".
   - **Messages in order:** (1) "Where is balcony.example?" and its answer; (2) "Open a connection" and "ready"; (3) "Buy seat 14C" browser to server; (4) "Record order 1001, mark 14C sold" server to database; (5) database saves (an event on its own lane, not a message); (6) "Saved" database to server; (7) "Order 1001 confirmed" server to browser.
   - **Starting state:** the undisturbed run completed, all messages drawn, seat sold, three beliefs in agreement. The figure is informative before any input.
   - **Belief panel, one line per participant, always visible:** what it believes about seat 14C, one of "sold", "not sold", "does not know". Beside it, "What is true".
   - **Controls:** Play, Step, Reset. Click any of messages 1, 2, 3, 4, 6, 7 to cut it (drop). One extra control: "Server crashes after the database saved", placed between 5 and 6. One fault at a time. Delay and duplicate controls of the shared component are **hidden** here.
   - **How message 7 changes:** with 4 or 6 cut, the server waits, gives up and sends "500, something went wrong" in its place. With 3 or 7 cut, or after the crash, nothing arrives.
   - **Outcomes to encode:**

   | Fault | Truth | Browser | Server | Database |
   |---|---|---|---|---|
   | none | sold | sold | sold | sold |
   | 1 or 2 cut | not sold | not sold (the purchase was never sent) | has heard nothing | not sold |
   | 3 cut | not sold | does not know | has heard nothing | not sold |
   | 4 cut | not sold | does not know | does not know | not sold |
   | 6 cut | sold | does not know | does not know | sold |
   | crash after 5 | sold | does not know | gone, remembers nothing | sold |
   | 7 cut | sold | does not know | sold | sold |

   - **Readout:** the buyer's screen, drawn as a small page. For faults 3, 4, 6, 7 and the crash it shows the same words: "Something went wrong. We could not confirm your order." Label on the figure: "Balcony's page shows this whenever it gets no confirmation, whether through silence or a server error."
   - **Tray of screens:** each fault tried leaves its screen in a row under the lanes, so the five identical screens can stand side by side. The truth is written behind each one ("sold" or "not sold") and shown when the reader turns it over; "Show all five" fills the row and turns them. Two are not sold and three are sold. This row is the image to remember.
   - **Simplification to label:** the server passes on no detail after a failed database call, and nobody tries again.
   - **Notice:** compare cutting message 3 with cutting message 7. The screen is the same and the seat is not.
   - *Status:* illustrative; behaviour follows the table.
2. **Four endings to one request.** *Form: annotated real-format text.* The purchase request stands at the top. Below it are the four things that may come back: `201 Created {"order": 1001}`; `409 Conflict {"error": "seat already taken"}`; `500 Internal Server Error {"error": "something went wrong"}`; and an empty box, "nothing arrives". On the right, two possible truths, drawn as seat strips: "this request bought 14C" and "it did not". Each ending is joined by lines to every truth it allows: 201 to the first, 409 to the second, 500 and silence to both. **Control:** select an ending to isolate its lines and read one sentence on why. **Starting state:** all lines drawn, silence selected. *Illustrative content, real format.* Label: one request, sent once. **Notice:** the endings divide by whether they report what the application did, and an error reply can fall on the same side as silence.
3. **Restart each part of the first Balcony map.** *Form: spatial map.* **Uses the shared Balcony map, stage 1.** Specification:
   - **Parts:** Browsers (outside Balcony's boundary), Balcony server, Database. Two links: browsers to server, server to database. Nothing greyed out or hinted for later sections.
   - **Contents drawn inside the parts:** server memory: "logged-in sessions", "requests in progress"; server disk: "uploaded posters"; database disk: "events, seats, orders, accounts". Memory and disk must look different, with a legend.
   - **Starting state:** everything running, server selected, its contents visible.
   - **Controls ("break this" on each part):** for the server and the database, "restart" and "lose the machine and its disk"; for the link between them, "cut".
   - **Readout:** the buyer's page, drawn small and always in the same place, as it looks after the fault; and two short lists, "Gone" and "Still there". Server restart: sessions and requests in progress gone; posters and orders remain. Server lost: posters gone too; orders remain. Database restart: pages that need data fail until it is back; its stored data remains. Database lost: events, seats, orders, accounts gone; this section has no protection against it. Link cut: both hold what they held; no page needing data works.
   - **Positions:** the three parts keep these places in every later map; later stages pull the view back to make room.
   - **Notice:** a restart separates memory from storage, and losing one machine separates the data from the program.
   - *Status:* illustrative.
4. **Where a page load spends its time.** *Form: timeline (horizontal, one track, milliseconds).* Segments: name lookup, connection, encryption, request and reply travel, server work, database travel, database work. Travel in saturated colour, work in grey. **Controls:** (a) where the machines are, for a user in London: London 7 ms, Frankfurt 17, Virginia 78, Sydney 261; (b) database calls one after another, 1 to 20; (c) toggle "database stays in Virginia" when the server is in London. For (c), use 78 ms per call. **Model, computed:** total = 20 (lookup) + 3 × user trip + 50 (server work) + calls × (database trip + 2). Database trip in the same building: 0.5 ms. **Expected values:** London 94 / 141 ms (1 / 20 calls); Frankfurt 124 / 171; Virginia 307 / 354; Sydney 856 / 903; server in London with database in Virginia 171 / 1,691. **Starting state:** Virginia, 1 call, marked "suppose". *Sourced:* the trip times (medians between data centres; the London value is London to Cardiff, standing in for "nearby"). *Illustrative:* 20 ms lookup, 2 ms per database call. The 50 ms is Balcony's fixed processor time. Omitted, and labelled: images and scripts, the user's own access network, connections already open. **Notice:** with 20 calls, compare moving both parts with moving only the server.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `client` | Client | The program that starts an exchange by asking, such as a browser or an app. |
| `server` | Server | A program that waits for requests and answers them; also the machine it runs on. |
| `database` | Database | A program that stores data durably and answers questions about it for other programs. |
| `service` | Service | A program, or group of them, that others use over a network for one job. |
| `api` | API | The set of requests a program accepts from other programs, and the answers it promises. |
| `request` | Request and response | A message asking a server to do something, and the message sent back. |
| `name-lookup` | Name lookup (DNS) | Turning a site's name into the network address of a machine. |
| `connection` | Connection | A two-way channel that two programs set up before exchanging requests. |
| `round-trip` | Round trip | The time for a message to reach another machine and for an answer to come back, without the work done there. |
| `durable-storage` | Durable storage | Storage that keeps its contents when the program stops or the power fails, unlike memory. |

## Terms and ideas assumed
None. First lesson. Processor, memory, disk and program are taken as known words.

## Misconceptions
- "An error message means it did not happen." It means the asker received no confirmation.
- "If the network were reliable, this would go away." The server can crash after the sale is stored and before it replies. A perfect network does not help.
- "Put the server near the user and the page gets faster." Only if the trips it lengthens are fewer than those it shortens.

## Check prompts
1. *The reply is lost on its way back to the browser. What does the buyer see, and who owns seat 14C?* The same error as if the purchase had never arrived. The buyer owns the seat, and only Balcony's side knows.
2. *A page makes 20 database calls. You move the server next to the user and leave the database across the ocean. Faster or slower?* Slower: three trips get shorter and twenty get longer.

## Self-test questions
1. A buyer sees "connection lost" after pressing Buy. Name two different points of failure that give this screen, one with the seat sold and one without. *The request lost on the way in (not sold); the reply lost on the way out (sold).*
2. Why is a failure while opening the connection easier to handle than a failure while waiting for the reply? *The purchase had not been sent, so it cannot have happened and is safe to try again.*
3. After an error, a buyer opens "My orders" and sees nothing. May they conclude that the purchase failed? *Not yet. The first request may still be travelling or in progress. Seeing the order would have settled it; not seeing it does not.*
4. The network confirms that the purchase message was delivered. Why is that not enough? *Delivery is not completion. The server can fail after receiving it. Only the application can say that it did the work.*
5. A server restarts and everyone is logged out, yet no orders are missing. What does this say about where each was kept? *Logins were in the server's memory, orders in durable storage in the database.*
6. A first visit needs three round trips before the page arrives. Why does a second click often feel faster? *The connection is open and the encryption agreed, so only the request's own trip remains.*
7. When do twenty database calls per page matter little, and when do they ruin it? *Little when each trip is a fraction of a millisecond inside one building; badly when each crosses an ocean, since they add up one after another.*

## Contested or unknown
- Nothing here is contested. State two limits of the figures: the round-trip times are medians between data centres of one provider, and a home or mobile connection adds its own delay, which varies widely.

## Optional depth
1. **Why the setup takes the trips it does.** TCP one, TLS 1.3 one, TLS 1.2 two; a resumed TLS 1.3 session can send data at once, with weaker protection against replayed messages, which is why it should not carry a purchase.

## Hand-off
The path works for one person, and its time can be counted trip by trip. Real visitors come many at a time, and the same request does not always take the same time. How fast is Balcony, and for how many at once? Next: `latency-throughput`.

## Sources
- An overview of HTTP. MDN. https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview. Client, server, request, response, connection. Opened.
- End-to-End Arguments in System Design. Saltzer, Reed and Clark, 1984. https://web.mit.edu/Saltzer/www/publications/endtoend/endtoend.pdf. Delivery is not completion ("I did it", or "I didn't"). Opened, wording checked in the section on delivery guarantees.
- RFC 9110, HTTP Semantics, section 9.2.2. IETF, 2022. https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2. When a client may repeat a request by itself. Opened, text read.
- High Performance Browser Networking: latency primer, and TLS chapter. Grigorik. https://hpbn.co/primer-on-latency-and-bandwidth/ and https://hpbn.co/transport-layer-security-tls/. Speed in fibre, New York to London 5,585 km and 56 ms, handshake trips. Opened.
- Introducing TLS 1.3. Cloudflare. https://blog.cloudflare.com/introducing-tls-1-3/. Two trips in 1.2, one in 1.3; caution about 0-RTT. Seen through search results only.
- Azure network round-trip latency statistics. Microsoft, page updated 2026-12-16; the data covers the 30 days ending 30 July 2026, and that period is the one to cite. https://learn.microsoft.com/en-us/azure/networking/azure-network-latency. From UK South: UK West 7, Germany West Central 17, East US 78, Australia East 261 ms (medians). Opened, table read. Check which places the regions are in before labelling them as cities.
- Same-building round trip of 0.5 ms: Interactive latencies. Scott. https://colin-scott.github.io/personal_website/research/interactive_latency.html. An assumed constant in its script.
