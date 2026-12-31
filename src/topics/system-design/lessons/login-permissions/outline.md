# Outline: Who is asking, and what may they do? (`login-permissions`, 7.4)

**Central question:** How does each part of a system know who is asking and what they may touch?

Hard ideas (two only): (1) permission belongs to a caller *and* a particular object; (2) a permission that has been handed out is a copy, and taking it back takes time.

Show "last checked: 2026-12-31" on the page. Sources opened that day unless marked. All Balcony material is illustrative.

## After this lesson the reader can explain
1. Why a valid login says nothing about whether a request should be allowed.
2. Why the check has to name the particular order, and why hard-to-guess ids do not replace it.
3. How roles, ownership and relationships answer "may X do this to Y?", and what each cannot express.
4. Why a permission carried in a signed token is hard to take back early, and what each remedy costs.
5. How the user's identity has to travel when one part of the system asks another.

## Opening
Pick up from `live-migration`: the public API has let in partners, staff and agents. In one second, three programs ask Balcony for order 1003: the website of Harbour Hall, a partner venue; the phone of Dev, who checks tickets at Harbour Hall's door; and an agent that handles refunds for the organizer Blue Door. All three have logged in properly. Order 1003 belongs to none of them. It is for another organizer's show, at Varley Hall. Balcony answers all three, with the buyer's name and email address.

No password was stolen and nothing was broken into. The program checked that each caller was somebody. It never asked whether this somebody may see this order.

## Sequence

### 1. Two questions that are easy to merge
- **Point:** *who is this?* and *may they do this?* have separate answers, separate owners and separate ways to fail.
- **Reasoning:** the first is settled once, at login. The second is asked on every request, because it depends on what is being asked for.
- **Login, one paragraph only:** a password is a secret that can be guessed, reused and typed into a false page. A passkey keeps a private key on the person's device and works only for the real site, so there is nothing useful to hand to a false one. https://fidoalliance.org/passkeys/ . Login through another provider lets a company that specializes in this do the proving. Recommendation: use an existing login provider. Few products become better by storing passwords themselves.
- One sentence of warning: permission to access something on a user's behalf is not proof that the user is present. The OAuth community's own page says that possession of an access token tells the client nothing by itself, so use the provider's sign-in feature and not a bare access token. https://oauth.net/articles/authentication/
- From here the lesson takes identity as given.

### 2. The check must name the object
- **Point:** permission is a question about three things: this caller, this action, this object.
- **Reasoning:** "logged in" passes order 1001 for its owner, and passes 1002 for the same person. Checking the type of action ("may view orders") has the same hole. The question is whether this person may view *this* order. The check belongs where the order is loaded, on every path that loads it: the page, the API, the export, the receipt email.
- **Evidence:** OWASP, a non-profit that publishes security guidance, puts this first in its 2023 list of API risks. One of its scenarios is a car maker's API that accepts a vehicle number and never checks that the vehicle belongs to the user, so that a stranger can unlock it. https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization . Broken access control is also first in OWASP's 2025 list for web applications. https://top10.owasp.org/2025
- **Two partial remedies:** random ids make guessing hard and are worth having, but an id travels in links, emails and logs, so knowing it must not count as permission. Hiding a button changes nothing for a program that sends the request directly.
- **What to answer:** for an order the caller may not see, reply as if it did not exist. Otherwise the error confirms that it does.
- **Figure:** 1.

### 3. Where the answer comes from
- **Point:** the rule should be derived from facts the system already keeps, such as who bought, who organizes and who works where.
- **Reasoning, each step added because the one before fails:**
  1. *Ownership.* Buyers see their own orders. It does not cover staff, who own nothing.
  2. *Roles.* "Box-office manager" may refund. A role alone says what kind of thing a person may do, and not where: a manager at Varley Hall could refund orders at Harbour Hall.
  3. *Relationships.* Mina is manager *of Varley Hall*. Order 1002 is *for* Sunday Folk, which takes place *at* Harbour Hall. The answer is a path through facts. No path, no access.
- **Evidence:** Google's Zanzibar (2019) stores permissions in this form, as statements like "members of this group are viewers of this document", for hundreds of services including Drive and YouTube. It held more than two trillion such statements and answered millions of checks a second, with a 95th percentile under 10 ms. https://www.usenix.org/system/files/atc19-pang.pdf
- Say at once that Balcony needs nothing of the kind. A function `may(caller, action, order)` that reads a few tables does the same job until many separate services need the same answers. OWASP advises preferring attributes and relationships over roles alone for application development, and denying by default. https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- **Agents and partner programs:** a partner's program identifies itself with a credential issued to that partner alone. An agent acts *for* someone, so it may do only what that person may do **and** what the person has granted it, whichever is less. Narrow identities for programs are the next lesson.
- **Figure:** 2 (signature).

### 4. Keeping customers apart when somebody forgets
- **Point:** the object check protects one request. A list or report needs the same protection, by a mechanism that does not rely on memory.
- **Reasoning:** Balcony's organizers are separate customers who share tables (define tenant). A report that omits "only this organizer" returns everyone's sales. No single object was requested, so no object check fired. Therefore put the organizer's id on every row and apply the filter in one place that all queries pass through. Many databases can enforce this themselves: the program states once per request which organizer it is acting for, and the database adds the filter to every query. A programmer who forgets the filter then does no harm, and a request for which no organizer was stated gets an empty result, not a complete one.
- **A step further:** separate databases per customer give a stronger wall and cost more to run and change. Suitable for a few large customers, rarely for thousands of small ones.
- Copies need it too. The cache key must include whose data it is (the leak shown in `cdn`), and so must the search index. This returns in `design-llm-assistant`.
- **Figure:** 3.

### 5. A token handed out is a copy of a decision
- **Point:** the faster a server can decide alone, the longer a withdrawn permission survives.
- **Reasoning:** recall the two designs from `stateless-servers`. With a session, each request looks up a record in a shared store. Delete the record, and the next request fails. With a signed token, the server checks the signature and asks nobody. Nothing can be deleted, because the token is in the caller's hands and stays valid until the time written in it.
- **The two things a token may carry.** Dev leaves at 18:00. If a token valid for 24 hours says "Dev, door staff at Harbour Hall", he may keep his access until 18:00 the next day. If it says only "this is Dev", and each request looks up what Dev may do, his access ends with the next request, although the token is still valid. So let *who you are* travel in the token, and look up *what you may do*, which changes more often and matters more.
- **What a long identity token still risks:** if somebody steals a current user's token, the lookup finds that user's permissions intact, and the thief acts as that user until the token expires. The remedies, with their costs: shorten the life to 15 minutes and renew it with a check each time; keep a list of refused tokens (every server must now consult shared state, the very thing tokens avoided); or return to sessions.
- **The arithmetic favours short lives:** 2,000 staff working at the same time, each renewing every 15 minutes, make 2.2 requests a second.
- **Recommendation:** OWASP's guidance prefers server-side sessions with random identifiers for typical web applications, unless something in the architecture really needs signed tokens. https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html
- **When one part asks another.** The main program asks the activity service for the demand chart of a show. If it asks as itself, the service sees a caller that may read every organizer's data, and the question "may this user?" has been lost on the way. So the request carries two identities: the program that is calling, and the user it is calling for. The service then checks the permission itself, or relies on a check that the main program is documented to have made. A short-lived signed token suits this, because separate services cannot easily share a session store.
- **Figure:** 4.

### 6. When an old permission meets new content
- **Point:** permission data goes stale like any other copy, so decide for each action how old it may be.
- **Reasoning:** Balcony caches permissions for a minute or reads them from a follower. For old content a short delay is often acceptable. It is not when something new has been added since: an organizer takes Tess off the Blue Door team, then uploads the headliner nobody may know about yet, and a permission copied a minute ago shows it to her. (One sentence; the general remedy is in the optional depth.)

| Action | Permission may be | Why |
|---|---|---|
| Show a public event page | not needed | Public |
| Scan tickets at the door | minutes old | Must work with a bad signal; little harm |
| View a buyer's details or an unannounced show | seconds old | Personal or confidential |
| Refund, change payout account, delete | read fresh from the main database | Money, or cannot be undone |

- **Failure:** when the permission store cannot be reached, refuse sensitive actions. Deny by default makes this the natural outcome; its cost is that the permission store's availability now caps the system's (`reliability-targets`). Record who was allowed to do what; the next lesson uses it.

## Figures

Shared components: none in this lesson.

1. **Order 1002, asked for by the owner of 1001.** *Form: annotated request and reply, side by side.* Ana is logged in and owns 1001.
   - *Reader changes:* the order number (1001, 1002, 9999) and the check in force: login only; login and "may view orders"; login and *this* order.
   - *Shown:* the request, the check as a sentence with its answer ("Is somebody logged in? Yes."), and the reply. 1002 belongs to Ben Okafor and is returned in full under the first two checks, with his personal fields marked in `--bad`.
   - With the third check, 1002 and 9999 give the same "not found". Extra toggle: random ids. The id becomes `ord_7Kq2…`, and with the first two checks a link forwarded by Ben still opens the order.
   - *Rule-based, illustrative.* Notice: the first two checks answer truthfully, to the wrong question.

2. **Signature. Is there a path?** *Form: relationship graph with a lit path.* People and programs on the left, places and shows in the middle, orders on the right. Generous spacing, thin grey edges with short labels; only the path that grants access is coloured, and it is drawn step by step.
   - *Nodes:* Ana, Ben (buyers); Olu (administrator of the organizer Blue Door); Dev (door staff at Harbour Hall); Mina (box-office manager at Varley Hall); Refund agent (acts for Olu); Blue Door, Night Owl (organizers); Harbour Hall, Varley Hall; Sunday Folk (by Blue Door, at Harbour Hall), Friday at Varley Hall (by Night Owl, at Varley Hall); orders 1001 (Ana, seat 14C, Friday at Varley Hall), 1002 (Ben, Sunday Folk) and 1003 (Ben, Friday at Varley Hall).
   - *Rules, printed below the graph in words:* **view** an order: its buyer; administrator of the show's organizer; box-office manager of its hall. **Scan** a ticket: door staff or box-office manager of its hall. **Refund** an order: administrator of the show's organizer; box-office manager of its hall. A program that acts for a person: allowed only if that person is allowed *and* the grant covers the action and show. The agent's grant: refund, Sunday Folk.
   - *Reader changes:* who, action, order (three short selects). Second control: "remove a fact" by tapping an edge. Starting state: Mina, refund, 1002, answer no, with her path lit as far as Varley Hall and stopping there.
   - *Answers to compute, for testing:* Mina refund 1002 no; Mina refund 1003 yes; Olu refund 1002 yes; Olu refund 1003 no; agent refund 1002 yes, showing two paths that are both required; agent view 1002 no (Olu may, but the grant does not cover it); agent refund 1003 no; Dev scan 1002 yes; Dev view 1002 no; Dev view 1003 and scan 1003 no; Ben view 1002 yes; Ana view 1002 no. Removing "Olu administers Blue Door" makes the agent's refund fail as well.
   - Compare toggle, "roles only": ignores places and organizers, and Mina may then refund 1002.
   - *Computed* by path search over the stated facts; facts *illustrative*.
   - *Notice:* the answer is a path that can be shown to a person, and removing one fact closes everything that depended on it.

3. **The forgotten filter.** *Form: one sheet of six real rows, shown four times.* Olu of Blue Door asks for this month's sales. The rows: orders 1001, 1003 and 1005 (Night Owl, £60 each) and 1002, 1004 and 1006 (Blue Door, £35 each).
   - *Four panels, static, all visible:* filter written in the query (three rows, £105, right); filter forgotten (six rows, £285, another organizer's sales in `--bad`); filter forgotten, database enforces (three rows, £105, right); database enforces, but the program never said which organizer (no rows).
   - Above each panel stands the question as sent, in words, with the part added by the database in a second colour.
   - *Computed, illustrative.* Notice: the second panel raises no error and looks like a good month. The fourth is a visible fault that leaks nothing.

4. **How long a removed person stays in.** *Form: horizontal bars on a logarithmic time axis, from 1 second to 1 day.* Dev is removed at 18:00. Print the length at the end of each bar, since bar lengths on this axis cannot be compared by eye.
   - *Bars in two labelled groups.* **Token carries the permission:** one-day token (up to 24 h); token renewed with a check (up to its lifetime); the same plus a list of refused tokens, copied to servers every 5 s (up to 5 s, and every request reads the list). **Permission looked up:** session looked up on each request (next request); session cached on each server for 60 s (up to 60 s); one-day token that carries identity only (next request).
   - *Reader changes:* lifetime of the renewed token, 1 minute to 24 hours, starting at 24 hours. *Second state, a toggle:* "Dev was not removed, his token was stolen and nobody noticed". The identity-only token then goes to 24 h and the refused list gives no help, the renewed token stays usable for its lifetime if the thief cannot renew it, and a stolen session works until the session ends.
   - *Readouts:* longest leftover access; renewals per second for 2,000 people at once, 2,000 / lifetime (33 at 1 minute, 2.2 at 15 minutes, 0.02 at 24 hours).
   - *Computed; counts and cache times illustrative.* Notice: looking up the permission solves removal at any token life. Only a short life limits an unnoticed theft.

## Terms introduced here
| key | term | definition |
|---|---|---|
| `authentication` | Authentication | Establishing who is making a request. |
| `authorization` | Authorization | Deciding whether this caller may do this action to this object. |
| `passkey` | Passkey | A login credential kept on a person's device that works only with the real site, so it cannot be typed into a false one. |
| `identity-provider` | Login provider | A service that proves who a user is on behalf of other sites. |
| `object-permission` | Object-level permission | A check that names the particular thing requested, such as this order, and not only the kind of action. |
| `role` | Role | A named set of permitted actions given to people who do the same job. |
| `tenant` | Tenant | A customer whose data shares a system with other customers' data and must stay separate from it. |
| `revocation` | Revocation | Taking back access that has been granted, before it would have expired. |

## Terms and ideas assumed
Session, signed token (`stateless-servers`, first look there); shared in-memory store, expiry (`caching`); personal page cached as public (`cdn`); lag, cause before effect (`replication`, `consistency`); public API, errors (`api-design`); availability capped by dependencies (`reliability-targets`).

## Misconceptions
- "Users must log in, so the data is protected." Login identifies the person who is taking somebody else's order.
- "Our ids cannot be guessed, so we need no check." Ids are forwarded, logged and shared. Knowing one is not permission.
- "Logging someone out ends their access." With a signed token, access can continue until the token expires, unless something else is consulted.

## Check prompts
1. *(before Figure 1)* The API verifies that callers are logged in and that their account type may view orders. Ana asks for order 1002, which is Ben's. What happens? *She receives it. Both checks are true of Ana, and neither mentions the order.*
2. *(section 5)* A stolen signed token is valid for 24 hours, and the owner changes the password. Is the thief out? *No. The token still verifies until it expires, unless servers check a list or a session record.*

## Self-test questions
1. Why ask about permission on every request, and about identity only at login? *Identity stays the same through a visit. Permission depends on which object and action are requested, and may have changed.*
2. A box-office manager at Varley Hall can refund orders at Harbour Hall. What is missing from the rule? *The relationship to a place. The role says what she may do and not where.*
3. Why reply "not found" for an order that exists but is not yours? *A different reply would confirm that the order exists, which already reveals something.*
4. A server accepts a signed token that carries the user's role, without asking any shared store. What has been given up? *The ability to take access back at once. If the token carried only identity and the role were looked up, removal would work on the next request.*
5. A report shows all organizers' sales because one filter was forgotten. What design would have limited this? *A filter that the database or a shared layer adds to every query, and that returns nothing when no organizer has been set.*
6. Which permission decisions should never use a cached answer? *Those that move money or cannot be undone. A few milliseconds of delay cost less than one wrong payout.*
7. An agent acts for an administrator who may do everything. What should the agent be allowed to do? *What the administrator may do and has also granted it, for the shows and actions the task needs.*

## Contested or unknown
- Sessions or tokens is argued with more heat than evidence. The trade between immediate withdrawal and independence from a shared store is not disputed.
- How agents should prove on whose behalf they act is unsettled, with several proposals under way. None was reviewed for this outline.
- OWASP's ranking of risks combines data from contributing organizations with a survey. Its order is informed judgement, not a measured frequency.

## Optional depth
1. **How Zanzibar writes a permission:** `doc:readme#viewer@group:eng#member` reads "members of the group eng are viewers of the document readme". Because a group can stand where a person could, chains of any length can be expressed, and each check becomes a search for a path. This is Figure 2's graph in one line per edge.
2. **An old permission meeting new content.** Tess is removed at 12:00:00, the headliner is uploaded at 12:00:20, and she asks at 12:00:40. A permission copy more than 40 seconds old still lists her. Zanzibar's authors call this the "new enemy" problem. Their remedy is to store a time marker with each new version of the content and to judge access with permissions at least as recent as the marker, here 12:00:20. It is the "cause before effect" promise from `consistency`. Balcony gets the same safety by reading the permission fresh for unannounced shows.

## Hand-off
Every rule in this lesson assumes that callers arrive through the doors that were built for them, one request at a time, as themselves. Malicious software on an engineer's laptop, or inside a library Balcony uses, does not ask. What can it reach? Next: `security`.

## Sources
- API1:2023 Broken Object Level Authorization. OWASP, 2023. Link above (the owasp.org address redirects there). Definition, vehicle scenario, prevention.
- Authorization Cheat Sheet. OWASP. Link above. Deny by default; check every request; attributes and relationships over roles alone.
- JSON Web Token Cheat Sheet. OWASP. Link above. Sessions preferred; the difficulty of withdrawal; refused lists.
- OWASP Top 10:2025. https://top10.owasp.org/2025 . Broken Access Control first.
- Zanzibar: Google's Consistent, Global Authorization System. Pang et al., USENIX ATC 2019. Link above; sections 1 and 2 read in the PDF. Relationships, scale, the new enemy problem.
- User Authentication with OAuth 2.0. J. Richer and others. https://oauth.net/articles/authentication/ . Why an access token is no proof of login.
- Passkeys. FIDO Alliance. https://fidoalliance.org/passkeys/ . Definition and resistance to false pages. That the private key stays on the device or in the person's synced keychain is common knowledge about the standard; the page opened says "stored on a user's device or in a hardware security key". Check the exact wording when writing.
