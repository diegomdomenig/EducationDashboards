/** What each fact about the data does to each family. Every reason the figure can show is in this file. */
export type Family = 'relational' | 'keyvalue' | 'document' | 'wide' | 'search' | 'analytical' | 'vector' | 'object'
export type Asked = 'key' | 'order' | 'joined' | 'words' | 'totals' | 'similar' | 'files'
export type Facts = { rule: boolean; asked: Asked; writes: number; tb: number; late: boolean }
export type Verdict = { v: 'ok' | 'caution' | 'copy' | 'out'; why?: string }
export const FAMILIES: Family[] = ['relational', 'document', 'keyvalue', 'wide', 'analytical', 'search', 'vector', 'object']
export const NAMES: Record<Family, string> = { relational: 'Relational', document: 'Document', keyvalue: 'Key-value', wide: 'Wide-column', analytical: 'Analytical', search: 'Search', vector: 'Vector', object: 'Object' }
export const ASKED: { value: Asked; label: string }[] = [
  { value: 'key', label: 'One record by key' }, { value: 'order', label: 'By key, in order' }, { value: 'joined', label: 'Varied, joined' }, { value: 'words', label: 'Words in text' }, { value: 'totals', label: 'Totals over rows' }, { value: 'similar', label: 'Similar meaning' }, { value: 'files', label: 'Whole files' },
]
const ok: Verdict = { v: 'ok' }, out = (why: string): Verdict => ({ v: 'out', why }), care = (why: string): Verdict => ({ v: 'caution', why }), copy = (why: string): Verdict => ({ v: 'copy', why })
/** Rough limits of one leader, from the sharding lesson. The 1 TB line is a judgement. */
export const NEAR = 20_000, OVER = 105_000, BIG = 10, HUGE = 100, REPORTS = 1

export const beyond = (f: Facts) => f.writes > OVER || f.tb > HUGE
export const spread = (f: Facts) => f.rule && beyond(f)

const RULE: Record<Family, Verdict> = {
  relational: ok,
  document: care('Check: not all can'),
  keyvalue: care('Some can, within limits'),
  wide: out('Safe for rows under one first key, usually not across keys'),
  analytical: out('Weak at small changes under strict rules'),
  search: out('Has no rules across records'), vector: out('Has no rules across records'), object: out('Every file is written on its own'),
}
const ASK: Record<Family, Record<Asked, Verdict | ((f: Facts) => Verdict)>> = {
  relational: { key: ok, order: ok, joined: ok, words: f => f.tb > REPORTS ? care('Much text for a built-in word index') : ok, totals: f => f.tb > REPORTS ? care('Keep big reports away from customers') : ok, similar: care('Check for a vector feature'), files: out('Fills logs and backups with bytes it never looks into') },
  document: { key: ok, order: care('Works, but nothing is nested'), joined: care('Joins are often weak'), words: care('Check for a word index'), totals: care('Slow over many documents'), similar: care('Check for a vector feature'), files: out('Documents have a size limit') },
  keyvalue: { key: ok, order: care('Only if records are kept in order'), joined: out('Can only look up one key at a time'), words: out('Cannot see inside the values'), totals: out('Has to open every record'), similar: out('Cannot compare values'), files: out('Made for small records') },
  wide: { key: ok, order: ok, joined: out('No joins'), words: out('Finds by key, not by word'), totals: out('Only totals prepared in advance'), similar: out('Finds by key, not by likeness'), files: out('Made for small rows') },
  analytical: { key: out('One record is scattered over all its columns'), order: care('Weak at many small live reads'), joined: copy('Good for reports, beside the main store'), words: out('Has to read all the text'), totals: ok, similar: out('Has to compare every row'), files: out('Made for columns of values') },
  search: { key: copy('Works, filled from a main store'), order: care('Works, but indexes more than is asked'), joined: out('No joins'), words: copy('Excellent, filled from a main store'), totals: copy('Can count, filled from a main store'), similar: copy('Often can, filled from a main store'), files: out('Made for text, not for files') },
  vector: { key: out('Finds likeness, not a given record'), order: out('Knows distance, not order'), joined: out('No joins'), words: out('Finds likeness, not words'), totals: out('Nothing to add up'), similar: copy('Excellent, filled from a main store'), files: out('Holds lists of numbers, not files') },
  object: { key: care('Slow for small records'), order: out('Cannot pick five minutes out of a file'), joined: out('Does not look inside files'), words: out('Does not look inside files'), totals: out('Another system must do the counting'), similar: out('Does not look inside files'), files: ok },
}
function writes(k: Family, f: Facts): Verdict {
  if (f.writes < NEAR) return ok
  const over = f.writes > OVER
  if (k === 'relational') return !over ? care('Near the limit of one leader') : f.rule ? care('Each write costs a round trip') : out('More than one leader can take')
  if (k === 'document') return care('Must be split by a chosen key')
  if (k === 'search' || k === 'vector') return care('Costly to index at this rate')
  if (k === 'analytical') return care('Only in large batches')
  if (k === 'object') return care('Gather records into big files first')
  return ok
}
function size(k: Family, f: Facts): Verdict {
  if (f.tb < BIG) return ok
  const over = f.tb > HUGE
  if (k === 'relational') return !over ? care('Slow to copy and restore') : f.rule ? care('Must be split by a chosen key') : out('More than one leader should hold')
  if (k === 'document') return care('Must be split by a chosen key')
  if (k === 'search' || k === 'vector') return care('Costly to keep and rebuild')
  return ok
}
function fresh(k: Family, f: Facts): Verdict {
  if (f.late) return ok
  if (k === 'keyvalue' || k === 'wide') return care('Ask for a fresh read')
  if (k === 'search' || k === 'vector') return copy('Usually late')
  if (k === 'analytical') return copy('Usually loaded late')
  return ok
}
/** The verdict of each fact in order, up to and including the first that rules the family out. */
export function judge(k: Family, f: Facts): Verdict[] {
  const a = ASK[k][f.asked], list = [f.rule ? RULE[k] : ok, typeof a === 'function' ? a(f) : a, writes(k, f), size(k, f), fresh(k, f)], i = list.findIndex(x => x.v === 'out')
  return i < 0 ? list : list.slice(0, i + 1)
}
export const result = (vs: Verdict[]): Verdict['v'] => (['out', 'copy', 'caution'] as const).find(v => vs.some(x => x.v === v)) ?? 'ok'

export type Preset = 'orders' | 'activity' | 'posters' | 'words' | 'club'
export const PRESETS: { value: Preset; label: string; facts: Facts }[] = [
  { value: 'orders', label: 'Orders', facts: { rule: true, asked: 'joined', writes: 60, tb: .4, late: false } },
  { value: 'activity', label: 'Activity', facts: { rule: false, asked: 'order', writes: 87_000, tb: 270, late: true } },
  { value: 'posters', label: 'Posters', facts: { rule: false, asked: 'files', writes: 1, tb: 1, late: true } },
  { value: 'words', label: 'Search over 50,000 events', facts: { rule: false, asked: 'words', writes: 1, tb: .001, late: true } },
  { value: 'club', label: 'A small club’s website', facts: { rule: true, asked: 'joined', writes: 1, tb: .001, late: false } },
]
