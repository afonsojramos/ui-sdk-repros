// CPU profile of pressing #trigger (4x CPU), self and inclusive time by function.
//   node profile-open.mjs <env-dir> <url> [runs=3]
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const [env, url, runsArg = "3"] = process.argv.slice(2)
const { chromium } = await import(pathToFileURL(join(env, "node_modules/playwright/index.mjs")).href)
const browser = await chromium.launch()
const self = new Map()
const incl = new Map()
const runs = Number(runsArg)
for (let run = 0; run < runs; run++) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  await page.goto(url, { waitUntil: "load" })
  await page.waitForFunction(() => window.__hydrated)
  await page.waitForTimeout(1500)
  const box = await page.locator("#trigger").boundingBox()
  await cdp.send("Profiler.enable")
  await cdp.send("Profiler.setSamplingInterval", { interval: 100 })
  await cdp.send("Profiler.start")
  await page.mouse.move(box.x + 5, box.y + 5)
  await page.mouse.down()
  await page.mouse.up()
  await page.locator('[role="option"]').last().waitFor({ state: "visible" })
  await page.waitForTimeout(500)
  const { profile } = await cdp.send("Profiler.stop")
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  const parent = new Map()
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id)
  const dt = new Map()
  profile.samples.forEach((id, i) => dt.set(id, (dt.get(id) ?? 0) + (profile.timeDeltas[i + 1] ?? 0)))
  const name = (n) => `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.replace(/^.*\//, "")}:${n.callFrame.lineNumber + 1}`
  for (const [id, t] of dt) {
    const n = byId.get(id)
    const k = name(n)
    if (["(idle)", "(program)", "(garbage collector)"].some((s) => k.startsWith(s))) continue
    self.set(k, (self.get(k) ?? 0) + t / 1000 / runs)
    const seen = new Set()
    for (let p = id; p !== undefined; p = parent.get(p)) {
      const kk = name(byId.get(p))
      if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) ?? 0) + t / 1000 / runs) }
    }
  }
  await context.close()
}
await browser.close()
const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(1).padStart(7)}  ${k}`).join("\n")
console.log("== self (ms, mean)\n" + top(self, 25))
console.log("== inclusive (ms, mean)\n" + top(incl, 45))
