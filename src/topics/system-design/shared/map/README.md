# Balcony map

The architecture drawing of the running example, from one server (1.1) to the last lesson (9.5). Import and configure it; do not edit it. Report what it lacks.
See every stage and variant at `/src/topics/system-design/shared/map/demo.html` on the dev server (`?only=first,six,3,traffic` shows a selection).

```tsx
import { BalconyMap, BuyersPage, RecapPanel, MapReadout, type Recap } from '../../shared/map/map' // adjust the depth, or use '@/topics/system-design/shared/map/map'

const recaps: Record<string, Recap> = {
  cache: { broke: 'The same lookups reached the database 1,150 times a second.', added: 'A shared cache.', problem: 'Answers can be old.' },
}
function AfterSection3() {
  const [id, setId] = useState<string | null>('cache'), [broken, setBroken] = useState(false)
  return <Figure title="…" caption="…" illustrative>
    <BalconyMap stage={3} label="Balcony after Section 3" selected={id} onSelect={k => { setId(k); setBroken(false) }}
      states={broken ? { cache: 'broken', db: { state: 'slow', tag: '1,150 lookups/s' } } : {}}
      flows={{ 'servers>cache': { label: '1,150/s', amount: .5 } }} />
    <MapReadout>
      <BuyersPage buy={broken ? 'slow' : 'works'} message={broken ? 'This is taking longer than usual.' : ''} actions={[{ label: 'Browse', state: broken ? 'slow' : 'works' }]} />
      <RecapPanel stage={3} recaps={recaps} selected={id}><Button onClick={() => setBroken(!broken)}>{broken ? 'Restore' : 'Break this'}</Button></RecapPanel>
    </MapReadout>
  </Figure>
}
```

What a fault does, and all its texts, belong to the lesson. The map only draws the states it is given.

## Stages and ids
`stage` is 1 (the first map, lesson 1.1), 2 to 8 (the end of that section) or `'agent'` (8 plus the refund agent). `STAGES` holds title, load, server count, note and additions. `idsAt(stage)` lists every id; `nameOf(id, stage)` gives its name.

| Stage | Parts added |
|---|---|
| 1 | `browsers` `servers` `db` |
| 2 | `payment` `email`; inside the database `db.constraints` `db.indexes` `db.log` `db.transactions` |
| 3 | `balancer` `cache` `files` `cdn`; `servers` becomes 6 |
| 4 | `collector` `activity`; copies `db/1` (N1, leader) `db/2` `db/3`; 56 servers |
| 5 | `coordinator` `workers` `relay` `log` `search` `reports`; inside the database `db.jobs` `db.outbox` |
| 6 | `waiting-room` `target` `time-limits` `backups` `release`; `building/A` `/B` `/C`; copies `servers/1..3` (28 each) `balancer/1..3` `cache/1..3` |
| 7 | `partners` `public-api` `search-service` `rights` `orders-db` (copies `/1..3`, contents `orders-db.jobs` `orders-db.outbox`); `servers.modules` |
| 8 | nothing |
| agent | `loop` `gateway` `run-record` `workspace`; `orders-db.jobs` becomes the case queue |

On request, through `extras`: `control` (hosting account or control system) `laptop` `support` `library` from stage 6, `order-shards` `broker` from stage 7.
Ids: part `db`, copy `db/2`, content `servers.sessions`, building `building/B`, link `servers>db`. Links are named from and to; the reads from a follower are `servers>db:reads`.

## `BalconyMap`
| Prop | Use |
|---|---|
| `stage`, `label` | required; `label` is the accessible description |
| `selected`, `onSelect` | selection is held by the lesson. Tab enters the map, arrow keys move, Enter selects |
| `alsoSelectable`, `onlySelectable` | parts are selectable by default; add links, copies, contents or buildings, or restrict to a list |
| `added` | default: what the stage added, in the accent colour. Pass ids, or `[]` for none |
| `states` | id to `'broken' 'slow' 'unreachable' 'doubt' 'affected' 'gone' 'unjustified'`, or for an attacker `'read' 'change' 'destroy' 'captured'`. `{ state, tag }` changes the word on the part, `tag: ''` removes it. A part's state passes to its copies, a building's to the copies in it. `gone` is for contents |
| `notes` | id to a load label under the name |
| `flows` | link id to `{ label, amount (0 to 1, line width), state: 'cut' 'slow' 'strong' 'off' }` |
| `focus` | ids that keep full strength while the rest fades |
| `routes` | `[{ from, to, label }]`: arrows hop by hop in the attacker's colour, drawn once. Use with `hideLinks` |
| `areas` | id to `{ value, label }`: squares on one area scale instead of shapes |
| `lost` | number of servers drawn as stopped (stages 3 to 5) |
| `extras`, `hide`, `hideLinks`, `names`, `contents`, `copies`, `counts`, `buildings={false}`, `legend={false}` | change what is drawn. `copies={{ db: [{ id: '1', name: 'N1', role: 'leader', building: 'East' }] }}` replaces the machines of a part; the bands follow the building names |
| `size` | `'auto'` (compact below 700px), `'wide'`, `'compact'` |

## The panels
- `BuyersPage`: `view` (`page`, `error`, `nothing`, `waiting`), `posters`, `seats` (`fresh`, `old`, `none`), `seat` (14C: `free`, `yours`, `sold`, `doubt`), `signedIn`, `buy`, `message`, `actions` (what stops and what continues). It keeps one size.
- `RecapPanel`: `recaps` by id with `broke`, `added`, `problem`, optional `title` and `more` (a `LessonLink`); `labels` and `order` rename and reorder the lines. Children go below (the "Break this" button). It keeps the height of the longest text.
- `MapReadout`: puts both under the map, stacked on a phone.

## Known limits
- Keep tags to about 12 characters on a database copy and 16 elsewhere; load labels to about 9 characters on the short links around the cache.
- In the compact drawing the parts keep their order but run top to bottom, and only the buyer's path and a few neighbours show links at rest. Other links appear when one of their ends is selected or when the link has an entry in `flows`. More than three `routes` get crowded there.
- `states` for a part and its copies together: the copy's own state wins.
- Copies beyond three need short names; copies of parts outside the central strip stand side by side and show no building.
- The gateway's way to the payment provider is not drawn. Say it in the text, or use `routes`.
- `time-limits` is one part drawn twice in the wide version: on the calls to the payment provider and on those to search.
- The module names (`MODULES`) are not written on the servers. Show them in the panel.
