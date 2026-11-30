// Measures a built reproduction in Chromium at 4x CPU throttling.
//
//   node measure.mjs <env-dir> <url> <mode> [runs=9] [--save=<dir>]
//
// mode "load": the task that runs hydrate(). Reports its duration, the style
//   recalcs (UpdateLayoutTree) and layouts inside it, the forced ones by the
//   function that forced them, and DOM nodes once the page settles.
// mode "open": presses #trigger with the mouse (move, down, up, as a person
//   does) and reports INP, the style recalcs and layouts in the pointerdown
//   handler, and when focus lands in the list.
// mode "hover-open": moves the mouse onto #trigger, waits 500 ms, then presses.
// mode "toast": loads the page; reports like "load".
import { mkdirSync, writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const [env, url, mode, runsArg = "9", ...rest] = process.argv.slice(2)
const save = rest.find((a) => a.startsWith("--save="))?.slice(7)
const { chromium } = await import(pathToFileURL(join(env, "node_modules/playwright/index.mjs")).href)

const categories = [
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  // Stacks name what forced each style recalc, but slow every recalc down,
  // so timing runs leave them out (STACKS=1 turns them on).
  ...(process.env.STACKS === "1" ? ["disabled-by-default-devtools.timeline.stack"] : []),
  "blink.user_timing",
  "v8.execute",
]

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

function mainThread(events, pageUrl) {
  const mains = events.filter((e) => e.ph === "M" && e.name === "thread_name" && e.args?.name === "CrRendererMain")
  // The renderer whose main thread ran the page's own user-timing marks or most tasks.
  const busy = new Map()
  for (const e of events) {
    if (e.name === "RunTask" && mains.some((m) => m.pid === e.pid && m.tid === e.tid)) {
      const k = `${e.pid}:${e.tid}`
      busy.set(k, (busy.get(k) ?? 0) + e.dur)
    }
  }
  const [pid, tid] = [...busy].sort((a, b) => b[1] - a[1])[0][0].split(":").map(Number)
  return events.filter((e) => e.pid === pid && e.tid === tid).sort((a, b) => a.ts - b.ts || (b.dur ?? 0) - (a.dur ?? 0))
}

const JS = new Set(["FunctionCall", "EvaluateScript", "v8.evaluateModule", "RunMicrotasks", "V8.Execute", "TimerFire", "EventDispatch", "FireAnimationFrame", "BlinkScheduler_PerformMicrotaskCheckpoint"])

// Style and layout inside [start, end), split into forced (inside JS) and not,
// with the top stack frame that forced each one.
function styleLayout(main, start, end) {
  const xs = main.filter((e) => e.ph === "X" && e.ts >= start && e.ts < end)
  const stack = []
  const out = { styles: 0, styleMs: 0, layouts: 0, layoutMs: 0, forcedStyles: 0, forcedLayouts: 0, forcedMs: 0, by: {} }
  for (const e of xs) {
    while (stack.length && stack.at(-1).ts + stack.at(-1).dur <= e.ts) stack.pop()
    if (e.name === "UpdateLayoutTree" || e.name === "Layout") {
      const isStyle = e.name === "UpdateLayoutTree"
      out[isStyle ? "styles" : "layouts"]++
      out[isStyle ? "styleMs" : "layoutMs"] += e.dur / 1000
      if (stack.some((a) => JS.has(a.name))) {
        out[isStyle ? "forcedStyles" : "forcedLayouts"]++
        out.forcedMs += e.dur / 1000
        const frames = e.args?.beginData?.stackTrace ?? e.args?.data?.stackTrace ?? []
        const top = frames.slice(0, 3).map((f) => f.functionName || "(anon)").join(" < ")
        const k = `${isStyle ? "style" : "layout"}: ${top || "?"}`
        out.by[k] = (out.by[k] ?? 0) + 1
      }
    }
    stack.push(e)
  }
  for (const k of ["styleMs", "layoutMs", "forcedMs"]) out[k] = +out[k].toFixed(1)
  return out
}

const browser = await chromium.launch()
const results = []
for (let run = 0; run < Number(runsArg); run++) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  await page.addInitScript(() => {
    const w = window
    w.__events = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.interactionId) w.__events.push({ name: e.name, duration: e.duration, id: e.interactionId, start: e.startTime })
    }).observe({ type: "event", durationThreshold: 16, buffered: true })
    document.addEventListener("pointerdown", (e) => (w.__down = e.timeStamp), true)
    document.addEventListener("focusin", (e) => {
      const t = e.target
      if (w.__down !== undefined && w.__focusIn === undefined && t.closest?.('[data-slot$="-content"], [role="listbox"]')) w.__focusIn = performance.now()
    }, true)
  })
  let r
  if (mode === "load" || mode === "toast") {
    await browser.startTracing(page, { categories })
    await page.goto(url, { waitUntil: "load" })
    await page.waitForFunction(() => window.__hydrated)
    await page.waitForTimeout(1500)
    const buf = await browser.stopTracing()
    const events = JSON.parse(buf.toString()).traceEvents
    if (save) { mkdirSync(save, { recursive: true }); writeFileSync(`${save}/${mode}-${run}.json.gz`, gzipSync(buf)) }
    const main = mainThread(events)
    const mark = main.find((e) => e.name === "hydrate-start") ?? events.find((e) => e.name === "hydrate-start")
    const task = main.find((e) => e.name === "RunTask" && e.ts <= mark.ts && e.ts + e.dur >= mark.ts)
    const sl = styleLayout(main, task.ts, task.ts + task.dur)
    const dom = await page.evaluate(() => {
      let n = 0
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ALL)
      while (walker.nextNode()) n++
      const hidden = [...document.querySelectorAll('[data-slot="select-content"], [data-slot="tooltip-content"]')]
      let inHidden = 0
      for (const el of hidden) { const w = document.createTreeWalker(el, NodeFilter.SHOW_ALL); inHidden++; while (w.nextNode()) inHidden++ }
      return { nodes: n, elements: document.getElementsByTagName("*").length, closedContentNodes: inHidden, closedContents: hidden.length }
    })
    // Long tasks after load, for TBT-like totals.
    const tasks = main.filter((e) => e.name === "RunTask" && e.ts >= task.ts && e.dur > 50_000)
    // From hydrate() to the end of its task: hydration, its effects and microtasks, without evaluating the bundle.
    const fromMark = styleLayout(main, mark.ts, task.ts + task.dur)
    r = { run, hydrateMs: +((task.ts + task.dur - mark.ts) / 1000).toFixed(1), hydrateForcedMs: fromMark.forcedMs, hydrateTaskMs: +(task.dur / 1000).toFixed(1), tbtFromHydration: +tasks.reduce((s, t) => s + (t.dur / 1000 - 50), 0).toFixed(1), ...sl, ...dom }
  } else {
    await page.goto(url, { waitUntil: "load" })
    await page.waitForFunction(() => window.__hydrated)
    await page.waitForTimeout(1500)
    const box = await page.locator("#trigger").boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    if (mode === "hover-open") { await page.mouse.move(x, y); await page.waitForTimeout(500) }
    // NOTRACE=1: INP and focus timing without any tracing overhead.
    const trace = process.env.NOTRACE !== "1"
    if (trace) await browser.startTracing(page, { categories })
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.up()
    await page.locator('[role="option"]').last().waitFor({ state: "visible" })
    await page.waitForTimeout(800)
    if (!trace) {
      const p = await page.evaluate(() => ({ events: window.__events, down: window.__down, focusIn: window.__focusIn }))
      r = { run, inp: Math.max(0, ...p.events.map((e) => e.duration)), focusLandsMs: p.focusIn !== undefined ? +(p.focusIn - p.down).toFixed(1) : null }
      results.push(r)
      console.error(JSON.stringify(r))
      await context.close()
      continue
    }
    const buf = await browser.stopTracing()
    if (save) { mkdirSync(save, { recursive: true }); writeFileSync(`${save}/${mode}-${run}.json.gz`, gzipSync(buf)) }
    const events = JSON.parse(buf.toString()).traceEvents
    const main = mainThread(events)
    const down = main.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerdown")
    const sl = styleLayout(main, down.ts, down.ts + down.dur)
    // Everything from pointerdown until focus is in the list and the frame after it.
    const page_ = await page.evaluate(() => ({ events: window.__events, down: window.__down, focusIn: window.__focusIn, focused: document.activeElement?.getAttribute("role") ?? document.activeElement?.tagName }))
    const inp = Math.max(0, ...page_.events.map((e) => e.duration))
    const later = main.filter((e) => e.name === "FireAnimationFrame" && e.ts > down.ts && e.ts < down.ts + 400_000)
    const afterOpen = styleLayout(main, down.ts + down.dur, down.ts + 400_000)
    r = {
      run,
      inp,
      pointerdownMs: +(down.dur / 1000).toFixed(1),
      ...Object.fromEntries(Object.entries(sl).map(([k, v]) => [`down_${k}`, v])),
      after_styles: afterOpen.styles,
      after_layouts: afterOpen.layouts,
      focusLandsMs: page_.focusIn !== undefined ? +(page_.focusIn - page_.down).toFixed(1) : null,
      focused: page_.focused,
      rafs: later.length,
    }
  }
  results.push(r)
  console.error(JSON.stringify(r))
  await context.close()
}
await browser.close()
const numeric = Object.keys(results[0]).filter((k) => typeof results[0][k] === "number" && k !== "run")
const summary = Object.fromEntries(numeric.map((k) => [k, +median(results.map((r) => r[k] ?? 0)).toFixed(1)]))
console.log(JSON.stringify({ url, mode, runs: results.length, median: summary, by: results[0].by ?? results[0].down_by }))
