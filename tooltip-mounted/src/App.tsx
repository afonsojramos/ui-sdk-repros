// 20 icon buttons named by their tooltips (the docs' Tooltip parts), on a
// page with 600 rows. VITE_TOOLTIPS=0 builds the same buttons with an
// aria-label and no tooltip, for the difference.
import "@ui-sdk/core/web.css"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/solid/tooltip"
import { For } from "solid-js"

const buttons = Array.from({ length: 20 }, (_, i) => `Action ${i + 1}`)
const rows = Array.from({ length: 600 }, (_, i) => i)
const withTooltips = import.meta.env.VITE_TOOLTIPS !== "0"
// MEASUREMENT ONLY: VITE_LAZY_TOOLTIP=1, with the patched env, mounts each
// tooltip's content only while it's open, which drops the trigger's name.
;(globalThis as any).__UISDK_LAZY_TOOLTIP = import.meta.env.VITE_LAZY_TOOLTIP === "1"

export default function App() {
  return (
    <>
      <nav>
        <For each={buttons}>
          {(label) =>
            withTooltips ? (
              <Tooltip>
                <TooltipTrigger>★</TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ) : (
              <button type="button" aria-label={label}>★</button>
            )
          }
        </For>
      </nav>
      <main>
        <For each={rows}>
          {(i) => (
            <div class="row">
              <span class="cell">{i}</span> row <b>{i % 7}</b>
            </div>
          )}
        </For>
      </main>
    </>
  )
}
