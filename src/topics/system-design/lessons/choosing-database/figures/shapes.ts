/** Three orders with four facts each, and which of the twelve facts each store has to open for each question. */
export type Order = 'A' | 'B' | 'C'
export type Field = 'buyer' | 'event' | 'seat' | 'price'
export type Fact = `${Order}.${Field}`
export const ORDERS: Order[] = ['A', 'B', 'C'], FIELDS: Field[] = ['buyer', 'event', 'seat', 'price']
export const DATA: Record<Order, Record<Field, string>> = {
  A: { buyer: 'Ana', event: 'Friday Jazz', seat: '14C', price: '£60' },
  B: { buyer: 'Ben', event: 'Sunday Folk', seat: '3A', price: '£20' },
  C: { buyer: 'Cleo', event: 'Sunday Folk', seat: '3B', price: '£20' },
}
export type Shape = 'relational' | 'document' | 'keyvalue' | 'wide' | 'analytical' | 'search' | 'vector' | 'object'
export type Ask = 'one' | 'event' | 'total' | 'word' | 'like'
export const ASKS: { value: Ask; label: string }[] = [
  { value: 'one', label: 'Order B' }, { value: 'event', label: 'All of Sunday Folk' }, { value: 'total', label: 'Total money' }, { value: 'word', label: 'Mentions “folk”' }, { value: 'like', label: 'Like “acoustic evening”' },
]
const facts = (os: Order[], fs: Field[] = FIELDS): Fact[] => os.flatMap(o => fs.map(f => `${o}.${f}` as Fact)), ALL = facts(ORDERS)
/** The facts the answer is made of. */
export const WANTED: Record<Ask, Fact[]> = { one: facts(['B']), event: facts(['B', 'C']), total: facts(ORDERS, ['price']), word: facts(['B', 'C'], ['event']), like: [] }
/** opened: facts read. `finds`: index entries or points used instead. Nothing at all: the shape cannot answer. */
export type Result = { opened?: Fact[]; finds?: string[]; say?: string; note?: string }
const all = (note: string): Result => ({ opened: ALL, note }), no = (note = ' '): Result => ({ note })
const LIKE = no('Knows words and numbers, not meanings')
export const RESULTS: Record<Shape, Record<Ask, Result>> = {
  relational: { one: { opened: facts(['B']), note: 'Its facts lie together' }, event: all('8 with an index on the event'), total: all('Whole rows, for one price each'), word: all('Fewer with a word index'), like: LIKE },
  document: { one: { opened: facts(['B']), note: 'Its facts lie together' }, event: all('8 with an index on the event'), total: all('Whole documents, for one price each'), word: all('Fewer with a word index'), like: LIKE },
  keyvalue: { one: { opened: facts(['B']), note: 'The key was given' }, event: all('The key is not the event'), total: all('Every box, one by one'), word: all('Every box, one by one'), like: LIKE },
  wide: { one: { ...all('The event was not given') }, event: { opened: facts(['B', 'C']), note: 'One unbroken stretch' }, total: all('Every stretch'), word: all('Every stretch'), like: LIKE },
  analytical: { one: { opened: facts(['B']), note: 'One order, taken from every strip' }, event: { opened: [...facts(ORDERS, ['event']), ...facts(['B', 'C'], ['buyer', 'seat', 'price'])], note: 'Two orders, taken from every strip' }, total: { opened: facts(ORDERS, ['price']), note: 'All the prices lie together' }, word: { opened: facts(ORDERS, ['event']), note: 'All the names lie together' }, like: LIKE },
  search: { one: no('Leads from words, not from order numbers'), event: { finds: ['sunday', 'folk'], say: '2 words', note: 'Finds B and C, holds none of their facts' }, total: no('Holds no prices to add up'), word: { finds: ['folk'], say: '1 word', note: 'Leads straight to B and C' }, like: no('Finds only the words themselves') },
  vector: { one: no('Knows distances, not orders'), event: no('“Near” is not “equal to”'), total: no('Nothing to add up'), word: no('Finds meanings, not words'), like: { finds: ['B', 'C'], say: 'Nearest 2', note: 'The folk evenings lie closest' } },
  object: { one: { opened: facts(['B']), note: 'The whole file' }, event: all('Every file, whole'), total: all('Every file, whole'), word: all('Every file, whole'), like: LIKE },
}
/** Where the facts of one shape lie together: a row, a strip, a file. Reading is cheap inside a group and dear between groups. */
const byOrder = ORDERS.map(o => facts([o]))
export const GROUPS: Partial<Record<Shape, { unit: string; of: Fact[][] }>> = {
  relational: { unit: 'row', of: byOrder }, document: { unit: 'record', of: byOrder }, keyvalue: { unit: 'box', of: byOrder }, object: { unit: 'file', of: byOrder },
  wide: { unit: 'stretch', of: [facts(['A']), facts(['B', 'C'])] }, analytical: { unit: 'strip', of: FIELDS.map(f => facts(ORDERS, [f])) },
}
export const visited = (s: Shape, open: Set<Fact>) => GROUPS[s]?.of.filter(g => g.some(k => open.has(k))).length ?? 0
/** The shapes that open the fewest facts, in the fewest groups. An index entry that leads to the answer beats opening facts. */
export function least(ask: Ask): Shape[] {
  if (ask === 'word') return ['search']
  if (ask === 'like') return ['vector']
  const cost = (Object.keys(RESULTS) as Shape[]).flatMap(s => { const o = new Set(RESULTS[s][ask].opened); return o.size ? [{ s, c: o.size * 100 + visited(s, o) }] : [] }), min = Math.min(...cost.map(x => x.c))
  return cost.filter(x => x.c === min).map(x => x.s)
}
