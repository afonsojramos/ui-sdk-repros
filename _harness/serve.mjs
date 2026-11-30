// Serves a built reproduction: node serve.mjs <out-dir>/client [port]
import { createReadStream, existsSync, statSync } from "node:fs"
import { createServer } from "node:http"
import { extname, join, normalize } from "node:path"

const [root, port = "4391"] = process.argv.slice(2)
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "")
  let file = join(root, path)
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, "index.html")
  res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" })
  createReadStream(file).pipe(res)
})
server.listen(Number(port), "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`))
export { server }
