# Tooltip content is always mounted

`src/App.tsx`: 20 icon buttons named by their tooltips, on a page of 600 rows. Each tooltip's content is in the page while closed (`present: () => true`). Already proposed in vercel-labs/ui#1479 and #1079.

```sh
cd ../_harness
node build.mjs ../tooltip-mounted ../_env/beta20 ../tooltip-mounted/dist-beta20 && node serve.mjs ../tooltip-mounted/dist-beta20/client 4419
node measure.mjs ../_env/beta20 http://127.0.0.1:4419/ load 9
```

Variants: `_env/beta17`; `VITE_LAZY_TOOLTIP=1` with `_env/beta20p` (content only while open; measurement only, since it drops the trigger's name); `VITE_TOOLTIPS=0` (plain buttons with `aria-label`). Results: `load.jsonl` (9 interleaved rounds).
