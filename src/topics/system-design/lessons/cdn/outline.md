# Outline: Moving copies close to people (`cdn`, 3.5)

**Central question:** What can be served without reaching our servers at all?

Hard ideas (two only): (1) split a page by how fresh and how personal each part is, because that decides where it may be stored; (2) a shared copy must be stored under everything that changes the answer.

## After this lesson the reader can explain
1. Why distance sets a minimum delay that faster servers cannot reduce, and why a new connection pays it several times.
2. What a CDN stores, and what it saves in delay and in traffic.
3. How to assign each part of a page a place and an age, and why a changed file should get a new name.
4. How one visitor's page can be shown to another, and what prevents it.
5. What an edge cannot take over, and what you share with everyone else who uses it.

## Opening
A visitor in Sydney opens a Balcony event page. The servers are in London, 17,000 km away. The server answers in 50 ms, and the caches from the last lesson brought the database's part to nearly nothing. The visitor still waits more than half a second before the first byte, because light in glass fibre needs at least 170 ms for one round trip and a new connection needs three. No improvement to the servers will change that.

## Sequence

### 1. Distance is a floor
- **Point:** delay from distance cannot be bought away at the server.
- **Numbers:** light in fibre covers about 200,000 km per second, so a round trip costs at least 1 ms per 100 km. London to Sydney: 170 ms (16,994 km great circle, calculated). Real cables are longer, which is why `request-path` had a measured 261 ms for the same pair. A new secure connection needs a round trip to connect, one for encryption and one for the request (with current TLS; an older version adds another): at least 510 ms for Sydney, 8 ms for Leeds.
- The floor and the counting of round trips were taught in `request-path`; recall them in a clause and do not redraw its timeline.
- Two remedies follow: fewer round trips, or shorter ones.

### 2. Keep copies in many cities
- **Point:** a CDN is a cache run by a provider in many places near users.
- **Reasoning:** define CDN, edge location and origin. The visitor's request goes to a nearby edge. On a hit, it answers. On a miss, it asks the origin, stores the answer and passes it on. Everything from `caching` applies: hit rate, expiry, merging, eviction. New: each location fills its own copy, so an unpopular file may miss almost everywhere (some providers add a middle layer to reduce this; one clause).
- **It also saves traffic.** Balcony at stage B: 1 million visits a day with 2 MB of images each (illustrative) is 2 TB a day, about 185 Mbit/s on average and 930 Mbit/s at the fivefold peak. That would nearly fill a 1 Gbit/s connection to one place. With 95% of it answered at the edge, about 46 Mbit/s reaches the origin at peak.
- **Large files:** the origin for posters is object storage and not a Balcony server, so the six servers never handle image bytes.
- **Even a page that cannot be stored gains:** the visitor connects to the nearby edge, which keeps a connection open to London. The two setup trips become short and only the request crosses the world: about 200 ms instead of 510 (with 10 ms to the edge, assumed).
- **Figure 1 (signature).**

### 3. Split the page by how fresh each part must be
- **Point:** "can this page be cached?" is the wrong unit; ask it for each part.
- **Work through the event page:**

  | Part | Who sees it | How old may it be | Where |
  |---|---|---|---|
  | Poster | everyone | a year, under a new name when changed | edge and browser |
  | Description | everyone | minutes | edge |
  | Price shown | everyone | a minute; the charged price is read fresh | edge |
  | Seat map | everyone | 2 seconds | edge, briefly |
  | "Your tickets" | one person | always current | never in a shared cache |
  | Purchase | one person | exact | the database |

- **Why a poster can be a year old:** copies sit in hundreds of edge locations and in visitors' browsers. A provider can delete from its edges on request; nobody can delete from a browser. So put a fingerprint of the contents in the name (`poster-14-3f9a.jpg`). A new poster is a new name, and only the page that mentions the name must be fresh. web.dev recommends `max-age=31536000` for such addresses. The same habit keeps a release from pairing a fresh page with an old stored script, provided the old files stay available for a while (`safe-releases`). One paragraph.
- **Why the seat map can be 2 seconds old:** `caching` left it at 30 s to spare the database. At the edge, one popular seat map viewed 40 times a second becomes one request every 2 s per location, so refreshing often is cheap. Ages add up: an edge copy may be made from a copy in the shared cache. Balcony therefore sets both to 2 s, and a visitor sees a map at most about 4 s old.
- **Serve the old one while fetching the new:** with `max-age=1, stale-while-revalidate=59`, an answer up to 1 s old is used as it is, one between 1 and 60 s old is used at once while a new one is fetched, and after 60 s the visitor waits. (web.dev.) A related setting, `stale-if-error`, lets the edge keep serving old copies while the origin is failing (RFC 5861), so listings can outlast an outage of Balcony itself. Both are good for descriptions and wrong for anything on which a promise depends.
- The page arrives as a shared frame, and its personal parts are fetched separately. The next section shows why.
- **Figure 2.**

### 4. A shared copy of a personal page
- **Point:** a cache answers with whatever is stored under the key, so the key must contain everything that changes the answer, and little else.
- **Mechanism:** the cache key is at least the method and address. Suppose the event page is built whole, with "Your tickets" inside it. Ana opens `/events/7`; the address is the same for everybody; the edge stores the answer, and Ben gets a page with Ana's tickets. Neither server nor database did anything wrong, and no log at Balcony shows an error.
- **The other direction:** put more into the key and the leak stops, but copies stop being shared. With the visitor in the key each copy serves one person. With the city in the key, the same page is fetched once per city for no reason. Too small a key gives wrong answers; too large a key never hits.
- **The way out is the split of section 3.** The shared frame depends only on address and language. The personal part has its own request and is never stored in a shared cache.
- **Protection:** mark personal answers `private` (a shared cache must not store them) or `no-store` (nobody stores them); make "do not store" the default and list exceptions; let every address that is public contain nothing personal. The web's caching standard forbids shared caches to reuse answers to requests that carry an Authorization header unless explicitly allowed (RFC 9111, section 3.5). Logins kept in cookies do not get that protection: the same standard says that a response which sets a cookie can be, and often is, reused for later requests (section 7.3). Some providers default to safety: Cloudflare does not store HTML or JSON by default.
- **Real case:** Steam's store, 25 December 2015. During an attack a second caching configuration was deployed that stored pages of logged-in users. Between 11:50 and 13:20 Pacific time, pages requested by about 34,000 users may have been shown to others. Some contained a billing address, purchase history, an email address or the last two digits of a card number. A caching rule, not a break-in.
- The same fault in miniature: a page in German stored and shown to English readers, because language was not in the key.
- **Figure 3.** Check prompt 2 before it.

### 5. What the edge cannot do
- **Point:** it handles reads that may be shared and slightly old, and it is one more thing shared with others.
- **Shared failure:** on 8 June 2021 a customer's valid configuration change triggered a hidden fault at Fastly, and 85% of its network returned errors. 95% was normal again within 49 minutes. Sites with healthy servers were unreachable. Two providers, or a direct route to the origin, cost effort and must be able to carry the load: Balcony's direct route would need the 930 Mbit/s again. Many small sites reasonably accept the risk, and `stale-if-error` gives something back when the fault is their own.
- **When not to use one:** all users near the server, small files, mostly personal pages.
- **Signal:** hit rate at the edge and traffic reaching the origin.
- What remains: 20,000 orders a day, the seat check, logins.
- **Figure 4** and hand-off.

## Figures

1. **SIGNATURE: how far away is London?** *Form: spatial map, centred on the origin, that contracts.*
   - **Drawing:** seven cities around London, each on its true compass bearing. Distance from the centre is the minimum time to the first byte, with rings at 100, 200, 300, 400 and 500 ms. Each city has a faint dot at its time without an edge, which stays in place, and a solid dot at its time now, joined by a thin line. No coastline and no map data: position means bearing and time only, and a label says so.
   - **Motion:** when edges are switched on, the solid dots slide inward along their bearings. When the request changes, they move to their new times.
   - **Starting state:** poster, no edges, Sydney selected at 510 ms, solid dots on their faint ones.
   - **Controls:** edge locations (none / 3: New York, Mumbai, Sydney / one in every city); what is requested (poster, stored at the edge / seat map that must be fresh); select a city.
   - **Readouts:** for the chosen city, time to the first byte split into connection setup, travel and server work, and the edge used; average over the seven cities.
   - **Rules:** round trip = 1 ms per 100 km of great-circle distance; 10 ms to an edge in the same city (assumed). A new connection takes three round trips. A city uses its nearest edge by distance, or London directly if London is nearer (Leeds). Poster: no server work; at the edge it is a hit. Fresh seat map: 50 ms of server work, and through an edge one extra round trip from the edge to London on a connection already open.
   - **Distances to London, km:** Leeds 272, New York 5,585, Mumbai 7,192, Johannesburg 9,070, São Paulo 9,497, Tokyo 9,559, Sydney 16,994. To the nearest of the three edges: Johannesburg to Mumbai 6,983, São Paulo to New York 7,686, Tokyo to Mumbai 6,723.
   - **Check values, ms (minimum):**

     | City | Poster: none | 3 edges | every city | Fresh seat map: none | 3 edges | every city |
     |---|---|---|---|---|---|---|
     | Leeds | 8 | 8 | 8 | 58 | 58 | 58 |
     | New York | 168 | 30 | 30 | 218 | 136 | 136 |
     | Mumbai | 216 | 30 | 30 | 266 | 152 | 152 |
     | Johannesburg | 272 | 209 | 30 | 322 | 331 | 171 |
     | São Paulo | 285 | 231 | 30 | 335 | 336 | 175 |
     | Tokyo | 287 | 202 | 30 | 337 | 324 | 176 |
     | Sydney | 510 | 30 | 30 | 560 | 250 | 250 |

   - *Computed* minimum values; real routes are longer. Say so on the figure.
   - **Notice:** with an edge in every city the poster's world shrinks to a small ring. Switch to the fresh seat map and the dots move only part of the way back out, although nothing is stored: a nearby edge shortens the setup. An edge that is not near (Johannesburg with three) gains nothing for the fresh request.

2. **The event page, part by part.** *Form: annotated page mock-up.* A Balcony event page (poster, description, price, seat map, "your tickets"). For each part the reader sets an allowed age (never store, 2 s, 1 min, 5 min, 1 year). Readouts for a popular page at 40 views/s through one edge: requests per second reaching Balcony, and one sentence on the worst thing a visitor could see. Start: everything set to "never store", 200 requests/s (5 parts × 40). With the table's settings: 40/s for "your tickets" if everyone is logged in, 0.5/s for seats, near 0 for the rest. *Computed;* illustrative. *Notice:* almost all that remains is personal. "Your tickets" with any age other than "never store" raises a warning that leads to section 4.

3. **Build the cache key.** *Form: operable key with the edge's stored table filling beneath it.*
   - **Scene:** four visitors open `/events/7` in turn, twice each, eight requests in all: Ana (Leeds, English, logged in, has tickets), Ben (Leeds, English, logged in), a German reader (Berlin, logged out), an English reader (York, logged out). All pass through one edge, and copies do not expire during the figure.
   - **Controls:** four chips that go into the key: address (always in), language, login (which visitor, or none), city. A three-way choice for "Your tickets": inside the page / inside a page marked private / fetched separately and marked private. Buttons: next request, all eight, reset.
   - **View:** the table of stored copies (key, whose page it is), and the screen that the current visitor receives, with anything meant for somebody else marked.
   - **Outputs, two only:** wrong screens shown, and pages answered from the edge, both of 8.
   - **Check values.** Tickets inside the page: address only, 6 wrong, 7 from the edge; plus language, 4 wrong, 6 from the edge; plus login, 0 wrong, 4 from the edge. Page marked private: 0 wrong, 0 from the edge. Fetched separately: address only, 2 wrong (the German reader receives English), 7 from the edge; plus language, 0 wrong, 6 from the edge; plus city, 0 wrong, 5 from the edge. Requests for the separate personal part always reach Balcony and are listed beside the count.
   - **Starting state:** address only, tickets inside the page, after two requests: Ben's screen shows Ana's tickets.
   - *Illustrative, computed from the rules.* **Notice:** too small a key leaks and too large a key stores copies that nobody shares. Splitting the page is what allows a small key that is also correct.

4. **Balcony map recap for Section 3.** **Uses the shared Balcony map.** This recap's own view is how much traffic each link carries.
   - **Starting state:** the map as at the end of Section 3: browsers; CDN; load balancer; six 16-core servers; shared in-memory cache; object storage; one database with indexes and transactions; and, outside Balcony's boundary, the payment provider and the email sender. New parts of this section are marked as added. A control "before / after Section 3" shows one server and one database first.
   - **Link labels at peak, with line width following the amount:** images from the edge to browsers 930 Mbit/s; from object storage to the edge 46 Mbit/s; requests through the balancer up to 1,150/s; event lookups to the cache up to 1,150/s; event lookups to the database 12/s; orders to the database about 1.2/s. (Upper figures: they leave out what the edge now answers for pages.)
   - **For each part, on selection:** added because; new problem.

     | Part | Added because | New problem | "Break this" shows |
     |---|---|---|---|
     | Six servers | 58 busy cores at peak, and one machine cannot be updated without stopping the site | State had to move out; more connections to one database | One stopped: 5 left, 72% busy, nothing visible. Two: 90%. Three: below the 58 cores needed, queues grow without limit |
     | Load balancer | Someone must choose a server and skip sick ones | Its health checks can remove good servers; everything passes through it | All balancers lost: nothing reaches the six healthy servers. Posters and listings stored at the edge still show; no logins or purchases |
     | Cache | The same lookups reached the database 1,150 times a second | Answers can be old; the database comes to depend on it | Event lookups at the database go from 12/s to 1,150/s, with room left for 300/s (illustrative) |
     | Object storage | Uploads on one server's disk were missing on the others | A second store beside the database | New posters missing; those held at the edge still appear; buying continues |
     | CDN | Distance, and 930 Mbit/s of images at peak | Shared provider; a wrong key leaks pages | Pages unreachable, or slow if sent direct with the full traffic reaching the origin |
     | Database | (from Section 2) | Everything that must be fresh or written depends on it | No logins or purchases; stored listings and posters still show |

   - **Controls:** select a part; "break this"; number of servers stopped 1 to 3; restore. No simulation: each result is one of the stated outcomes with its number, shown on the buyer's page.
   - **Notice:** two parts hold originals: the database and object storage. Everything else can be rebuilt. (Keeping stored files safe is `design-file-storage`.)

## Terms introduced here
| key | term | definition |
|---|---|---|
| `cdn` | CDN (content delivery network) | A provider's network of caches in many places, which answer visitors from nearby. |
| `edge-location` | Edge location | One of the places where a CDN keeps copies, close to users. |
| `origin` | Origin | The system that holds the original and is asked when the edge has no usable copy. |
| `versioned-name` | Versioned file name | A name that contains a fingerprint of the contents, so changed contents always get a new name. |
| `stale-while-revalidate` | Serve old while refreshing | Answering at once with a slightly old copy while fetching a new one in the background. |
| `cache-key` | Cache key | What a cache uses to decide that two requests may share an answer: at least the method and address, plus anything else that changes the answer. |

`cache-key` is introduced here and not in `caching`, which says "stored by key" in plain words.

## Terms and ideas assumed
Round trip, connection (`request-path`); latency (`latency-throughput`); object storage, six servers, session (`stateless-servers`); hit rate, expiry, invalidation, request merging, choosing staleness by use (`caching`); load balancer (`load-balancing`).

## Misconceptions
- "A CDN is only for images." It also shortens connection setup, and can hold pages for a few seconds.
- "A faster server fixes a slow site." Not for distance.
- "A page is either cacheable or not."
- "Adding more to the cache key is always safer." It stops leaks and, taken too far, stops the cache from working.

## Check prompts
1. *The server's work drops from 50 ms to 5 ms. How much sooner does the first byte reach a new visitor in Sydney?* 45 ms sooner, out of at least 560.
2. *`/events/7` includes the visitor's own tickets, and the edge stores the page under its address for a minute. What does the second visitor see?* The first visitor's tickets.

## Self-test questions
1. Why can a server in London not answer a new visitor in Sydney in under half a second? *A round trip takes at least 170 ms, and a new secure connection needs three.*
2. How can an edge location speed up an answer it is not allowed to store? *The connection is set up with the nearby edge, and only the request itself makes the long trip.*
3. Why give a changed image a new name? *Old copies in browsers cannot be deleted. A new name can never match an old copy.*
4. Which parts of a ticket page can be shared, and which cannot? *Poster, description, price and, briefly, the seat map can. One person's tickets and the purchase cannot.*
5. How can a caching rule expose private data without a break-in? *A personal answer is stored under a key that others share, and is then returned to them.*
6. Is a seat map cached for 2 seconds worth it? *For a popular event, yes: forty requests a second become one every 2 seconds per location. The purchase still checks the database.*
7. What does a CDN not relieve? *Writes, personal data and reads that must be exact.*

## Contested or unknown
- Whether to prepare for a CDN outage at all is a cost question. A second provider must be kept working and tested.
- Running code at the edge moves more work close to users. The data it needs usually stays in one place, so the gain depends on the case.

## Optional depth
1. **Why real delays exceed the floor.** Cables do not follow great circles, and equipment adds time. One study reported median Internet delays about 3 times the light-speed bound. (Seen in a search summary only, https://arxiv.org/pdf/1811.10737; open before use, or omit.)

## Hand-off
Most reads now end at the edge or in the cache. Every write, and every read that must be fresh, still reaches one database, on one machine that can die. Next: `replication`.

## Sources
- High Performance Browser Networking. Ilya Grigorik, 2013. https://hpbn.co/primer-on-latency-and-bandwidth/ (New York distance, 200,000 km/s) ; https://hpbn.co/transport-layer-security-tls/ (handshake round trips, connecting to a nearby server). One round trip for encryption applies to the current TLS version; the book describes two for an older full handshake.
- Prevent unnecessary network requests with the HTTP Cache. Jeff Posnick and Ilya Grigorik. https://web.dev/articles/http-cache. Versioned addresses, `private`, `no-store`. (Title to confirm.)
- Keeping things fresh with stale-while-revalidate. Jeff Posnick. https://web.dev/articles/stale-while-revalidate. The 1 s / 59 s example. (Title to confirm.)
- RFC 9111, HTTP Caching. 2022. https://www.rfc-editor.org/rfc/rfc9111.html. Cache key (section 2), Authorization rule (3.5), `private`, Set-Cookie (7.3).
- RFC 5861, HTTP Cache-Control Extensions for Stale Content. 2010. https://www.rfc-editor.org/rfc/rfc5861.html. `stale-if-error`.
- Default cache behavior. Cloudflare documentation. https://developers.cloudflare.com/cache/concepts/default-cache-behavior/. HTML and JSON not stored by default.
- Update on Christmas Issues. Valve, 30 December 2015. https://store.steampowered.com/oldnews/19852. Times, 34,000 users, information exposed, cause.
- Summary of June 8 outage. Fastly, 2021. https://www.fastly.com/blog/summary-of-june-8-outage. 85%, 49 minutes, trigger.
- Distances and minimum times calculated for this outline.
