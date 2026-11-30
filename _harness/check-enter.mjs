// Behavior check for the patch: presses #trigger and samples the list each
// frame. The enter transition should still run (opacity rises from 0), and
// the first placement must not animate (left/top constant from frame 1),
// even when the content transitions every property.
//   node check-enter.mjs <env-dir> <url> [all]
import { join } from "node:path"
import { pathToFileURL } from "node:url"
const [env, url, all] = process.argv.slice(2)
const { chromium } = await import(pathToFileURL(join(env, "node_modules/playwright/index.mjs")).href)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
await page.goto(url, { waitUntil: "load" })
await page.waitForFunction(() => window.__hydrated)
if (all) await page.addStyleTag({ content: '[data-slot="select-content"] { transition: all 200ms }' })
await page.waitForTimeout(300)
await page.evaluate(() => {
  window.__samples = []
  const sample = () => {
    const el = document.querySelector('[data-slot="select-content"]')
    if (el && !el.hidden) {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      window.__samples.push({ x: Math.round(r.x), y: Math.round(r.y), opacity: +(+s.opacity).toFixed(2), starting: el.hasAttribute("data-starting-style") })
    }
    if (window.__samples.length < 14) requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
})
const box = await page.locator("#trigger").boundingBox()
await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down(); await page.mouse.up()
await page.waitForTimeout(700)
const s = await page.evaluate(() => window.__samples)
const focused = await page.evaluate(() => document.activeElement?.textContent)
console.log(JSON.stringify({ url, all: !!all, positions: [...new Set(s.map((x) => `${x.x},${x.y}`))], opacity: s.map((x) => x.opacity).join(" "), focused }))
await browser.close()
