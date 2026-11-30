// Eight closed Selects with values, the docs' parts (Field, FieldLabel,
// SelectValue, a selected-item indicator), 13 options each, on a page with
// 600 rows. Nothing is opened: the cost is all in hydration.
import "@ui-sdk/core/web.css"
import { Field, FieldLabel } from "@ui-sdk/solid/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select"
import { For } from "solid-js"

const options = Array.from({ length: 13 }, (_, i) => `Option ${i + 1}`)
const fields = Array.from({ length: 8 }, (_, i) => i)
const rows = Array.from({ length: 600 }, (_, i) => i)
// VITE_ITEM_TO_LABEL=1 builds the variant that passes itemToLabel.
const itemToLabel = import.meta.env.VITE_ITEM_TO_LABEL === "1" ? (value: string) => value : undefined

export default function App() {
  return (
    <>
      <For each={fields}>
        {(i) => (
          <Field>
            <FieldLabel>Field {i + 1}</FieldLabel>
            <Select defaultValue={options[(i * 3) % 13]} itemToLabel={itemToLabel}>
              <SelectTrigger id={i === 0 ? "trigger" : undefined}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <For each={options}>
                  {(option) => (
                    <SelectItem value={option}>
                      {option}
                      <SelectItemIndicator>✓</SelectItemIndicator>
                    </SelectItem>
                  )}
                </For>
              </SelectContent>
            </Select>
          </Field>
        )}
      </For>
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
