// The only way scripts here should start a browser: at most SLOTS run at once across all processes, to protect RAM.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const SLOTS = 4, dir = fileURLToPath(new URL('../.shots/slots/', import.meta.url))
const alive = pid => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
function claim() {
  mkdirSync(dir, { recursive: true })
  for (let i = 0; i < SLOTS; i++) {
    const file = `${dir}${i}`
    try { writeFileSync(file, String(process.pid), { flag: 'wx' }); return file } catch {}
    try { const pid = +readFileSync(file, 'utf8'); if (pid && !alive(pid)) unlinkSync(file) } catch {} // owner died; retry next round
  }
}
/** const browser = await openBrowser(); ... await browser.close() */
export async function openBrowser() {
  let slot; while (!(slot = claim())) await new Promise(r => setTimeout(r, 300 + Math.random() * 300))
  const free = () => { try { if (+readFileSync(slot, 'utf8') === process.pid) unlinkSync(slot) } catch {} }
  process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  browser.on('disconnected', free)
  // The agents' dev server has no file watching for new lessons, so ask for the lesson registry afresh on every page.
  const newPage = browser.newPage.bind(browser)
  browser.newPage = async o => {
    const page = await newPage(o)
    await page.route(/\/src\/topics\/index\.ts(\?.*)?$/, r => { const u = new URL(r.request().url()); u.searchParams.set('fresh', Date.now()); return r.continue({ url: u.href }) })
    return page
  }
  return browser
}
