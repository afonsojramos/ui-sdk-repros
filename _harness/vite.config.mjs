// One config for every reproduction: Solid 2 with the SSR transforms, so the
// client bundle hydrates the HTML that entry-server renders.
// DEV=1 builds the client against Solid's development build, which logs
// "Hydration key miss" warnings. The server build is the same either way.
import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"

const dev = process.env.DEV === "1"

export default defineConfig(({ isSsrBuild }) =>
  dev && !isSsrBuild
    ? {
        plugins: [solid({ ssr: true, dev: true })],
        resolve: { conditions: ["development", "browser", "module", "import", "default"] },
        define: { "process.env.NODE_ENV": '"development"' },
        build: { minify: false, sourcemap: false, modulePreload: false },
      }
    : {
        plugins: [solid({ ssr: true })],
        build: { minify: process.env.MINIFY !== "0", sourcemap: false, modulePreload: false },
      },
)
