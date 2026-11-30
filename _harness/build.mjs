// Builds one reproduction against one installed UI SDK version and prerenders
// it: node build.mjs <repro-dir> <env-dir> <out-dir>
// The sources are copied into the env so imports resolve to its node_modules.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const [repro, env, out] = process.argv.slice(2).map((p) => resolve(p))
const here = new URL(".", import.meta.url).pathname
const stage = join(env, "stage")
rmSync(stage, { recursive: true, force: true })
mkdirSync(stage, { recursive: true })
for (const f of ["vite.config.mjs", "entry-client.tsx", "entry-server.tsx"]) cpSync(join(here, f), join(stage, f))
cpSync(join(repro, "src"), stage, { recursive: true })

const { build } = await import(pathToFileURL(join(env, "node_modules/vite/dist/node/index.js")).href)
const common = { root: stage, configFile: join(stage, "vite.config.mjs"), logLevel: "warn" }
await build({ ...common, build: { outDir: join(out, "client"), emptyOutDir: true, manifest: true, rollupOptions: { input: join(stage, "entry-client.tsx") } } })
await build({ ...common, build: { outDir: join(stage, "server"), emptyOutDir: true, ssr: join(stage, "entry-server.tsx") } })

const manifest = JSON.parse(readFileSync(join(out, "client/.vite/manifest.json"), "utf8"))
const entry = manifest["entry-client.tsx"]
const css = (entry.css ?? []).map((href) => `<link rel="stylesheet" href="/${href}">`).join("")
const style = (() => { try { return readFileSync(join(repro, "src/page.css"), "utf8") } catch { return "" } })()
const { render } = await import(pathToFileURL(join(stage, "server/entry-server.js")).href)
const { html, head } = render()
writeFileSync(
  join(out, "client/index.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>repro</title>${head}${css}<style>${style}</style></head><body><div id="app">${html}</div><script type="module" src="/${entry.file}"></script></body></html>`
)
console.log(`built ${out}/client/index.html`)
