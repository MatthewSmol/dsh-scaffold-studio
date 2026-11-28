# HISTORY

Append-only project archive. Agents must not read this file unless the user
explicitly asks; `.aiignore` and `.cursorignore` exclude it from context.
Format: date heading plus 2–3 lines (change, verification/measurement, gotcha).
Newest entry at the end. Keep `AGENTS.md` free of history.

## 2026-11-28 — scaffold v1
- Created the token-diet scaffold, ignore policies, protocol, and std-only Rust gatekeeper.
- Measured AGENTS.md at 66 lines and verified all gates through `tools/xtask`.
- Gotcha: history is append-only and excluded from agent context; protocol changes belong in WORKFLOW.md.

## 2026-11-28 — Scaffold Studio plugin
- Added a DSH bundle with a left-sidebar panel that configures the scaffold passport, repairs files, updates the Rust gate, and runs verify/clean.
- Verified with 19 node tests, a temporary generated-scaffold gate run, and the root gate; AGENTS.md stays under 120 lines.

## 2026-11-28 — bilingual README
- Added the English/Russian README for the plugin with installation, usage, safety, and donation addresses.
- Verified the package tests, the address strings, and the root gate after the documentation change.

## 2026-11-28 — Vite bundles and v1.0.0
- Moved Host/Client into `src/`, added Vite client (CJS loader wrapper) and Host (ESM SSR) builds; committed minified `dist/`.
- Updated tests for the built bundles; 20 node tests and the root gate passed before the v1.0.0 release.

## 2026-11-28 — catalog readiness
- Renamed the package `@local/dsh-scaffold-studio` → `dsh-scaffold-studio`, dropped `private`, set `0.1.0`, added `engines.dsh`, `repository`, `author`, and a `peerDependencies` entry for `dsh-client-locale`; regenerated `dist/` so the loader id follows the manifest.
- Added `assets/icon-512.png` (raster, for the awesome-dsh-plugin card); 20 node tests pass, `npm pack` ships 17 files.
- Gotcha: `npm ci` cannot resolve `@deepseek-ai/dsh-*` peer deps (not on the public registry); builds here used a sibling project's Vite toolchain.

## 2026-11-28 — subagent protocol in templates (0.1.1)
- `WORKFLOW.md` template gained §5 Subagents (Zero File Overlap, thin context, read-only reviewer); `AGENTS.md.tpl` links it and names the Vite + TypeScript standard; both stay far below the 120-line budget.
- Verified with 22 node tests (two new template assertions), a rebuilt `dist/`, and the root gate.
- Gotcha: templates are read from `templates/` at runtime, so no bundle rebuild is needed for a template-only change; the version bump is what needs a `dist/` refresh.
