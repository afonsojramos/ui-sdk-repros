// One config for every reproduction: Solid 2 with the SSR transforms, so the
// client bundle hydrates the HTML that entry-server renders.
import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [solid({ ssr: true })],
  build: { minify: process.env.MINIFY !== "0", sourcemap: false, modulePreload: false },
})
