---
description: Start the Bench dev server and open it in the browser preview
---

Run and open Bench.

1. Start the dev server with the preview tooling: `preview_start` with `{ "name": "bench-web" }`,
   which reads `.claude/launch.json` and serves `apps/web` on port 5173. Never start the dev
   server with Bash — the preview tooling owns it, and a Bash-launched server is invisible to
   the browser tools.
2. If a server is already running, `preview_start` reuses it rather than starting a second one.
3. Once the pane is open, check `read_console_messages` and `preview_logs` for errors before
   reporting success. A page that renders blank still returns a screenshot.
4. Report the URL, and say plainly whether the console was clean.

If the user named a tool (`$ARGUMENTS`), navigate to it after the server is up. Tool state
lives in the hash, so a tool is `#/<id>` and its inputs are query parameters:
`#/led-resistor?Vs=5V&Vf=2.1V&If=20m`.

The ten calculator ids: `ohms-law`, `voltage-divider`, `resistor-power`, `led-resistor`,
`colour-code`, `resistor-network`, `eseries-finder`, `unit-converter`, `battery-runtime`,
`conductor-drop`.

**The tool glob resolves when the dev server starts.** If a tool file was added since the
server came up, restart it with `preview_stop` then `preview_start`, or the new tool silently
does not exist.
