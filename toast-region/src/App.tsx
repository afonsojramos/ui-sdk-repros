// The docs' toast setup: one ToastRegion near the root, no toast queued, on a
// page with 600 rows. VITE_REGION=0 builds the same page without the region.
import "@ui-sdk/core/web.css"
import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/solid/toast"
import { For } from "solid-js"

const rows = Array.from({ length: 600 }, (_, i) => i)
const withRegion = import.meta.env.VITE_REGION !== "0"

export default function App() {
  return (
    <>
      <main>
        <For each={rows}>
          {(i) => (
            <div class="row">
              <span class="cell">{i}</span> row <b>{i % 7}</b>
            </div>
          )}
        </For>
      </main>
      {withRegion && (
        <ToastRegion>
          {() => (
            <Toast>
              <ToastTitle />
              <ToastDescription />
              <ToastClose>Close</ToastClose>
            </Toast>
          )}
        </ToastRegion>
      )}
    </>
  )
}
