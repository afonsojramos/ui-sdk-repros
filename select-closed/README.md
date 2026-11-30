# Closed Selects mount their lists at load (Solid)

`src/App.tsx`: eight closed Selects with values, the docs' parts, 13 options each, on a page of 600 rows. Nothing is opened. Shows vercel-labs/ui#1200 (hidden lists, 232 nodes) and the selected indicator's forced style recalc during hydration (#853).

```sh
cd ../_harness
node build.mjs ../select-closed ../_env/beta20 ../select-closed/dist-beta20 && node serve.mjs ../select-closed/dist-beta20/client 4411
node measure.mjs ../_env/beta20 http://127.0.0.1:4411/ load 9
```

Variants: `_env/beta17`, `_env/beta20p` with `?f4` (indicator skips its enter step inside a hidden list), and `VITE_ITEM_TO_LABEL=1` (no list mounts). Results: `load.jsonl` (9 interleaved rounds).
