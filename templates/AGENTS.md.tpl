# AGENTS.md — Project Passport & Token-Diet Rules

> Read this file once at session start. It is the only mandatory context.
> Hard limit: 120 lines (gatekeeper-enforced). Keep the target below 100.

## 1. Project Passport
- **Name:** `{{NAME}}`
- **MVP:** `{{MVP}}`
- **Stack:** `{{STACK}}`
- **Build:** `{{BUILD}}`
- **Test:** `{{TEST}}`
- **Run:** `{{RUN}}`
- **Gatekeeper:** `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify`

Replace every `[...]` placeholder when this scaffold becomes a real project.

## 2. File Index
| Path | Responsibility |
|---|---|
| `AGENTS.md` | This passport; rules and invariants only. |
| `WORKFLOW.md` | 4-step delivery protocol + subagent orchestration (§5). |
| `src/` | Product code; add per-module entries here as it grows. |
| `tests/` | Integration/contract tests; mirror module names. |
| `tools/xtask/` | Rust-only gatekeeper (standard library only). |
| `docs/HISTORY.md` | Append-only archive; closed to agents unless asked. |
| `docs/` | ADRs and durable docs (targeted reads only). |

Rules:
- Locate code through this table. `find`, `ls -R`, and unscoped `grep` are forbidden.
- Open or modify at most **3–4 files per task**. If more are needed, split the task.
- Add one row here when adding a new top-level module, in the same commit.
- Never read generated or closed areas: `target/`, `build/`, `dist/`, `node_modules/`, `.venv/`, `.git/`, `docs/HISTORY.md`.

## 3. Token Diet Protocol
**Reads**
- Always call `read` with `offset` and `limit` (80–120 lines). Never load a long file whole.
- Read symbols or targeted ranges first; load a whole file only when it is the target.
- Use the gatekeeper's filtered output instead of raw compiler or test logs.

**Scope**
- One task = one session = one commit. Never mix unrelated fixes.
- Touch only the files named in PLAN (see `WORKFLOW.md`). Stop and ask before widening scope.
- If new evidence invalidates the plan, return to PLAN; never improvise silently.

**Output**
- Run long/log-heavy checks only through the gatekeeper command above.
- Report results in <=5 lines: changed files, gate status, commit hash.
- Do not paste raw diffs, dependency trees, or full test suites into chat.
- Update `docs/HISTORY.md` with 2–3 lines per task. History never enters `AGENTS.md`.

**Subagents**
- Delegate independent subtasks; never split one file between two subagents.
- Give a subagent only its task and 1–2 target files, not the conversation.
- Run a read-only reviewer subagent over `git diff` before closing a complex task.
- Details and the orchestration protocol: `WORKFLOW.md` §5.

## 4. Contract Invariants
Non-negotiable unless the user explicitly approves a breaking change:
- Public API/CLI signatures, flag names, and exit-code meanings stay compatible.
- Persisted and wire formats stay backward compatible; changes need a migration plan.
- Existing error semantics are preserved unless the task is explicitly about errors.
- The gatekeeper stays Rust-only, dependency-free, and callable by the documented command.
- Automation lives only in `tools/xtask`; no `.sh` or `.py` helper scripts.
- Web/TypeScript stacks use Vite + TypeScript (`strict: true`) + Vitest; the gate runs `tsc`, `vitest`, and `vite build`.
- `AGENTS.md` stays below 120 lines and never becomes a changelog.
- `WORKFLOW.md` keeps steps 1–4 and the §5 subagent protocol; a patch may not drop either.

**Before editing:** name the invariants the patch can affect in PLAN.
**If one must change:** stop, state the impact, and request approval before writing code.

## Definition of Done
- PLAN named files and invariants; one focused patch is in place.
- Gatekeeper passes; no stubs, skipped gates, or bypass flags.
- One atomic commit exists, including the 2–3 line entry in `docs/HISTORY.md`.
