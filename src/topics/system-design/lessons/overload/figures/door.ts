/**
 * The on-sale in one-second steps. One dot stands for 100 people; everything shown is counted from the dots.
 * Assumed, and said in the text: refusing is free; people who wait more than PATIENCE reload; once the line is
 * longer than that under 'everyone', every answer comes too late.
 */
export type Policy = 'admit' | 'random' | 'everyone'
export const DOTS = 5000, PER = 100, SEATS = 200, MINUTE = 60, END = 2400
const VISIT = 300, REQUESTS = 20, SPARE = 321, CAPACITY = SPARE * REQUESTS, PATIENCE = 5, PAY = 50 / PER
export const CORES = 896, USUAL = 575
export type Dot = { arrive: number; enter: number; finish: number; ticket: number; seat: number; leave: number; from: number }
export type Sale = { dots: Dot[]; pace: number[]; sold: number[]; work: number[]; waste: number; busy: number[]; soldOut: number; first: number; collapse: number; policy: Policy }

export function sale(policy: Policy, rate: number): Sale {
  const dots: Dot[] = Array.from({ length: DOTS }, (_, i) => ({ arrive: i / DOTS * MINUTE, enter: Infinity, finish: Infinity, ticket: Infinity, seat: -1, leave: Infinity, from: 0 }))
  // pace[t]: seconds of a normal visit that anyone inside has completed since the opening
  const pace = [0], sold = [0], work = [0], busy = [USUAL], line: Dot[] = []
  let entered = 0, credit = 0, pay = 0, next = 0, taken = 0, queue = 0, stuck = false, collapse = Infinity, soldOut = Infinity, wanting = 0
  for (let t = 0; t < END; t++) {
    credit += rate / PER
    while (soldOut === Infinity && next < DOTS && dots[next].arrive < t + 1 && (policy !== 'admit' || (credit >= 1 && next < 2 * SEATS))) {
      const d = dots[next++]; d.enter = policy === 'admit' ? Math.max(d.arrive, t) : d.arrive; d.from = pace[t]; entered++; credit--
    }
    if (policy === 'admit' && next < DOTS && dots[next].arrive >= t + 1) credit = Math.min(credit, 1)
    const active = entered - wanting, asked = active * PER * REQUESTS / VISIT
    let speed = asked ? Math.min(1, CAPACITY / asked) : 1
    if (policy === 'everyone') {
      queue = Math.max(0, queue + (stuck ? entered * PER / PATIENCE : asked) - CAPACITY)
      if (!stuck && queue > CAPACITY * PATIENCE) { stuck = true; collapse = t }
      speed = stuck ? 0 : speed
    }
    const cores = soldOut < Infinity ? 0 : stuck ? SPARE : Math.min(SPARE, asked / REQUESTS)
    pace.push(pace[t] + speed); work.push(work[t] + cores); busy.push(USUAL + cores)
    // visits end in the order in which they began; every second visitor wants to buy
    while (wanting < entered && pace[t + 1] - dots[wanting].from >= VISIT - 1e-9) { const d = dots[wanting]; d.finish = t + 1; if (wanting % 2 === 0) line.push(d); else d.leave = t + 1; wanting++ }
    pay = line.length ? pay + PAY : Math.min(pay + PAY, 1)
    while (line.length && pay >= 1 && taken < SEATS) { const d = line.shift()!; d.ticket = t + 1; d.seat = taken++; pay-- }
    sold.push(taken * PER)
    if (taken === SEATS && soldOut === Infinity) { soldOut = t + 1; for (const d of dots) if (d.ticket === Infinity && d.leave === Infinity) d.leave = soldOut }
  }
  const total = work[END]
  return { dots, pace, sold, work, waste: total ? 1 - SEATS * PER * (soldOut < Infinity ? 1 : 0) / total : 0, busy, soldOut, first: sold.findIndex(v => v > 0), collapse, policy }
}
/** speed of everyone inside at second t, 1 being a normal visit */
export const speedAt = (s: Sale, t: number) => { const i = Math.min(END - 1, Math.floor(t)); return s.pace[i + 1] - s.pace[i] }
/** share of a visit completed, 0 to 1 */
export const progress = (s: Sale, d: Dot, t: number) => t < d.enter ? 0 : Math.min(1, (s.pace[Math.min(END, Math.floor(t))] - d.from) / VISIT)
export function counts(s: Sale, t: number) {
  let outside = 0, inside = 0, paying = 0, left = 0, turned = 0, tickets = 0
  for (const d of s.dots) {
    if (t < d.arrive) continue
    if (t >= d.ticket) tickets++
    else if (t >= d.leave) { if (d.enter < Infinity) left++; else turned++ }
    else if (t >= d.enter) { inside++; if (t >= d.finish) paying++ } else outside++
  }
  return { outside: outside * PER, inside: inside * PER, paying: paying * PER, left: left * PER, turned: turned * PER, tickets: tickets * PER }
}
