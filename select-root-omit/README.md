# A Select root behind omit() never hydrates (beta.23)

`src/App.tsx` server-renders one Select whose value starts at `null` and hydrates it. Its root goes through a wrapper:

- `VITE_CASE=omit` (default): `<Select {...omit(props, "onValueChange")} onValueChange={...} />`
- `VITE_CASE=spread`: `<Select {...props} onValueChange={...} />`

Build and serve it with the harness (see the top-level README), once per case and version, then click the trigger. `DEV=1` builds the client against Solid's development build, which logs the hydration key misses.

```sh
(cd _env/beta23 && npm ci)
cd _harness
DEV=1 VITE_CASE=omit node build.mjs ../select-root-omit ../_env/beta23 ../select-root-omit/dist-omit-beta23
node serve.mjs ../select-root-omit/dist-omit-beta23/client 4402   # http://127.0.0.1:4402/
node check-open.mjs ../_env/beta23 http://127.0.0.1:4402/         # clicks the trigger, counts key misses
```

| | beta.17 | beta.23 |
| --- | --- | --- |
| `omit` | opens | **never opens**; 3 hydration key misses |
| `spread` | opens | opens, no key misses |

- The production build (`DEV=0`) gives the same open results.
- beta.17 logs one unrelated key miss for a `<textarea>` in both cases.
- A value that starts set (`"Banana"`) opens on beta.23 but still logs the misses.
