# Scaffold Studio

**English** · [Русский](#русский)

A DSH (DeepSeek Harness) Web plugin that adds **Scaffold** to the left sidebar and creates a new project from the universal scaffold template: pick a project name and a parent folder, press one button, and the template is copied into `<folder>/<name>` with the project name substituted.

> Source: <https://github.com/MatthewSmol/dsh-scaffold-studio>

![New project panel](assets/icon-512.png)

## What it does

- **One screen** — *Project name*, *Target directory* (with a native folder picker when the Host provides one), *Create project*, and a plain status area.
- **Copies the shipped template** — everything under `templates/` lands in the new folder: `AGENTS.md.tpl`, `WORKFLOW.md`, `aiignore`, `gitignore`, `docs/HISTORY.md`, and the dependency-free `tools/xtask` gatekeeper.
- **Substitutes placeholders** — `{{NAME}}` and `{{PROJECT_NAME}}` become the project name, `{{DATE}}` becomes today's date, and the remaining passport placeholders become `—`.
- **Never overwrites** — an existing non-empty destination is refused with an error and nothing is touched.
- **Three languages** — English, Russian, and Chinese follow the language chosen in DSH *Settings → General → Language*; the sidebar label switches with it.

## Requirements

- DSH with the **Web** profile (`webServer`).
- Node.js 24 for development and the Vite builds.
- A native folder picker is optional: without `directoryPicker` the *Select folder…* button is hidden and the path is typed by hand.

## Install

1. Get the `dsh-scaffold-studio` package directory (this repository or a local checkout).
2. In DSH Web open **Plugins → Add plugin** and select the directory; automation can use `plugin_manager` `install_bundle` with the absolute package path.
3. Restart the DSH Host once (the Host half mounts at boot), then reload the page.
4. Open **Scaffold** / **Каркас** in the left sidebar.

## Usage

1. Type a project name — a single folder name, no slashes.
2. Type the parent directory, or press **Select folder…** when the picker is available.
3. Press **Create project**. The status area reports `Project created at: <path>` and the file count, or an error.

| Result | Meaning |
|---|---|
| `Project created at: …` | The template was copied into the new folder. |
| `Project name and target directory are both required.` | One of the fields was empty. |
| `Use a single folder name without slashes or two dots.` | The name would escape the target directory. |
| `The destination folder already exists and is not empty. Nothing was overwritten.` | Pick another name or another folder. |

## API

One exact POST route, same-origin, protected by a per-process token injected into the page (`__SCAFFOLD_STUDIO__`):

| Operation | Body | Result |
|---|---|---|
| `create` | `{ projectName, targetDirectory }` | `{ ok: true, path, files }` |
| `pick-directory` | — | `{ ok: true, path }` or `{ ok: false, error: { code: 'picker-unavailable' } }` |

Failures are JSON with `{ ok: false, error: { code, reason, message } }`; the panel translates `empty-field`, `invalid-name`, and `target-not-empty`.

## Safety and limits

- The route is POST-only, token-gated, and makes no network requests.
- Existing files are never overwritten; a non-empty destination is refused before anything is written.
- Text files are copied with substitution; binary files (png, jpg, gif, webp, ico, pdf) are copied byte for byte.
- The plugin does not run Git, install packages, or execute the generated project.

## Development

- Build: `npm run build` — Vite emits minified `dist/client.js` and `dist/index.js`. Rebuild after source changes; both bundles are committed.
- Tests: `npm test` (13 tests: generator rules, byte-identical binaries, full tree with no placeholders, manifest).
- Repositories: this package lives in `plugins/scaffold-studio`; the repository root is a small Web project that lets the gatekeeper run `typescript`, `vitest`, and `vite build`.
- Gate: `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify` from the repository root.

## License

MIT. See `LICENSE`.

---

## Русский

DSH-плагин (DeepSeek Harness) для веб-профиля: добавляет **«Каркас»** в левую панель и создаёт новый проект из универсального шаблона — указать имя проекта и родительскую папку, нажать одну кнопку, и шаблон копируется в `<папка>/<имя>` с подстановкой имени проекта.

> Исходники: <https://github.com/MatthewSmol/dsh-scaffold-studio>

### Что делает

- **Один экран** — *Имя проекта*, *Целевая папка* (с системным выбором папки, если хост его предоставляет), *Создать проект* и простая область статуса.
- **Копирует поставленный шаблон** — всё из `templates/` попадает в новую папку: `AGENTS.md.tpl`, `WORKFLOW.md`, `aiignore`, `gitignore`, `docs/HISTORY.md` и гейт `tools/xtask` без зависимостей.
- **Подставляет плейсхолдеры** — `{{NAME}}` и `{{PROJECT_NAME}}` → имя проекта, `{{DATE}}` → сегодняшняя дата, остальные поля паспорта → `—`.
- **Ничего не перезаписывает** — существующая непустая папка отклоняется с ошибкой, файлы не трогаются.
- **Три языка** — английский, русский и китайский; панель и подпись в сайдбаре следуют выбору в *Settings → General → Language*.

### Требования

- DSH с профилем **Web** (`webServer`).
- Node.js 24 для разработки и сборки Vite.
- Системный выбор папки необязателен: без `directoryPicker` кнопка «Выбрать папку…» скрыта, путь вводится вручную.

### Установка

1. Получите каталог пакета `dsh-scaffold-studio` (репозиторий или локальная копия).
2. В DSH Web откройте **Plugins → Add plugin** и выберите каталог; автоматизация — `plugin_manager` `install_bundle` с абсолютным путём.
3. Один раз перезапустите хост DSH (хост-часть подключается при старте), затем перезагрузите страницу.
4. Откройте **«Каркас»** в левой панели.

### Использование

1. Введите имя проекта — одно имя папки, без слэшей.
2. Введите родительскую папку или нажмите **«Выбрать папку…»**, если выбор доступен.
3. Нажмите **«Создать проект»**. Статус покажет `Проект создан по пути: …` и число файлов либо ошибку.

| Результат | Значение |
|---|---|
| `Проект создан по пути: …` | Шаблон скопирован в новую папку. |
| `Нужны и имя проекта, и целевая папка.` | Одно из полей пустое. |
| `Укажите одно имя папки без слэшей и двух точек.` | Имя вышло бы за пределы целевой папки. |
| `Целевая папка уже существует и не пуста. Ничего не перезаписано.` | Выберите другое имя или папку. |

### API

Один точный POST-маршрут, same-origin, защищён токеном процесса, вставленным в страницу (`__SCAFFOLD_STUDIO__`):

| Операция | Тело | Результат |
|---|---|---|
| `create` | `{ projectName, targetDirectory }` | `{ ok: true, path, files }` |
| `pick-directory` | — | `{ ok: true, path }` или `{ ok: false, error: { code: 'picker-unavailable' } }` |

Ошибки — JSON `{ ok: false, error: { code, reason, message } }`; панель переводит коды `empty-field`, `invalid-name`, `target-not-empty`.

### Безопасность и ограничения

- Маршрут только POST, с токеном, без сетевых запросов.
- Существующие файлы не перезаписываются; непустая папка отклоняется до записи.
- Текстовые файлы копируются с подстановкой, бинарные (png, jpg, gif, webp, ico, pdf) — байт в байт.
- Плагин не запускает Git, не ставит пакеты и не исполняет созданный проект.

### Разработка

- Сборка: `npm run build` — Vite кладёт минифицированные `dist/client.js` и `dist/index.js`; после изменений исходников пересобирайте, обе части коммитятся.
- Тесты: `npm test` (13 тестов: правила генератора, бинарники байт в байт, полное дерево без плейсхолдеров, манифест).
- Устройство репозитория: пакет живёт в `plugins/scaffold-studio`; корень — небольшой Web-проект, чтобы гейткипер мог запускать `typescript`, `vitest` и `vite build`.
- Гейт: `cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify` из корня репозитория.

### Лицензия

MIT. См. `LICENSE`.
