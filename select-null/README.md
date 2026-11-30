# Select with a null value never hydrates (beta.20)

`src/App.tsx` renders several Selects on the server and hydrates them. They use app-style wrappers around `@ui-sdk/solid/select`: a `Select` root that tracks the chosen value, a `SelectTrigger` with a class function and an inline chevron `<svg>`, and a `SelectValue` with a class function. Each Select starts with a controlled value of `null` and a "Pick a fruit" placeholder. The `variants` list swaps one wrapper at a time for the plain part.

Build and serve it with the harness (see the top-level README), once with `_env/beta17` and once with `_env/beta20`, then open the page and click each trigger.

- **beta.17:** every Select opens. The dev build logs no hydration key misses.
- **beta.20:** the `all-app` variant (app-style trigger and value together) never opens. The trigger has no listeners and keeps its server `_hk`. The dev build logs "Hydration key miss" for the trigger's children; the client numbers them one owner lower than the server, so the trigger's subtree is created detached instead of claimed.

Swapping the `SelectValue` class function for a class string fixes this reproduction, but not the full application it came from, so the root cause is still open.
