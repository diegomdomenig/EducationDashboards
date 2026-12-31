// npm run check [-- <lesson-id> ...] [--topic llms]   Mechanical checks for lessons: types, refs, structure, banned phrasing.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { compile } from '@mdx-js/mdx'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
const args = process.argv.slice(2), ti = args.indexOf('--topic'), topic = ti >= 0 ? args[ti + 1] : 'llms'
const only = args.filter((a, i) => !a.startsWith('--') && i !== ti + 1 || (ti < 0 && !a.startsWith('--')))
const root = fileURLToPath(new URL('..', import.meta.url)), importFile = f => import(pathToFileURL(f).href), dir = `${root}src/topics/${topic}/lessons`
const { default: sections } = await importFile(`${root}src/topics/${topic}/curriculum.ts`)
const order = sections.flatMap(s => s.lessons.map(l => l.id))
const types = new Promise(r => execFile(process.execPath, [`${root}node_modules/typescript/bin/tsc`, '--noEmit', '--pretty', 'false'], { cwd: root }, (_, out) => r(out.split(/\r?\n/).filter(l => /error TS/.test(l)))))
const load = async (id, f) => { try { return (await importFile(`${dir}/${id}/${f}.ts`)).default } catch (e) { return existsSync(`${dir}/${id}/${f}.ts`) ? { __error: e.message } : null } }
const terms = Object.fromEntries(await Promise.all(order.map(async id => [id, await load(id, 'terms')])))
const definedBy = {}
order.forEach((id, i) => { for (const k of Object.keys(terms[id] ?? {})) if (k !== '__error') (definedBy[k] ??= []).push(i) })
const BANNED = /\b(delve|crucial(ly)?|simply|revolutionary|magic(al)?|fascinating|secret sauce|at its (heart|core)|it'?s worth noting|worth noting|imagine|let'?s|dive in(to)?|game.?changer|powerful|elegant(ly)?|beautiful(ly)?|remarkabl[ey]|notably|in essence|think of (it|this|them) as|under the hood|tapestry|landscape of|unlock(s|ed)?|leverag(e|es|ing)|seamless(ly)?)\b/gi
let bad = 0
const tsErrors = await types
for (const id of only.length ? only : order) {
  const out = [], file = `${dir}/${id}/index.mdx`, i = order.indexOf(id)
  if (i < 0) out.push('not in curriculum.ts')
  if (!existsSync(file)) { if (only.length) { console.log(`${id}: no index.mdx`); bad++ } else console.log(`${id}: not written yet`); continue }
  const src = readFileSync(file, 'utf8')
  try { await compile(src, { remarkPlugins: [remarkGfm, remarkMath] }) } catch (e) { out.push(`ERROR mdx: ${e.message}`) }
  out.push(...tsErrors.filter(l => l.includes(`lessons/${id}/`)).map(l => `ERROR ${l}`))
  const tsx = existsSync(`${dir}/${id}/figures`) ? readdirSync(`${dir}/${id}/figures`).filter(f => f.endsWith('.tsx')).map(f => readFileSync(`${dir}/${id}/figures/${f}`, 'utf8')).join('\n') : ''
  for (const [, k] of (src + tsx).matchAll(/<Term id="([^"]+)"/g)) { const at = definedBy[k]; if (!at) out.push(`ERROR term "${k}" is not defined in any terms.ts`); else if (at[0] > i) out.push(`ERROR term "${k}" is first defined later, in ${order[at[0]]}`) }
  for (const k of Object.keys(terms[id] ?? {})) { if (k === '__error') out.push(`ERROR terms.ts: ${terms[id][k]}`); else { if (definedBy[k][0] < i) out.push(`ERROR term "${k}" already defined in ${order[definedBy[k][0]]}; reference it instead`); if (!(src + tsx).includes(`id="${k}"`)) out.push(`WARN term "${k}" defined but never used here`) } }
  for (const [, k] of (src + tsx).matchAll(/<LessonLink id="([^"]+)"/g)) if (!order.includes(k)) out.push(`ERROR LessonLink to unknown lesson "${k}"`)
  const qs = await load(id, 'questions'); if (!Array.isArray(qs)) out.push(`ERROR questions.ts missing or broken ${qs?.__error ?? ''}`); else if (qs.length < 4 || qs.length > 8) out.push(`WARN ${qs.length} questions; aim for 4 to 8`)
  if (!/<Sources/.test(src)) out.push('ERROR no <Sources>')
  if (/^\$\$.+\$\$\s*$/m.test(src)) out.push('ERROR display math must have $$ on its own lines')
  const prose = src.replace(/^import .*$/gm, '').replace(/<Sources[\s\S]*?\/>/g, '').replace(/```[\s\S]*?```/g, '').replace(/\$\$[\s\S]*?\$\$/g, '').replace(/<[^>]+>/g, ' ')
  const words = prose.split(/\s+/).filter(Boolean).length, figs = (tsx.match(/<Figure\b/g) ?? []).length
  if (figs < 3) out.push(`WARN only ${figs} figures`)
  const strings = prose + '\n' + (tsx.match(/(["'`])(?:(?!\1).){40,}\1/g) ?? []).join('\n')
  for (const m of new Set([...strings.matchAll(BANNED)].map(m => m[0].toLowerCase()))) out.push(`WARN phrasing: "${m}"`)
  const dashes = (strings.match(/—/g) ?? []).length; if (dashes > 2) out.push(`WARN ${dashes} em dashes`)
  if (/#[0-9a-f]{6}\b/i.test(tsx)) out.push('WARN hard-coded hex color in figures; use CSS variables or useColors()')
  if (/Math\.random/.test(tsx)) out.push('WARN Math.random in figures; use rng(seed)')
  if (out.some(o => o.startsWith('ERROR'))) bad++
  console.log(`${id}: ${words} words, ${figs} figures${out.length ? '\n  ' + out.join('\n  ') : ', clean'}`)
}
const shared = tsErrors.filter(l => !/lessons\//.test(l)); if (shared.length) { bad++; console.log('shared code:\n  ' + shared.join('\n  ')) }
process.exitCode = bad ? 1 : 0
