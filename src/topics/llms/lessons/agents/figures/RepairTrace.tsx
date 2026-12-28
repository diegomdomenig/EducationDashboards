import { useState } from 'react'
import { ArrowDown, Bot, ChevronLeft, ChevronRight, FileText, FlaskConical, MessageSquare, Pencil, Play, Server, User, Wrench } from 'lucide-react'
import { Button, Figure, Legend, Toggle } from '@/ui'
import { countDivisors, MODEL, SYSTEM, USER, WORLD, type Version } from './shared'
import './agents.css'

const code = (v: Version) => `def count_divisors(n):
    count, i = 0, 1
    while i * i ${v === 'dropped' ? '<' : '<='} n:
        if n % i == 0:
            count += ${v === 'fixed' ? '1 if i * i == n else 2' : '2'}
        i += 1
    return count`
const FILE = `"""Helpers for divisor exercises.
Run the tests with "make check".
"""

${code('original')}`
const log = (names: string[]) => `$ python -m pytest -v
==== test session starts ====
collected ${names.length} item${names.length > 1 ? 's' : ''}

${names.map(n => `tests/test_divisors.py::${n} PASSED`).join('\n')}

==== ${names.length} passed in 0.02s ====`
const SYS = `You are a coding agent. Check your changes before you report them.

Tools
read(path): return the contents of a file
edit(path, old, new): replace text in a file
run(command): run a command, return its output

To finish, write a message without a tool call.`
const ASK = 'count_divisors(36) returns 10. It should be 9. Can you fix it?'
/** The lines from the loop to the count, which the second edit replaces as one block. */
const block = (v: Version) => code(v).split('\n').slice(2, 5).join('\n')
const out = (ns: number[], v: Version) => ns.map(n => countDivisors(n, v)).join(' ')

const ICON = { ask: User, read: FileText, test: FlaskConical, run: Play, edit: Pencil, say: MessageSquare }
type Turn = { mark: keyof typeof ICON; label: string; ns?: number[]; title: string; text: string; think: string; tool?: string; args?: [string, string][]; did?: string; result?: string; disk: Version; changed?: number[]; note: string }
const turns: Turn[] = [
  { mark: 'ask', label: 'bug', title: 'The context before the first call', text: 'Tool descriptions and the user’s report are plain text at the start. The model has done nothing yet.', think: '', disk: 'original', note: 'The code is on disk. The model has not seen it.' },
  { mark: 'read', label: 'read', title: 'Read the file', text: 'The file’s contents become part of the context. From now on, every call reads them again.', think: 'I should look at the function first.', tool: 'read', args: [['path', 'divisors.py']], did: 'opened the file', result: FILE, disk: 'original', note: 'Now also in the context.' },
  { mark: 'test', label: 'pass', title: 'Run the tests', text: 'The existing test passes, although the function is wrong. It says nothing about 36.', think: 'Do the existing tests catch this?', tool: 'run', args: [['command', 'make check']], did: 'ran the command', result: log(['test_360']), disk: 'original', note: 'Unchanged.' },
  { mark: 'run', label: 'run', title: 'Reproduce the bug', text: 'The report is confirmed. The agent now has a check that depends on the bug.', think: 'Not this case. I will run the reported one.', tool: 'run', args: [['command', 'python -c "from divisors import *; print(count_divisors(36))"']], did: 'ran the command', result: out([36], 'original'), ns: [36], disk: 'original', note: 'Unchanged.' },
  { mark: 'edit', label: 'edit', title: 'A wrong edit', text: 'The harness reports that the text was replaced. It does not say whether the edit is right.', think: '36 is a square, so the loop reaches i = 6 and counts it twice. Stopping before the root fixes that.', tool: 'edit', args: [['path', 'divisors.py'], ['old', '    while i * i <= n:'], ['new', '    while i * i < n:']], did: 'changed the file', result: 'OK. 1 replacement in divisors.py', disk: 'dropped', changed: [2], note: 'Changed. The model does not know yet what this version returns.' },
  { mark: 'run', label: 'run', title: 'The result contradicts the plan', text: 'The function now returns 8. The model did not write this result.', think: 'This should now print 9.', tool: 'run', args: [['command', 'python -c "from divisors import *; print(count_divisors(36))"']], did: 'ran the command', result: out([36], 'dropped'), ns: [36], disk: 'dropped', note: 'Still the wrong edit.' },
  { mark: 'edit', label: 'edit', title: 'Repair the repair', text: 'The next step is conditioned on the 8. The agent undoes its first edit and handles the root separately.', think: '8, so 6 is now missing altogether. It should count once. I will restore <= and add 1 for the root, 2 otherwise.', tool: 'edit', args: [['path', 'divisors.py'], ['old', block('dropped')], ['new', block('fixed')]], did: 'changed the file', result: 'OK. 1 replacement in divisors.py', disk: 'fixed', changed: [2, 4], note: 'Changed again.' },
  { mark: 'run', label: 'run', title: 'Check more than one case', text: 'The reported case, a number that already worked, and the smallest square.', think: 'Check the report, the old test case and 1, the smallest square.', tool: 'run', args: [['command', 'python -c "from divisors import *; print(*map(count_divisors, [36, 360, 1]))"']], did: 'ran the command', result: out([36, 360, 1], 'fixed'), ns: [36, 360, 1], disk: 'fixed', note: 'Correct for all three.' },
  { mark: 'edit', label: 'tests', title: 'Leave a test behind', text: 'The knowledge gained in this run would vanish with the context. A test in the repository keeps it.', think: 'Nothing in the suite covers squares. I will add tests.', tool: 'edit', args: [['path', 'tests/test_divisors.py'], ['old', '# end'], ['new', 'def test_36():\n    assert count_divisors(36) == 9\n\ndef test_1():\n    assert count_divisors(1) == 1\n\n# end']], did: 'changed the file', result: 'OK. 1 replacement in tests/test_divisors.py', disk: 'fixed', note: 'Unchanged. The tests are in another file.' },
  { mark: 'test', label: 'pass', title: 'Run the full suite', text: 'The new tests depend on the bug, so this pass means something.', think: 'Now the whole suite.', tool: 'run', args: [['command', 'make check']], did: 'ran the command', result: log(['test_360', 'test_36', 'test_1']), disk: 'fixed', note: 'Unchanged.' },
  { mark: 'say', label: 'report', title: 'Report and stop', text: 'A message without a tool call ends the loop. Unlike most claims in a chain of thought, this one can be checked.', think: 'Fixed. The square root was counted twice. It now counts once, so count_divisors(36) returns 9. I added tests for 36 and 1, and all three tests pass.', disk: 'fixed', note: 'The result of the run.' },
]
const rawCall = (t: Turn) => `<|Assistant|>${t.think}${t.tool ? `

<|DSML|tool_calls>
<|DSML|invoke name="${t.tool}">
${t.args!.map(([k, v]) => `<|DSML|parameter name="${k}" string="true">${v}</|DSML|parameter>`).join('\n')}
</|DSML|invoke>
</|DSML|tool_calls>` : ''}<|end_of_turn|>`
const rawResult = (t: Turn) => `<|tool_result|>${t.result}<|end_of_turn|>`
type Msg = { c: string; raw: string; turn: number }
const msgs: Msg[] = turns.flatMap((t, turn) => turn === 0
  ? [{ c: SYSTEM, raw: `<|System|>${SYS}<|end_of_turn|>`, turn }, { c: USER, raw: `<|User|>${ASK}<|end_of_turn|>`, turn }]
  : [{ c: MODEL, raw: rawCall(t), turn }, ...(t.result ? [{ c: WORLD, raw: rawResult(t), turn }] : [])])
/** About four characters per token. */
const tokens = (ms: Msg[]) => Math.round(ms.reduce((a, m) => a + m.raw.length, 0) / 4 / 10) * 10

const Who = { m: <><Bot size={16} />Model</>, w: <><Server size={16} />Tool result</>, u: <><User size={16} />User</>, s: <><Wrench size={16} />System prompt and tools</> }
const Block = ({ c, who, children }: { c: string; who: keyof typeof Who; children: React.ReactNode }) => <div className="ag-msg" style={{ ['--c' as string]: c }}><span>{Who[who]}</span>{children}</div>

const ALL = msgs.reduce((a, m) => a + m.raw.length, 0)
const indent = (s: string, mark: string) => s.split('\n').map(l => `${mark} ${l.replace(/^ {4}/, '')}`).join('\n')

/** What came back, beside what a correct function returns. */
function Compare({ t }: { t: Turn }) {
  const want = out(t.ns!, 'fixed'), ok = want === t.result
  return <div className={`ag-cmp ${t.ns!.length > 1 ? 'many' : ''}`} style={{ ['--v' as string]: ok ? 'var(--good)' : 'var(--bad)' }}>
    <Block c={WORLD} who="w"><div className="big">{t.result}</div></Block>
    <b aria-label={ok ? 'matches' : 'does not match'}>{ok ? '=' : '≠'}</b>
    <div><span>Expected</span><div className="big">{want}</div></div>
  </div>
}

function View({ i, raw }: { i: number; raw: boolean }) {
  const t = turns[i]
  return <div className="ag-trace">
    <div className="ag-turn">
      {i === 0 ? <><Block c={SYSTEM} who="s"><pre>{raw ? msgs[0].raw : SYS}</pre></Block><div style={{ height: 10 }} /><Block c={USER} who="u">{raw ? <pre>{msgs[1].raw}</pre> : <p>{ASK}</p>}</Block></>
        : <><Block c={MODEL} who="m">{raw ? <pre>{rawCall(t)}</pre> : <><p>{t.think}</p>{t.tool && <pre className="cmd">{t.tool === 'edit' ? `edit ${t.args![0][1]}\n${indent(t.args![1][1], '-')}\n${indent(t.args![2][1], '+')}` : t.tool === 'read' ? `read ${t.args![0][1]}` : t.args![0][1]}</pre>}</>}</Block>
          {t.result ? <><div className="ag-hand"><ArrowDown size={16} />The harness {t.did}</div>{t.ns && !raw ? <Compare t={t} /> : <Block c={WORLD} who="w"><pre>{raw ? rawResult(t) : t.result}</pre></Block>}</> : <div className="ag-hand">No tool call, so the harness stops the loop.</div>}</>}
    </div>
    <div className="ag-disk"><h5>On disk: divisors.py</h5><div className="file"><pre>{code(t.disk).split('\n').map((l, k) => <span key={k} className={t.changed?.includes(k) ? 'ch' : ''} style={{ paddingLeft: `calc(12px + ${l.search(/\S/) + 2}ch)`, textIndent: '-2ch' }}>{l.trim()}</span>)}</pre></div><p>{t.note}</p></div>
  </div>
}

const WRONG = 4, LAST = turns.length - 1
export function RepairTrace() {
  const [raw, setRaw] = useState(false), [i, setI] = useState(WRONG)
  const seen = msgs.filter(m => m.turn <= i), n = tokens(seen).toLocaleString('en-US')
  return <Figure title="A wrong edit, and the number that exposed it" illustrative="Scripted run, computed outputs"
    controls={<Toggle label="Show the raw text the model reads" checked={raw} onChange={setRaw} />}
    caption="The run opens at the wrong edit. Go one step further, or back to the start. The bar under Model’s context is everything the model reads on its next call. (Raw text: simplified from DeepSeek-V4’s format.)">
    <div className="ag-cq" onKeyDown={e => { if ((e.target as HTMLElement).tagName === 'INPUT') return; if (e.key === 'ArrowRight') setI(Math.min(i + 1, LAST)); if (e.key === 'ArrowLeft') setI(Math.max(i - 1, 0)) }}>
      <p className="ag-key">Large numbers: what <code>count_divisors(36)</code> returned. It should be 9.</p>
      <div className="ag-track">{turns.map((t, k) => { const I = ICON[t.mark], v = t.ns && countDivisors(36, t.disk); return <button type="button" key={k} aria-label={`Step ${k + 1}: ${t.title}${v ? `, returned ${v}` : ''}`} aria-current={k === i ? 'step' : undefined} onClick={() => setI(k)} style={{ ['--c' as string]: k === 0 ? USER : t.mark === 'edit' || t.mark === 'say' ? MODEL : WORLD, ['--v' as string]: v === 9 ? 'var(--good)' : 'var(--bad)' }}><strong>{v}</strong><b><I size={17} /></b><small>{t.label}</small></button> })}</div>
      <div className="ag-now"><div aria-live="polite"><b>{i + 1}. {turns[i].title}</b><span>{turns[i].text}</span></div>
        <div className="ag-nav"><Button aria-label="Previous step" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={16} /></Button><Button primary={i < LAST} disabled={i === LAST} onClick={() => setI(i + 1)}>Next step<ChevronRight size={16} /></Button></div></div>
      <div className="ag-ctx"><h5>Model’s context <span>about {n} tokens</span></h5>
        <div className="ag-bar" role="img" aria-label={`Context after step ${i + 1}, about ${n} tokens`}>{seen.map((m, k) => <i key={k} className={m.turn === i ? 'now' : ''} style={{ background: m.c, width: `${100 * m.raw.length / ALL}%` }} />)}</div>
        <Legend items={[{ label: 'System', color: SYSTEM }, { label: 'User', color: USER }, { label: 'Written by the model', color: MODEL }, { label: 'Returned by a tool', color: WORLD }]} /></div>
      <View i={i} raw={raw} />
    </div>
  </Figure>
}
