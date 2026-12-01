// node check-open.mjs <env-dir> <url>: clicks each Select trigger in <main>, reports whether a
// listbox opens, and counts hydration key misses in the console.
import { join } from "node:path"
import { pathToFileURL } from "node:url"
const [env, url] = process.argv.slice(2)
const { chromium } = await import(pathToFileURL(join(env, "node_modules/playwright/index.mjs")).href)
const browser = await chromium.launch()
const page = await browser.newPage()
const misses = []
page.on("console", (m) => /Hydration key miss/.test(m.text()) && misses.push(m.text().slice(0, 160)))
await page.goto(url, { waitUntil: "load" })
await page.waitForFunction(() => window.__hydrated)
await page.waitForTimeout(300)
const ids = await page.$$eval('main [aria-haspopup="listbox"]', (els) => els.map((e) => e.id))
const out = {}
for (const id of ids) {
  await page.click(`#${id}`)
  await page.waitForTimeout(250)
  out[id] = (await page.$eval(`#${id}`, (e) => e.getAttribute("aria-expanded"))) === "true" ? "opens" : "DOES NOT OPEN"
  await page.keyboard.press("Escape"); await page.waitForTimeout(200)
}
console.log(JSON.stringify({ out, hydrationKeyMisses: misses.length, sample: misses.slice(0, 2) }, null, 1))
await browser.close()
