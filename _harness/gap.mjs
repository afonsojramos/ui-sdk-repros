// One open with broad trace categories, then lists what runs in the frame
// task after pointerdown, to name work devtools.timeline doesn't show.
//   node gap.mjs <env-dir> <url>
import { join } from "node:path"
import { pathToFileURL } from "node:url"
const [env, url] = process.argv.slice(2)
const { chromium } = await import(pathToFileURL(join(env, "node_modules/playwright/index.mjs")).href)
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()
const cdp = await context.newCDPSession(page)
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
await page.goto(url, { waitUntil: "load" })
await page.waitForFunction(() => window.__hydrated)
await page.waitForTimeout(1500)
const box = await page.locator("#trigger").boundingBox()
await browser.startTracing(page, { categories: ["devtools.timeline", "blink", "cc", "toplevel", "v8", "blink.user_timing", "disabled-by-default-devtools.timeline", "loading", "renderer.scheduler", "blink.animations", "blink_style"] })
await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down(); await page.mouse.up()
await page.waitForTimeout(600)
const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents
const down = ev.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerdown")
const t = ev.filter((e) => e.name === "RunTask" && e.pid === down.pid && e.tid === down.tid && e.ts + e.dur >= down.ts && e.dur > 5000)[1]
const inn = ev.filter((e) => e.pid === down.pid && e.tid === down.tid && e.ph === "X" && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t && e.dur > 200 && e.ts - t.ts < 34000).sort((a, b) => a.ts - b.ts)
console.log("task", (t.dur / 1000).toFixed(1))
for (const e of inn.slice(0, 60)) console.log(((e.ts - t.ts) / 1000).toFixed(1).padStart(6), (e.dur / 1000).toFixed(1).padStart(6), e.name)
await browser.close()
