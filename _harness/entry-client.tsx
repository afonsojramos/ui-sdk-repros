import { hydrate } from "@solidjs/web"
import App from "./App"

performance.mark("hydrate-start")
hydrate(() => <App />, document.getElementById("app")!)
performance.mark("hydrate-end")
;(window as any).__hydrated = true
