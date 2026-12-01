// One server-rendered Select whose value starts at null, with its root behind a
// wrapper. Build with VITE_CASE=omit or VITE_CASE=spread (default omit):
//   omit:   <RootPart {...omit(props, "onValueChange")} onValueChange={...} />
//   spread: <RootPart {...props} onValueChange={...} />
import "@ui-sdk/core/web.css"
import {
  Select as RootPart,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select"
import { createSignal, For, omit } from "solid-js"

const useOmit = (import.meta.env.VITE_CASE ?? "omit") === "omit"

function Select(props: any) {
  const onValueChange = (value: unknown, details: unknown) => props.onValueChange?.(value, details)
  return useOmit
    ? <RootPart {...omit(props, "onValueChange")} onValueChange={onValueChange} />
    : <RootPart {...props} onValueChange={onValueChange} />
}

export default function App() {
  const [value, setValue] = createSignal<string | null>(null)
  return (
    <main style="padding:16px">
      <Select value={value()} onValueChange={(next: string | null) => setValue(next)}>
        <SelectTrigger id="fruit" aria-label="Fruit">
          <SelectValue>{value() ?? "Pick a fruit"}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          <For each={["Apple", "Banana", "Cherry"]}>{(o) => <SelectItem value={o}>{o}</SelectItem>}</For>
        </SelectContent>
      </Select>
    </main>
  )
}
