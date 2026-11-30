# An empty ToastRegion forces style and layout during hydration

`src/App.tsx`: one `ToastRegion` with no toast, on a page of 600 rows. `bindRegion` calls `showPopover()` (forced style) and `trackKeyboard` reads the viewport (forced layout) inside hydration. Already reported in vercel-labs/ui#855 (comment of 23 Nov 2026).

```sh
cd ../_harness
node build.mjs ../toast-region ../_env/beta20 ../toast-region/dist-beta20 && node serve.mjs ../toast-region/dist-beta20/client 4415
node measure.mjs ../_env/beta20 http://127.0.0.1:4415/ load 9
```

Variants: `_env/beta17`, `_env/beta20p` with `?f5` (defer `showPopover()`) and `?f5&f6` (defer it and `trackKeyboard`), and `VITE_REGION=0` (no region). Results: `load.jsonl` (9 interleaved rounds).
