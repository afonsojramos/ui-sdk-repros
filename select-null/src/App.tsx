// App-style wrappers around UI SDK's Select, server-rendered and hydrated.
import "@ui-sdk/core/web.css"
import {
  Select as RootPart,
  SelectContent as ContentPart,
  SelectItem as ItemPart,
  SelectTrigger as TriggerPart,
  SelectValue as ValuePart,
} from "@ui-sdk/solid/select"
import { createContext, createSignal, For, omit, untrack, useContext, type ComponentProps } from "solid-js"

const Ctx = createContext<() => boolean>(() => false)

function Select(props: ComponentProps<typeof RootPart>) {
  const [chosen, setChosen] = createSignal<unknown>(untrack(() => props.defaultValue))
  const empty = () => (props.value !== undefined ? props.value : chosen()) === ""
  return (
    <Ctx value={empty}>
      <RootPart {...props} onValueChange={(v: unknown, d: unknown) => { setChosen(v); (props.onValueChange as any)?.(v, d) }} />
    </Ctx>
  )
}
function SelectTrigger(props: ComponentProps<typeof TriggerPart> & { id: string }) {
  const empty = useContext(Ctx)
  return (
    <TriggerPart
      {...omit(props, "children", "class")}
      id={props.id}
      aria-labelledby={undefined}
      data-size="default"
      class={(state: unknown) => ["trigger", empty() && "muted"].filter(Boolean).join(" ")}
    >
      {props.children}
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
    </TriggerPart>
  )
}
function SelectValueGetter(props: { displayValue: unknown; extra?: string }) {
  return <ValuePart class={["value", props.extra].filter(Boolean).join(" ")}>{props.displayValue as any}</ValuePart>
}
function SelectValueStatic(props: { displayValue: unknown }) {
  return <ValuePart class="value">{props.displayValue as any}</ValuePart>
}
function SelectValue(props: { displayValue: unknown }) {
  return <ValuePart class={() => "value"}>{props.displayValue as any}</ValuePart>
}

const options = ["Apple", "Banana", "Cherry"]
type V = { root: boolean; trigger: "app" | "plain" | "nosvg" | "noclass"; value: "app" | "plain" | "static" | "getter" }
function One(props: { id: string; initial: string | null; v: V }) {
  const [value, setValue] = createSignal<string | null>(props.initial)
  const R: any = props.v.root ? Select : RootPart
  const trig = () => {
    const children = props.v.value === "app" ? <SelectValue displayValue={value() ?? "Pick a fruit"} /> : props.v.value === "getter" ? <SelectValueGetter displayValue={value() ?? "Pick a fruit"} /> : props.v.value === "static" ? <SelectValueStatic displayValue={value() ?? "Pick a fruit"} /> : <ValuePart>{value() ?? "Pick a fruit"}</ValuePart>
    if (props.v.trigger === "app") return <SelectTrigger id={props.id} aria-label={props.id}>{children}</SelectTrigger>
    if (props.v.trigger === "nosvg") return <TriggerPart {...omit({ id: props.id, "aria-label": props.id } as any, "class")} class={() => "trigger"}>{children}</TriggerPart>
    if (props.v.trigger === "noclass") return <TriggerPart {...omit({ id: props.id, "aria-label": props.id } as any, "class")}>{children}<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg></TriggerPart>
    return <TriggerPart id={props.id} aria-label={props.id}>{children}</TriggerPart>
  }
  return (
    <R value={value()} onValueChange={(n: string | null) => n && setValue(n)}>
      {trig()}
      <ContentPart>
        <For each={options}>{(o) => <ItemPart value={o}>{o}</ItemPart>}</For>
      </ContentPart>
    </R>
  )
}
const variants: [string, V][] = [
  ["all-app", { root: true, trigger: "app", value: "app" }],
  ["plain-root", { root: false, trigger: "app", value: "app" }],
  ["plain-trigger", { root: true, trigger: "plain", value: "app" }],
  ["plain-value", { root: true, trigger: "app", value: "plain" }],
  ["nosvg", { root: true, trigger: "nosvg", value: "app" }],
  ["noclass", { root: true, trigger: "noclass", value: "app" }],
  ["all-plain", { root: false, trigger: "plain", value: "plain" }],
  ["static-value-class", { root: true, trigger: "app", value: "static" }],
  ["getter-value-class", { root: true, trigger: "app", value: "getter" }],
]

export default function App() {
  return (
    <main style="display:flex;gap:16px;padding:16px">
      <For each={variants}>{([id, v]) => <One id={id} initial={null} v={v} />}</For>
    </main>
  )
}
