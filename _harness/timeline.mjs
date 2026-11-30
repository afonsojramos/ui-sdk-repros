// Prints the main-thread tasks of a saved "open" trace from pointerdown on:
// each task's start (ms after pointerdown), duration, what it ran, and the
// style recalcs and layouts inside it with the frames that forced them.
//   node timeline.mjs <trace.json.gz> [windowMs=400]
import { readFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"

const [file, windowArg = "400"] = process.argv.slice(2)
const events = JSON.parse(gunzipSync(readFileSync(file)).toString()).traceEvents
const mains = events.filter((e) => e.ph === "M" && e.name === "thread_name" && e.args?.name === "CrRendererMain")
const busy = new Map()
for (const e of events) if (e.name === "RunTask" && mains.some((m) => m.pid === e.pid && m.tid === e.tid)) busy.set(`${e.pid}:${e.tid}`, (busy.get(`${e.pid}:${e.tid}`) ?? 0) + e.dur)
const [pid, tid] = [...busy].sort((a, b) => b[1] - a[1])[0][0].split(":").map(Number)
const main = events.filter((e) => e.pid === pid && e.tid === tid && e.ph === "X").sort((a, b) => a.ts - b.ts || b.dur - a.dur)
const down = main.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerdown")
const end = down.ts + Number(windowArg) * 1000
const tasks = main.filter((e) => e.name === "RunTask" && e.ts + e.dur >= down.ts && e.ts < end && e.dur > 300)
for (const t of tasks) {
  const inner = main.filter((e) => e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t)
  const kinds = [...new Set(inner.filter((e) => ["EventDispatch", "FireAnimationFrame", "TimerFire", "RunMicrotasks", "FunctionCall", "ParseHTML", "Paint", "Commit", "UpdateLayoutTree", "Layout", "PrePaint", "Layerize"].includes(e.name)).map((e) => (e.name === "EventDispatch" ? `${e.name}:${e.args?.data?.type}` : e.name)))]
  const sl = inner.filter((e) => e.name === "UpdateLayoutTree" || e.name === "Layout")
  console.log(`+${((t.ts - down.ts) / 1000).toFixed(1).padStart(6)} ms  ${(t.dur / 1000).toFixed(1).padStart(6)} ms  ${kinds.join(", ")}`)
  for (const e of sl) {
    const frames = (e.args?.beginData?.stackTrace ?? []).slice(0, 5).map((f) => `${f.functionName || "(anon)"}${f.url ? "@" + f.url.replace(/^.*\//, "") + ":" + f.lineNumber : ""}`)
    const els = e.args?.elementCount ?? e.args?.beginData?.dirtyObjects ?? ""
    console.log(`           ${e.name === "Layout" ? "layout" : "style "} ${(e.dur / 1000).toFixed(1).padStart(5)} ms ${String(els).padStart(5)}  ${frames.join(" < ") || "(frame)"}`)
  }
}
