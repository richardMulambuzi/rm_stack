---
description: Probe every model in the Qoreban routing fabric, refresh model-health.json, and report which models the router will pick per agent chain.
---

Run the fabric health probe and report results:

```bash
node "$HOME/.config/opencode/scripts/model-probe.mjs" --zen
```

Then summarize for the user:
1. The probe table (model / ok / latency / note).
2. Which chain positions changed: read `~/.config/opencode/model-health.json` and `~/.config/opencode/model-routing.json`, walk each chain in `chains`, and state which model is now first-healthy per chain (a model with `ok:false` and `ts` younger than 10 minutes is skipped).
3. Remind the user: run `/reload` (or restart opencode) so `plugins/model-router/index.ts` re-routes agents onto healthy models.

If the user passes "quick" as $ARGUMENTS, run `node "$HOME/.config/opencode/scripts/model-probe.mjs" --quick --zen` to probe only chain primaries.
