// Hover, press #trigger, and aggregate every trace event (broad categories)
// in the first frame task after pointerdown by name, to name unattributed time.
//   node gap2.mjs <env-dir> <url>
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
await page.mouse.move(box.x + 5, box.y + 5)
await page.waitForTimeout(500)
await browser.startTracing(page, { categories: ["devtools.timeline", "blink", "cc", "toplevel", "v8", "disabled-by-default-devtools.timeline", "blink_style", "disabled-by-default-blink.debug.layout", "blink.animations", "renderer.scheduler", "disabled-by-default-v8.gc", "v8.execute"] })
await page.mouse.down(); await page.mouse.up()
await page.waitForTimeout(600)
const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents
const down = ev.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerdown")
const t = ev.filter((e) => e.name === "RunTask" && e.pid === down.pid && e.tid === down.tid && e.ts + e.dur >= down.ts && e.dur > 5000)[1]
const inn = ev.filter((e) => e.pid === down.pid && e.tid === down.tid && e.ph === "X" && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t)
const animate = inn.find((e) => e.name === "PageAnimator::serviceScriptedAnimations")
console.log("frame task", (t.dur / 1000).toFixed(1), "ms; animate starts at", animate ? ((animate.ts - t.ts) / 1000).toFixed(1) : "-")
const before = inn.filter((e) => !animate || e.ts < animate.ts)
const by = {}
for (const e of before) by[e.name] = (by[e.name] ?? 0) + e.dur / 1000
console.log(Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${v.toFixed(1).padStart(6)} ${k}`).join("\n"))
await browser.close()
