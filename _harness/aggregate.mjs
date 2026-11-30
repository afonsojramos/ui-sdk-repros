// Median [p25-p75] per variant and metric: node aggregate.mjs <file.jsonl> [metrics,...]
import { readFileSync } from "node:fs"
const [file, metricsArg] = process.argv.slice(2)
const rows = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l))
const q = (xs, p) => { const s = [...xs].sort((a, b) => a - b); const i = (s.length - 1) * p; const lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo) }
const labels = [...new Set(rows.map((r) => r.label))]
const metrics = metricsArg ? metricsArg.split(",") : Object.keys(rows[0]).filter((k) => typeof rows[0][k] === "number" && k !== "round")
console.log(["variant", "n", ...metrics].join(" | "))
for (const l of labels) {
  const rs = rows.filter((r) => r.label === l)
  console.log([l, rs.length, ...metrics.map((m) => { const xs = rs.map((r) => r[m]).filter((x) => typeof x === "number"); return xs.length ? `${q(xs, 0.5).toFixed(1)} [${q(xs, 0.25).toFixed(1)}–${q(xs, 0.75).toFixed(1)}]` : "-" })].join(" | "))
}
