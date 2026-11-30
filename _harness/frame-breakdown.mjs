// Splits the first two main-thread tasks from pointerdown (the handler and the
// frame that paints the open list) into their direct children, by name.
//   node frame-breakdown.mjs <trace.json.gz>...
import { readFileSync } from "node:fs"
import { gunzipSync } from "node:zlib"
for (const file of process.argv.slice(2)) {
  const events = JSON.parse(gunzipSync(readFileSync(file)).toString()).traceEvents
  const mains = events.filter((e) => e.ph === "M" && e.name === "thread_name" && e.args?.name === "CrRendererMain")
  const busy = new Map()
  for (const e of events) if (e.name === "RunTask" && mains.some((m) => m.pid === e.pid && m.tid === e.tid)) busy.set(`${e.pid}:${e.tid}`, (busy.get(`${e.pid}:${e.tid}`) ?? 0) + e.dur)
  const [pid, tid] = [...busy].sort((a, b) => b[1] - a[1])[0][0].split(":").map(Number)
  const main = events.filter((e) => e.pid === pid && e.tid === tid && e.ph === "X").sort((a, b) => a.ts - b.ts || b.dur - a.dur)
  const down = main.find((e) => e.name === "EventDispatch" && e.args?.data?.type === "pointerdown")
  const tasks = main.filter((e) => e.name === "RunTask" && e.ts + e.dur >= down.ts && e.dur > 5000).slice(0, 2)
  const label = (e) => e.name === "EventDispatch" ? `Event:${e.args?.data?.type}` : e.name === "FunctionCall" ? `FunctionCall` : e.name
  const parts = tasks.map((t) => {
    const kids = main.filter((e) => e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur)
    // Direct children only: events not inside another child.
    const direct = kids.filter((e) => !kids.some((o) => o !== e && o.ts <= e.ts && o.ts + o.dur >= e.ts + e.dur && o.dur > e.dur))
    const by = {}
    for (const e of direct) by[label(e)] = (by[label(e)] ?? 0) + e.dur / 1000
    return { taskMs: +(t.dur / 1000).toFixed(1), parts: Object.fromEntries(Object.entries(by).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +v.toFixed(1)])) }
  })
  console.log(file.replace(/^.*\//, ""), JSON.stringify(parts))
}
