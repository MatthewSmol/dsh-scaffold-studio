# Scaffold Studio

**English** · [Русский](#русский)

A DSH (DeepSeek Harness) Web plugin that adds **Scaffold Studio** to the left sidebar. It configures and verifies the universal agent scaffold of a registered workspace: the project passport, the 120-line `AGENTS.md` budget, a dependency-free Rust gatekeeper, ignore files, history, and the four-step delivery workflow with a subagents orchestration protocol.

> Source: <https://github.com/MatthewSmol/dsh-scaffold-studio>

## Features

- **Left-sidebar entry** — `Scaffold` in English, `Каркас` in Russian; opens a full main-column page.
- **Project passport** — edits Name, MVP, Stack, Build, Test and Run in `AGENTS.md` without rewriting the rest of the file.
- **Scaffold lifecycle** — initializes a clean workspace or repairs only missing files; never overwrites existing files.
- **Gatekeeper lifecycle** — installs or updates `tools/xtask` (Rust, standard library only) with `verify` and `clean`.
- **Live status** — required files, `AGENTS.md` lines/120, forbidden `.sh`/`.py`, gatekeeper version, Web stack standard (`vite`, `typescript`, `vitest`, `"strict": true`), and ignore-file parity.
- **Verification** — runs `verify` and `clean` and shows compact output.
- **Vite-built bundles** — the browser and Host halves are minified by Vite; no hand-written served JavaScript.
- **Two languages** — English and Russian only; other DSH locales fall back to English.

## Requirements

- DSH with the **Web** profile (`webServer` and `workspaceRegistry`).
- A registered workspace: the panel operates inside one workspace at a time.
- Rust toolchain (`cargo`) for the generated gatekeeper.
- Node.js 24 and npm for development, Vite builds, and tests.

## Install

1. Get the `dsh-scaffold-studio` package directory (this repository or your local checkout).
2. In DSH Web open **Plugins → Add plugin** and select the local directory.
   For automation, `plugin_manager` `install_bundle` accepts the absolute package directory.
3. Reload the page once: the Host injects `__SCAFFOLD_STUDIO__` into the page HTML.
4. Open the **Scaffold** / **Каркас** entry in the left sidebar.

## Usage

1. Select a workspace at the top.
2. Fill the passport and click **Save passport**. If `AGENTS.md` is absent, fill the fields and click **Initialize scaffold**.
3. On an older scaffold, click **Update gatekeeper** and confirm the overwrite.
4. Click **Run verify**; fix every red gate; use **Clean caches** when needed.

## Operations

| Control | Effect |
|---|---|
| Save passport | Replaces only the six passport bullet lines and the hard-limit line in `AGENTS.md`. |
| Initialize scaffold | Writes all eight scaffold files; refuses when `AGENTS.md` already exists. |
| Repair missing files | Creates only missing scaffold files; never overwrites. |
| Update gatekeeper | Overwrites `tools/xtask/Cargo.toml` and `src/main.rs` after a two-step confirmation. |
| Run verify | Runs `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify`. |
| Clean caches | Runs the same command with `clean` after a two-step confirmation. |

## Safety and limits

- The HTTP route is same-origin, POST-only, and protected by a per-process token injected into the page.
- A target directory must resolve to a registered workspace or a directory inside one; other paths are rejected.
- The plugin writes scaffold files only. It makes no network requests, installs no packages, and does not touch Git.
- `clean` removes only known cache directories and never follows symlinks.
- The panel is a Web-profile feature; visual verification requires the authenticated DSH page.
- No Vite or Android application generation: the plugin manages the scaffold and the gate, not the product code.

## Development

- Install dev dependencies: `npm install` (Vite only; no runtime dependencies).
- Build: `npm run build` — Vite emits minified `dist/client.js` (CommonJS wrapped in the DSH loader) and `dist/index.js` (ESM Host bundle). `dist/` is committed for direct installs; rebuild after source changes.
- Tests: `npm test` (20 tests; source Host modules plus the built bundles).
- Client syntax: `node --check dist/client.js`.
- Gate: `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify` in the target project.

## License

MIT. See `LICENSE` and `package.json` for the package metadata.

---

## Русский

DSH-плагин (DeepSeek Harness) для веб-профиля, который добавляет **«Студию каркаса»** в левую панель. Он настраивает и проверяет универсальный каркас агентского проекта в зарегистрированном workspace: паспорт проекта, бюджет `AGENTS.md` в 120 строк, Rust-гейт без зависимостей, ignore-файлы, историю и 4-шаговый workflow.

> Исходники: <https://github.com/MatthewSmol/dsh-scaffold-studio>

### Возможности

- **Пункт в левой панели** — «Каркас» (Scaffold), открывает страницу в основной колонке.
- **Паспорт проекта** — Name, MVP, Stack, Build, Test, Run; правит только эти строки в `AGENTS.md`, не переписывая остальной файл.
- **Жизненный цикл каркаса** — создаёт каркас с нуля или достраивает только отсутствующие файлы; существующие не перезаписывает.
- **Гейт** — ставит или обновляет `tools/xtask` (только стандартная библиотека Rust) с командами `verify` и `clean`.
- **Статус** — обязательные файлы, строки `AGENTS.md`/120, запрещённые `.sh`/`.py`, версия гейта, Web-стандарт (`vite`, `typescript`, `vitest`, `"strict": true`), совпадение ignore-файлов.
- **Проверка** — запускает `verify` и `clean`, показывает компактный вывод.
- **Vite-сборка** — браузерная и Host-части минифицируются Vite; в рантайме нет ручного JavaScript.
- **Два языка** — только русский и английский; остальные локали DSH откатываются на английский.

### Требования

- DSH с профилем **Web** (`webServer` и `workspaceRegistry`).
- Зарегистрированный workspace: панель работает в одном workspace за раз.
- Rust (`cargo`) для сгенерированного гейта.
- Node.js 24 и npm для разработки, Vite-сборки и тестов.

### Установка

1. Получите каталог пакета `dsh-scaffold-studio` (этот репозиторий или локальная копия).
2. В DSH Web откройте **Plugins → Add plugin** и выберите локальный каталог.
   Для автоматизации `plugin_manager` `install_bundle` принимает абсолютный путь к пакету.
3. Один раз перезагрузите страницу: хост вставляет `__SCAFFOLD_STUDIO__` в HTML страницы.
4. Откройте пункт **«Каркас»** в левой панели.

### Использование

1. Выберите workspace вверху страницы.
2. Заполните паспорт и нажмите **«Сохранить паспорт»**. Если `AGENTS.md` нет, заполните поля и нажмите **«Инициализировать каркас»**.
3. Для старого каркаса нажмите **«Обновить гейт»** и подтвердите перезапись.
4. Нажмите **«Запустить verify»**; исправьте красные гейты; при необходимости нажмите **«Очистить кэши»**.

### Операции

| Действие | Что делает |
|---|---|
| Сохранить паспорт | Меняет только шесть строк паспорта и строку hard limit в `AGENTS.md`. |
| Инициализировать каркас | Пишет все восемь файлов каркаса; отказывается, если `AGENTS.md` уже существует. |
| Достроить файлы | Создаёт только отсутствующие файлы каркаса; ничего не перезаписывает. |
| Обновить гейт | Перезаписывает `tools/xtask/Cargo.toml` и `src/main.rs` после подтверждения в два шага. |
| Запустить verify | Запускает `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify`. |
| Очистить кэши | Запускает ту же команду с `clean` после подтверждения в два шага. |

### Безопасность и ограничения

- HTTP-маршрут same-origin, только POST, защищён токеном на процесс, который вставляется в страницу.
- Целевой каталог должен совпадать с зарегистрированным workspace или лежать внутри него; остальные пути отклоняются.
- Плагин пишет только файлы каркаса. Он не делает сетевых запросов, не ставит пакеты и не трогает Git.
- `clean` удаляет только известные каталоги кэшей и не обходит symlink’и.
- Панель доступна только в Web-профиле; визуальная проверка требует аутентифицированной страницы DSH.
- Плагин не генерирует Vite- или Android-приложение: он управляет каркасом и гейтом, а не кодом продукта.

### Разработка

- Установка dev-зависимостей: `npm install` (только Vite; runtime-зависимостей нет).
- Сборка: `npm run build` — Vite выдаёт минифицированные `dist/client.js` (CommonJS в обёртке загрузчика DSH) и `dist/index.js` (ESM-бандл Host). `dist/` закоммичен для прямой установки; после изменения исходников пересоберите.
- Тесты: `npm test` (20 тестов; исходные модули Host и собранные бандлы).
- Синтаксис клиента: `node --check dist/client.js`.
- Гейт: `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify` в целевом проекте.

### Лицензия

MIT. См. `LICENSE` и `package.json`.

---

## Support / Поддержка

If Scaffold Studio saves you time, you can support its development.
Если «Студия каркаса» экономит ваше время, можно поддержать разработку.

| Network | Address |
|---|---|
| BTC | `bc1qmvw20wke93dtnf0hzzuqlg0fxkgxfxsnsz9xe7` |
| ETH | `0x6888d4d2Bbc1776432AA32e02f50DdBeFDeE31Af` |
| SOL | `AXAMj68npvibHCg1hNqX7b51iGTeQqKuMeaQY6asmoXL` |
| GRAM (TON) | `UQAH2_xVEAa2AkTfvZ5f5c_kLwJ7JflcEMgcKb4rWucC41q5` |
| ADA | `addr1q9lclrf04dvdfnv9n2u0nxf3ps4lwsuc0ptmuha4nk5cnxq0w5zns4f6a2qjrdnaklkgxdgmhy7tqeg99ut4enzkx84s08dqty` |
| TRX | `TCrfaBYqi4ar7n2FwrtvxT2exvbbYcToNq` |

Thank you! · Спасибо!
