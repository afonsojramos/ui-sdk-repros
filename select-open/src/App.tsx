// The docs' Select demo (Field, FieldLabel, a value, a selected-item
// indicator) with 13 options, on a page with 600 rows so a style recalc
// costs what it does in an app.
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
const rows = Array.from({ length: 600 }, (_, i) => i)
// VITE_ITEM_TO_LABEL=1 builds the variant that passes itemToLabel, so the
// closed list isn't mounted until the trigger is hovered, focused or pressed.
const itemToLabel = import.meta.env.VITE_ITEM_TO_LABEL === "1" ? (value: string) => value : undefined

export default function App() {
  return (
    <>
      <Field>
        <FieldLabel>Category</FieldLabel>
        <Select defaultValue="Option 4" itemToLabel={itemToLabel}>
          <SelectTrigger id="trigger">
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
