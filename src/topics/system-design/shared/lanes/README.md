# Message lanes

One horizontal lane per participant, time to the right. **Your lesson decides what happens; this folder draws and plays it.** Write a pure function from settings and faults to a `Run`, keep it in `useMemo`, and pass it in. `demo-scenes.ts` has three worked examples; see them at `/src/topics/system-design/shared/lanes/demo.html` (add `?more` for a circle of waiting and every mark).

```tsx
import { Lanes, PlayBar, Facts, Actions, usePlay, send, latest, type Run, type Fate } from '../../../shared/lanes'

function scene(fate: Fate): Run {
  const buy = send({ id: 'buy', from: 'web', to: 'db', at: 0, label: 'Buy 14C', pick: true, say: 'The server asks for the seat.' }, fate)
  return {
    label: 'One write from server to database',                       // for screen readers
    lanes: [{ id: 'web', name: 'Server' }, { id: 'db', name: 'Database', fill: { label: 'free' } }],
    items: [...buy.items, ...buy.arrivals.slice(0, 1).map(at => ({ kind: 'fill' as const, lane: 'db', at, tone: 'var(--s1)', label: 'sold' }))],
  }
}
export function Example() {
  const [fate, setFate] = useState<Fate>('arrives'), [sel, setSel] = useState<string | null>(null)
  const run = useMemo(() => scene(fate), [fate]), play = usePlay(run)   // starts finished; { start: 'start' } or a moment
  return <Figure title="…" illustrative>
    <Lanes run={run} play={play} selected={sel} onSelect={p => setSel(p.id)} />
    <PlayBar play={play} idle="Nothing sent yet." />
    <Actions title={sel ? 'Buy 14C' : undefined} empty="Select the message." value={fate} onChange={v => setFate(v as Fate)}
      options={[{ value: 'arrives', label: 'Arrives' }, { value: 'dropped', label: 'Lost' }, { value: 'twice', label: 'Twice' }]} />
  </Figure>
}
```

## Data (`types.ts` has every field)
- `scale: 'order'` (default): moments are step numbers, fractions allowed; a message takes one step. `scale: 'time'`: real times, always give `arrive`. Crowded moments are stretched apart and the axis says so. `format` writes the axis.
- **Lane**: `look: 'bar'` for machines, `'line'` for people; `minor` for a helper; starting `fill`, `state`, `status`; `start`/`end` if it exists only for a while; `pick` to select it.
- **Items**, all with `at`, optional `say` (sentence under the controls) and `quiet` (do not stop here):

| kind | draws |
|---|---|
| `message` | slanted line. `state`: normal, dropped (stops at an open cut, at `lostAt`, or halfway), late, duplicate, refused, in-flight. `dashed` for a phone call |
| `event` | mark on a lane: dot, ring, square, diamond, cross, or `spot` (a place to act, e.g. "crash here") |
| `fill` | what the lane says from now on: `tone`, `label` |
| `state` | rows under the lane's name from now on: a string, `{label, cells}` or `{label, big}` |
| `status` | crashed (cut off), paused (hatched), offline (empty), up (again) |
| `cut` | band under lane `below`, `at` to `until`. Mark the messages it stops as `dropped`; `isCut()` tells you which |
| `pin` | a read; takes the lane's colour. `asked` earlier than `at` shows a wait. `verdict`, `drag` with `onPinMove` |
| `wait` | dotted stretch; with `for`, an arrow to whom it waits for. Mutual waits close into a red circle |

## Playing
`usePlay` gives `step back play pause reset end goTo playFrom`, `now` (−Infinity before the start, Infinity when finished) and `time` (always a number: use it for "kill it now"). When the run changes the position in time stays, and a finished run stays finished; call `playFrom(t)` to show the new part. Compute readouts for the moment shown with `latest(list, play.now)`, `fillAt`, `stateAt`, `statusAt`. `Facts` shows them.

Helpers: `send` (one message and its fate), `agenda` (do things in time order, for simulations), `isCut`, `byTime`, `moments`, `latest`, `describe` (the run in words, good for tests).

## The twelve specifications
- **request-path**: order scale; fills are beliefs; database state `{ label: '14C', big: 'sold' }`; messages with `pick` toggle a cut; crash is a `spot`. The tray of screens is your own.
- **concurrency**: order scale; claims, `wait` with `for` from the unanswered claims until the abort; holders as cells.
- **replication**: time scale; `fill` at 0, 80, 900; kill = `status` crashed plus `lostAt` for entries under way; reads are pins; `play.time` for "now".
- **consistency**: as above; pins with `drag: ['N1','N2','N3']`, `asked` and `verdict`; the 50 ms question is a small message; the phone call is `dashed`.
- **failover**: time scale; `status` paused then up; highest number and owner as storage state; the late write `refused`; a slow network is `late`.
- **consensus**: order scale with simulated times; fill is the role, state is term, vote and entries (`hollow` until committed), `cut` below N2, `agenda` and `rng` for the rules.
- **idempotency**: "save key" and "save charge" are events with a `spot` between; tables as state rows; the counter is a strong `Facts` entry or `big`; Retry makes a longer run, then `playFrom`.
- **event-logs**: leave outbox and relay out of `lanes` when off; "places left" as `big` state on both sides; the delayed message is `late`.
- **workflows**: time scale in seconds, `format` as clock time, `ticks` for 19:10:00; hold as a fill or state row; extending it is another change.
- **verifying-designs**: order scale; the second worker is a lane with `start`; eight `spot`s or preset buttons; presets are runs.
- **design-chat**: server and store are two mark shapes on one lane; phones go `offline`; transcripts are your own, read with `latest(…, play.now)`.
- **design-llm-agent**: six lanes, viewer as `line`; kills are `status`; start with `usePlay(run, { start: 3 })`; the record beneath is your own list filtered by `play.now`.

## Limits
- `run` must be memoized: a new object means a new layout. Items need unique ids within their kind.
- A cut separates the lanes above from the lanes below, so order the lanes to suit. A message needs two different lanes; use events for steps inside one.
- Labels never touch each other or a line. The price is room: many labelled messages at one moment widen the drawing, and it scrolls. Label one message of a fan-out, keep labels under about 30 characters and state rows under about 18.
- A fill label is left out if its stretch is too short even after widening. Put facts that matter in `state` or `Facts` too.
- Waiting arrows are drawn where a wait begins. A message with no travel time is vertical.
- A dragged pin reports its new place when released, not while moving.
