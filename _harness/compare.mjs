// Interleaves variants round by round, so load on the machine spreads evenly:
//   node compare.mjs <mode> <rounds> <out.jsonl> <label>=<env>@<url> ...
// Each round runs every variant once, in an order that rotates each round.
// Env vars (NOTRACE, STACKS) pass through to measure.mjs.
import { execFileSync } from "node:child_process"
import { appendFileSync } from "node:fs"

const [mode, roundsArg, out, ...specs] = process.argv.slice(2)
const variants = specs.map((s) => {
  const [label, rest] = s.split("=")
  const [env, url] = rest.split("@")
  return { label, env, url }
})
for (let round = 0; round < Number(roundsArg); round++) {
  const order = variants.map((_, i) => variants[(i + round) % variants.length])
  for (const v of order) {
    const res = execFileSync("node", [new URL("measure.mjs", import.meta.url).pathname, v.env, v.url, mode, "1"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
    const line = JSON.parse(res.trim().split("\n").at(-1))
    appendFileSync(out, JSON.stringify({ label: v.label, round, mode, ...line.median, by: line.by }) + "\n")
  }
  process.stderr.write(`round ${round + 1} done\n`)
}
