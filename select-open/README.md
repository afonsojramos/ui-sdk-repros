# Select opens a list that was mounted hidden on the slower path

`src/App.tsx` is the docs' Select demo (Field, FieldLabel, SelectValue, a selected-item indicator) with 13 options, on a page of 600 rows. On Solid, the closed list mounts hidden at load to learn its label (vercel-labs/ui#1200). Pressing the trigger then opens it with `binding` false in `attach`, so it misses the `entering` path that #1276 added.

Build and serve (see `../README.md` for setup):

```sh
cd ../_harness
node build.mjs ../select-open ../_env/beta20 ../select-open/dist-beta20 && node serve.mjs ../select-open/dist-beta20/client 4402
node build.mjs ../select-open ../_env/beta20p ../select-open/dist-beta20p && node serve.mjs ../select-open/dist-beta20p/client 4403
VITE_ITEM_TO_LABEL=1 node build.mjs ../select-open ../_env/beta20 ../select-open/dist-beta20-itl && node serve.mjs ../select-open/dist-beta20-itl/client 4404
```

Then open `http://127.0.0.1:4402/`, start a Performance recording at 4x CPU, and press **Category**. With `STACKS=1 node measure.mjs ../_env/beta20 http://127.0.0.1:4402/ open 1` the forced passes print by function.

- `fix.patch`: the suggested change against `@ui-sdk/core` at beta.20 (`308522b1`). Core typecheck and unit tests pass (308 files, 5,102 tests). The Playwright specs `select`, `select.a11y`, `select.items`, `popup` (projects `solid`, `solid-ssr`, `react`: 166 passed, 11 skipped) and `popover`, `combobox`, `menu`, `tooltip`, `select`, `presence` (projects `web`, `svelte`, `solid`, `vue`: 946 passed, 21 skipped, 1 failure that passed 5 of 5 on a rerun with and without the patch) pass.
- Results: `open-trace.jsonl` (traced, 9 interleaved rounds), `open-notrace.jsonl` (INP, 11 rounds), `hover-notrace.jsonl` and `press-notrace.jsonl` (9 rounds).
