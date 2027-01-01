/** One shared folder, two devices. The state is always computed from the list of things that happened, so a change of rule replays the same day. */
export type Dev = 'L' | 'P'
export type Policy = 'last' | 'both' | 'refuse' | 'anyway'
export type Act = { do: 'toggle' | 'edit'; dev: Dev } | { do: 'budget' }
type Square = Dev | ''
/** `holds` lists the edits whose work is in this file. */
export type File = { name: string; ver: number; blocks: Square[]; holds: number[] }
export type Entry = { pos: number; file: File; by?: Dev }
export type Device = { online: boolean; pos: number; base: number; blocks: Square[]; holds: number[]; dirty: boolean; refused: number; /** version that replaced this device's own edit */ replaced?: number }
export type State = { log: Entry[]; main: File; budget: File; copies: File[]; dev: Record<Dev, Device>; edits: number; say: string; tone?: 'bad' }

export const NAME: Record<Dev, string> = { L: 'Laptop', P: 'Phone' }
const MINE: Record<Dev, number> = { L: 1, P: 3 }, none = (): Square[] => ['', '', '', '', '']
const main = (ver: number): File => ({ name: 'season-plan', ver, blocks: none(), holds: [] })

export const EXAMPLE: Act[] = [{ do: 'toggle', dev: 'L' }, { do: 'toggle', dev: 'P' }, { do: 'edit', dev: 'L' }, { do: 'edit', dev: 'P' }, { do: 'budget' }, { do: 'toggle', dev: 'L' }, { do: 'toggle', dev: 'P' }]

export function replay(acts: Act[], policy: Policy): State {
  const budget3: File = { name: 'budget', ver: 3, blocks: [''], holds: [] }
  const device = (): Device => ({ online: true, pos: 120, base: 7, blocks: none(), holds: [], dirty: false, refused: 0 })
  const s: State = { log: [{ pos: 118, file: main(6) }, { pos: 119, file: budget3 }, { pos: 120, file: main(7) }], main: main(7), budget: budget3, copies: [], dev: { L: device(), P: device() }, edits: 0, say: 'Both devices are connected and have applied every entry up to position 120.' }
  const add = (file: File, by?: Dev) => s.log.push({ pos: s.log[s.log.length - 1].pos + 1, file, by })
  const spread = () => { for (const d of Object.values(s.dev)) if (d.online) { d.pos = s.log[s.log.length - 1].pos; if (!d.dirty) Object.assign(d, { base: s.main.ver, blocks: [...s.main.blocks], holds: [...s.main.holds] }) } }
  const commit = (who: Dev) => {
    const d = s.dev[who], n = NAME[who], cur = s.main, mine: File = { name: 'season-plan', ver: cur.ver + 1, blocks: [...d.blocks], holds: [...d.holds] }
    d.dirty = false
    if (d.base === cur.ver) { s.main = mine; add(mine, who); s.say = `${n}: “my edit began at version ${d.base}”. That is still the current version, so the edit is accepted as version ${mine.ver}.`; if (d.pos < s.log[s.log.length - 2].pos) s.say += ' That other entries arrived in the meantime makes no difference.' }
    else if (policy === 'last') { s.main = mine; if (cur.holds.some(h => !mine.holds.includes(h))) s.dev[who === 'L' ? 'P' : 'L'].replaced = mine.ver; add(mine, who); s.say = `${n}: “my edit began at version ${d.base}”. The file is at version ${cur.ver}. The rule accepts the edit anyway, as version ${mine.ver}, and the other device’s work is in no current file. No one is told.`; s.tone = 'bad' }
    else {
      const k = s.copies.filter(c => c.name.startsWith(`season-plan (${n.toLowerCase()}`)).length, copy: File = { ...mine, ver: 1, name: `season-plan (${n.toLowerCase()}’s conflicted copy${k ? ` ${k + 1}` : ''})` }
      s.copies.push(copy); add(copy, who); s.say = `${n}: “my edit began at version ${d.base}”. The file is at version ${cur.ver}, so the edit is refused there. ${n} saves it as a second file.${policy === 'anyway' ? ' The lock changed nothing.' : ''}`
    }
  }
  for (const a of acts) {
    s.tone = undefined
    if (a.do === 'budget') { const f = { ...s.budget, ver: s.budget.ver + 1 }; s.budget = f; add(f); s.say = `Someone else saves budget, version ${f.ver}. The position moves on. season-plan is still at version ${s.main.ver}.` }
    else {
      const d = s.dev[a.dev], n = NAME[a.dev]
      if (a.do === 'edit') {
        if (!d.online && policy === 'refuse') { d.refused++; s.tone = 'bad'; s.say = `${n} asks for the lock and gets no answer. The program refuses the edit.`; continue }
        s.edits++; d.replaced = undefined; d.holds = [...d.holds, s.edits]; d.blocks = d.blocks.map((b, i) => i === MINE[a.dev] ? a.dev : b); d.dirty = true
        if (d.online) commit(a.dev)
        else s.say = policy === 'anyway' ? `${n} asks for the lock and gets no answer. The edit is made without it.` : `${n} edits block ${MINE[a.dev] + 1} while it is disconnected. Nobody else can know.`
      } else if (d.online) { d.online = false; s.say = `${n} loses its connection.` }
      else { d.online = true; if (d.dirty) commit(a.dev); else { const behind = s.log[s.log.length - 1].pos - d.pos; s.say = behind ? `${n} is back and asks for everything after position ${d.pos}. It gets ${behind} ${behind > 1 ? 'entries' : 'entry'}.` : `${n} is back. Nothing has changed since position ${d.pos}.`; if (d.refused) { s.tone = 'bad'; s.say += s.dev.L.refused && s.dev.P.refused ? ' Neither edit was ever made.' : ' The refused edit was never made.' } } }
    }
    spread()
  }
  return s
}
