import type { ReactNode } from 'react'

/** A moment. Milliseconds, seconds or anything else on a time scale; a step number (fractions allowed) on an order scale. */
export type Time = number

/** What a lane says from some moment on. `tone` is a CSS color such as 'var(--s1)'; omit it for neutral grey. */
export type Fill = { tone?: string; label?: string }
export type Status = 'up' | 'crashed' | 'paused' | 'offline'

/** One small box in a lane's state, e.g. a log entry. hollow = not settled yet, faint = old or gone. */
export type Cell = { text: string; look?: 'solid' | 'hollow' | 'faint'; tone?: string }
/** One row of the state shown under a lane's name: plain words, a row of cells, or one large value. */
export type StateRow = string | { label?: string; cells: Cell[] } | { label?: string; big: string; tone?: string }

export type Lane = {
  id: string
  name: string
  /** short second line: a role that never changes */
  sub?: string
  icon?: ReactNode
  /** 'bar' (default) for machines, 'line' for people and anything whose contents do not matter */
  look?: 'bar' | 'line'
  /** a small helper lane that takes less room */
  minor?: boolean
  /** values before anything has happened */
  fill?: Fill
  state?: StateRow[]
  status?: Status
  /** the lane exists only between these moments, e.g. a second worker */
  start?: Time
  end?: Time
  /** the reader can select the lane by its name */
  pick?: boolean
}

type Common = {
  /** one sentence shown under the controls from this moment until the next sentence */
  say?: string
  /** do not stop here when stepping */
  quiet?: boolean
}
export type MessageState = 'normal' | 'dropped' | 'late' | 'duplicate' | 'refused' | 'in-flight'
export type Message = Common & {
  kind: 'message'; id: string; from: string; to: string
  at: Time
  /** when it arrives, or would have arrived if dropped. Default: at + 1 on an order scale, `at` on a time scale */
  arrive?: Time
  /** leave out for all but one message of a fan-out */
  label?: string
  state?: MessageState
  /** small second line; defaults to 'lost', 'late', 'second copy' or 'refused'. '' removes it */
  note?: string
  /** dropped: when it was lost. Default: at an open cut it crosses, else halfway */
  lostAt?: Time
  tone?: string
  /** outside the system, e.g. a phone call */
  dashed?: boolean
  pick?: boolean
}
export type Mark = 'dot' | 'ring' | 'square' | 'diamond' | 'cross' | 'spot'
/** Something that happens on one lane. mark 'spot' is a place where the reader may act, such as "crash here". */
export type LaneEvent = Common & { kind: 'event'; id: string; lane: string; at: Time; label?: string; note?: string; mark?: Mark; tone?: string; pick?: boolean }
/** From `at` on, the lane says something else. */
export type FillChange = Common & Fill & { kind: 'fill'; lane: string; at: Time }
/** From `at` on, these rows replace the lane's state. */
export type StateChange = Common & { kind: 'state'; lane: string; at: Time; rows: StateRow[] }
export type StatusChange = Common & { kind: 'status'; lane: string; at: Time; status: Status; label?: string }
/** The network is cut just below lane `below`, between the lanes above and the lanes under it. */
export type Cut = Common & { kind: 'cut'; below: string; at: Time; until?: Time; label?: string }
/** A read that takes the value its lane has at `at`. With `asked`, it was asked earlier and had to wait. */
export type Pin = Common & {
  kind: 'pin'; id: string; lane: string; at: Time; asked?: Time; label?: string; note?: string
  /** 'bad' marks an answer that the rules forbid */
  verdict?: 'good' | 'bad'
  pick?: boolean
  /** the reader can drag its moment of asking (`asked`, else `at`) in time, and to these lanes. true: its own lane only */
  drag?: boolean | string[]
}
/** `lane` waits, and if `for` is given, an arrow shows whom it waits for. Two that wait for each other close a circle. */
export type Wait = Common & { kind: 'wait'; lane: string; at: Time; until?: Time; for?: string; label?: string }

export type Item = Message | LaneEvent | FillChange | StateChange | StatusChange | Cut | Pin | Wait

/** The finished list of what happened. Lessons compute it; the shared part only draws and plays it. */
export type Run = {
  /** describes the drawing to a screen reader */
  label: string
  /** top to bottom, 2 to 7 */
  lanes: Lane[]
  /** in any order */
  items: Item[]
  /** 'time': distances follow time and are stretched where things crowd. 'order' (default): only the order counts */
  scale?: 'time' | 'order'
  /** how a moment is written on the axis; without it an order scale shows no axis */
  format?: (t: Time) => string
  /** moments to write on the axis first, before any others that fit */
  ticks?: Time[]
  /** the drawing covers at least this range */
  start?: Time
  end?: Time
}
