# UI SDK performance reproductions

Minimal Solid 2 SSR apps, each built against `@ui-sdk/solid` and `@ui-sdk/core` 0.1.0-beta.17 and 0.1.0-beta.20 (0.1.0-beta.23 for `select-root-omit/`). Each app is prerendered with `renderToString` and hydrated with `hydrate()`. UI SDK has no official reproduction template or StackBlitz starter, so the setup follows its playground's Solid SSR fixtures (`apps/playground/src/ssr/solid.ts`).

| Folder | What it shows |
| --- | --- |
| `select-open/` | Opening a Select whose list was mounted hidden at load. Also the source patch, `fix.patch`. |
| `select-closed/` | Eight closed Selects with values: hidden lists and the indicator's forced style recalc during hydration. |
| `toast-region/` | An empty `ToastRegion`: `showPopover()` and a viewport read during hydration. |
| `tooltip-mounted/` | 20 tooltips whose content is always mounted. |
| `select-null/` | A beta.20 regression: an SSR Select with a null value never hydrates. See its README. |
| `select-root-omit/` | A beta.23 regression: a Select root whose props come through `omit()` never hydrates. See its README. |

## Layout

- `_env/beta17`, `_env/beta20`, `_env/beta23`: one npm install per UI SDK version (Solid 2.0.4, `@solidjs/web` 2.0.4, `@solidjs/vite-plugin` 3.0.1, Vite 8.4.0, Playwright 1.65.1).
- `_env/beta20p`: beta.20 with experimental patches in `@ui-sdk/core/dist`, each behind a URL flag so one build serves every variant. `_harness/experiment-flags.diff` is the full diff. The flags:
  - `?f1`: content that was hidden before it opens takes the `entering` path (the source fix in `select-open/fix.patch`).
  - `?f2`: `contentOf` reads `isHidden` only when an element child needs it (also in `fix.patch`).
  - `?f3`: initial focus after a pointer open waits for `rAF` + `setTimeout` (rejected, see the issue draft).
  - `?f4`: a selected `SelectItemIndicator` inside a `[hidden]` list skips `animateEntering`.
  - `?f5`: `bindRegion` calls `showPopover()` only once the region has a toast. `?f6`: the same for `trackKeyboard`.
  - `globalThis.__UISDK_LAZY_TOOLTIP`, set by building `tooltip-mounted` with `VITE_LAZY_TOOLTIP=1`: tooltip content mounts only while open. Measurement only: it removes the trigger's accessible name.
- `_harness/`: the shared Vite config, entries, build, server and measurement scripts. `DEV=1` builds the client against Solid's development build, which logs hydration key misses. `check-open.mjs` clicks each Select trigger and counts the misses.

## Build and run one reproduction

```sh
(cd _env/beta20 && npm install)        # once per env, from the repository root
cd _harness
node build.mjs ../select-open ../_env/beta20 ../select-open/dist-beta20
node serve.mjs ../select-open/dist-beta20/client 4402   # http://127.0.0.1:4402/
```

`MINIFY=0` keeps function names for traces. Build-time variants: `VITE_ITEM_TO_LABEL=1` (`select-open`, `select-closed`), `VITE_REGION=0` (`toast-region`), `VITE_TOOLTIPS=0` and `VITE_LAZY_TOOLTIP=1` (`tooltip-mounted`).

## Measure

All numbers come from Chromium (Chrome Headless Shell 159.0.8154.6, Playwright 1.65.1) at 4x CPU throttling, viewport 1280x800, macOS arm64.

```sh
# One variant: mode is load, open (move, press, release), or hover-open (hover 500 ms first).
node measure.mjs ../_env/beta20 http://127.0.0.1:4402/ open 9
# Several variants, interleaved round by round, then medians [p25-p75].
node compare.mjs open 9 out.jsonl "b20=../_env/beta20@http://127.0.0.1:4402/" "f1=../_env/beta20p@http://127.0.0.1:4403/?f1"
node aggregate.mjs out.jsonl inp,down_forcedStyles,down_forcedLayouts
```

- `NOTRACE=1` measures INP without tracing. `STACKS=1` adds `disabled-by-default-devtools.timeline.stack`, which names what forced each recalc but slows every recalc.
- `load` reports `hydrateMs` (from the `hydrate-start` mark to the end of its task, so bundle evaluation is excluded), forced style recalcs and layouts inside that task, and DOM nodes.
- `timeline.mjs`, `frame-breakdown.mjs`, `profile-open.mjs`, `profile-load.mjs`, `gap.mjs` and `gap2.mjs` are the analysis scripts used for attribution. `check-enter.mjs` checks the enter animation and first placement.
- `servers.sh start <repro>` starts one server per built variant and records PIDs in `_harness/.pids`. `servers.sh stop` stops them by PID.

## Results and caveats

Raw results are in each folder's `*.jsonl`. The machine ran other heavy work during every session (load average 17 to 52), so wall-clock differences under about 30 ms are within noise. Counts of forced style recalcs, layouts and DOM nodes did not vary between runs.
