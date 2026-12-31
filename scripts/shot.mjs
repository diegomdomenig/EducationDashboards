// npm run shot -- <lesson-id | /path> [--dark] [--mobile] [--topic llms]
// Screenshots each figure and the page (in slices) into .shots/<id>/, and reports console errors, overflow and unresolved refs.
import { openBrowser } from './browser.mjs'
import { mkdirSync, rmSync } from 'node:fs'
const args = process.argv.slice(2), flag = f => args.includes(f)
const topic = flag('--topic') ? args[args.indexOf('--topic') + 1] : 'llms'
const target = args.find(a => !a.startsWith('--') && a !== topic)
if (!target) { console.error('usage: npm run shot -- <lesson-id> [--dark] [--mobile]'); process.exit(1) }
const path = target.startsWith('/') ? target : `/${topic}/${target}`, base = process.env.BASE ?? 'http://localhost:5199'
const variant = `${flag('--mobile') ? 'mobile' : 'desktop'}-${flag('--dark') ? 'dark' : 'light'}`
const dir = `.shots/${target.replace(/[^\w.-]/g, '_')}/${variant}`
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true })
const browser = await openBrowser()
const page = await browser.newPage({ viewport: flag('--mobile') ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
const errors = []
page.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 400))); page.on('pageerror', e => errors.push(String(e).slice(0, 400)))
await page.addInitScript(t => localStorage.setItem('theme', t), flag('--dark') ? 'dark' : 'light')
await page.goto(base + path, { waitUntil: 'load' })
if (!target.startsWith('/')) await page.waitForSelector('[data-lesson-ready], [data-lesson-error]', { state: 'attached', timeout: 25000 }).catch(() => errors.push('lesson never finished loading'))
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500)
const report = await page.evaluate(() => {
  const out = [], vw = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > vw) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${vw}`)
  for (const f of document.querySelectorAll('.figure')) {
    const r = f.getBoundingClientRect(), t = f.dataset.figure
    const scrolls = e => { for (let p = e.parentElement; p && p !== f; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true }
    const texts = [...f.querySelectorAll('svg text')].filter(e => e.textContent.trim() && getComputedStyle(e).visibility !== 'hidden').map(e => ({ e, b: e.getBoundingClientRect() })).filter(x => x.b.width)
    for (const { e, b } of texts) if (!scrolls(e) && (b.right > r.right || b.left < r.left)) out.push(`[${t}] text leaves the figure: "${e.textContent}"`)
    let n = 0
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i].b, b = texts[j].b; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 5 && n++ < 6) out.push(`[${t}] labels overlap: "${texts[i].e.textContent}" / "${texts[j].e.textContent}"`) }
    for (const { e, b } of texts) { const px = parseFloat(getComputedStyle(e).fontSize) * (b.height ? (e.getScreenCTM()?.a ?? 1) : 1); if (px < 10.5) { out.push(`[${t}] text renders at ${px.toFixed(1)}px: "${e.textContent}"`); break } }
  }
  document.querySelectorAll('[data-missing]').forEach(e => out.push(`undefined term: ${e.dataset.term}`))
  document.querySelectorAll('.katex-error').forEach(e => out.push(`bad math: ${e.textContent}`))
  return out
})
const figs = page.locator('.figure'), n = await figs.count()
for (let i = 0; i < n; i++) { await figs.nth(i).scrollIntoViewIfNeeded(); await page.waitForTimeout(250); await figs.nth(i).screenshot({ path: `${dir}/figure-${i + 1}.png` }) }
await page.evaluate(() => scrollTo(0, 0))
const size = page.viewportSize(), full = await page.evaluate(() => document.documentElement.scrollHeight), slices = Math.min(Math.ceil(full / 1600), 14)
await page.setViewportSize({ width: size.width, height: 1600 })
for (let i = 0; i < slices; i++) { await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), i * 1600); await page.waitForTimeout(120); await page.screenshot({ path: `${dir}/page-${i + 1}.png` }) }
await browser.close()
console.log(`${n} figures, ${slices} page slices in ${dir}`)
console.log([...new Set(errors)].map(e => `ERROR ${e}`).concat(report.map(r => `LAYOUT ${r}`)).join('\n') || 'no problems found')
