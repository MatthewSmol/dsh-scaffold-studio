/**
 * Scaffold Studio — browser half.
 *
 * Registers one left-sidebar entry and one main panel. The panel talks to the
 * Host half through a token-gated same-origin POST route.
 */
import { Fragment, createElement, useEffect, useRef, useState } from 'react'

const h = createElement

    const NS = 'scaffold-studio'
    const PANEL_ID = 'scaffold-studio'
    const STYLE_ID = 'scaffold-studio-styles'

    const EN = {
      nav: 'Scaffold',
      title: 'Scaffold Studio',
      subtitle: 'Configure and verify the universal agent scaffold in this workspace.',
      workspace: 'Workspace',
      refresh: 'Refresh',
      loading: 'Loading…',
      offline: 'The page has no Scaffold Studio binding.',
      offlineHint: 'Reload the page after installing or restarting the plugin.',
      error: 'Error',
      files: 'Scaffold files',
      allPresent: 'All required files are present.',
      missing: 'Missing',
      agents: 'AGENTS.md',
      agentsDetail: 'Line budget is within the limit.',
      placeholders: 'placeholder(s) left in the passport',
      scripts: 'Forbidden scripts',
      scriptsNone: 'No .sh or .py files.',
      scriptCount: 'file(s)',
      gatekeeper: 'Gatekeeper',
      gatekeeperCurrent: 'Current',
      gatekeeperOutdated: 'Outdated',
      gatekeeperMissing: 'Missing',
      gatekeeperLimit: 'limit',
      gatekeeperClean: 'clean',
      yes: 'yes',
      no: 'no',
      web: 'Web standard',
      webOk: 'Vite + TypeScript strict + Vitest',
      webWarn: 'Web stack is incomplete',
      webMissing: 'Missing',
      notApplicable: 'Not a Web project',
      ignores: 'Ignore files',
      ignoresOk: '.aiignore and .cursorignore match.',
      ignoresWarn: 'Ignore files differ or are missing.',
      passport: 'Project passport',
      preset: 'Preset',
      custom: 'Custom',
      rust: 'Rust',
      webPreset: 'Web (Vite + TS + Vitest)',
      android: 'Android',
      name: 'Name',
      mvp: 'MVP',
      stack: 'Stack',
      build: 'Build',
      test: 'Test',
      run: 'Run',
      gateCommand: 'Gatekeeper command',
      save: 'Save passport',
      repair: 'Repair missing files',
      initialize: 'Initialize scaffold',
      updateGate: 'Update gatekeeper',
      verify: 'Run verify',
      clean: 'Clean caches',
      confirmShort: 'Click again to confirm',
      confirmUpdateGate: 'Click "Update gatekeeper" again to overwrite tools/xtask.',
      confirmClean: 'Click "Clean caches" again to remove build caches.',
      busy: 'Working…',
      output: 'Output',
      emptyOutput: 'The command produced no output.',
      noticeSaved: 'Passport saved:',
      noticeInitialized: 'Scaffold initialized:',
      noticeRepaired: 'Files created:',
      noticeGateUpdated: 'Gatekeeper updated:',
      noticeGatePass: 'Verify passed.',
      noticeGateFail: 'Verify failed',
      noticeCleanDone: 'Clean finished.',
      noticeCleanFail: 'Clean failed',
      noticeRequired: 'Name, MVP and Stack are required.',
      noticeReload: 'Reload the page to connect the panel.',
    }

    const RU = {
      nav: 'Каркас',
      title: 'Студия каркаса',
      subtitle: 'Настройка и проверка универсального каркаса в этом workspace.',
      workspace: 'Workspace',
      refresh: 'Обновить',
      loading: 'Загрузка…',
      offline: 'У страницы нет привязки Scaffold Studio.',
      offlineHint: 'Перезагрузите страницу после установки или перезапуска плагина.',
      error: 'Ошибка',
      files: 'Файлы каркаса',
      allPresent: 'Все обязательные файлы на месте.',
      missing: 'Не хватает',
      agents: 'AGENTS.md',
      agentsDetail: 'Бюджет строк в пределах лимита.',
      placeholders: 'placeholder(ов) в паспорте',
      scripts: 'Запрещённые скрипты',
      scriptsNone: 'Файлов .sh или .py нет.',
      scriptCount: 'файл(ов)',
      gatekeeper: 'Гейт',
      gatekeeperCurrent: 'Актуален',
      gatekeeperOutdated: 'Устарел',
      gatekeeperMissing: 'Отсутствует',
      gatekeeperLimit: 'лимит',
      gatekeeperClean: 'clean',
      yes: 'да',
      no: 'нет',
      web: 'Web-стандарт',
      webOk: 'Vite + TypeScript strict + Vitest',
      webWarn: 'Web-стек неполный',
      webMissing: 'Не хватает',
      notApplicable: 'Это не Web-проект',
      ignores: 'Ignore-файлы',
      ignoresOk: '.aiignore и .cursorignore совпадают.',
      ignoresWarn: 'Ignore-файлы отличаются или отсутствуют.',
      passport: 'Паспорт проекта',
      preset: 'Пресет',
      custom: 'Свой',
      rust: 'Rust',
      webPreset: 'Web (Vite + TS + Vitest)',
      android: 'Android',
      name: 'Название',
      mvp: 'MVP',
      stack: 'Стек',
      build: 'Сборка',
      test: 'Тесты',
      run: 'Запуск',
      gateCommand: 'Команда гейта',
      save: 'Сохранить паспорт',
      repair: 'Достроить файлы',
      initialize: 'Инициализировать каркас',
      updateGate: 'Обновить гейт',
      verify: 'Запустить verify',
      clean: 'Очистить кэши',
      confirmShort: 'Нажмите ещё раз',
      confirmUpdateGate: 'Нажмите «Обновить гейт» ещё раз, чтобы перезаписать tools/xtask.',
      confirmClean: 'Нажмите «Очистить кэши» ещё раз, чтобы удалить кэши сборки.',
      busy: 'Работаю…',
      output: 'Вывод',
      emptyOutput: 'Команда не вывела ничего.',
      noticeSaved: 'Паспорт сохранён:',
      noticeInitialized: 'Каркас создан:',
      noticeRepaired: 'Созданы файлы:',
      noticeGateUpdated: 'Гейт обновлён:',
      noticeGatePass: 'Verify прошёл.',
      noticeGateFail: 'Verify упал',
      noticeCleanDone: 'Очистка завершена.',
      noticeCleanFail: 'Очистка не удалась',
      noticeRequired: 'Нужны Name, MVP и Stack.',
      noticeReload: 'Перезагрузите страницу, чтобы подключить панель.',
    }

    const PRESETS = {
      rust: {
        stack: 'Rust (std, cargo)',
        build: 'cargo build',
        test: 'cargo test',
        run: 'cargo run',
      },
      web: {
        stack: 'TypeScript + Vite + Vitest',
        build: 'npx tsc --noEmit && npx vite build',
        test: 'npx vitest run',
        run: 'npx vite',
      },
      android: {
        stack: 'Kotlin + Gradle',
        build: './gradlew assembleDebug',
        test: './gradlew testDebugUnitTest',
        run: './gradlew installDebug',
      },
    }

    const STYLES = `
.scaffold-studio { display: flex; flex-direction: column; gap: 16px; height: 100%; overflow: auto;
  padding: 24px; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.ss-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.ss-title { margin: 0; font-size: 20px; font-weight: 600; }
.ss-sub { margin: 4px 0 0; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.ss-head-actions { display: flex; align-items: flex-end; gap: 8px; flex-wrap: wrap; }
.ss-workspace { display: flex; flex-direction: column; gap: 4px; min-width: 260px; max-width: 520px; }
.ss-field-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em;
  color: var(--dsw-alias-label-secondary); }
.ss-input, .ss-btn { font: inherit; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px; padding: 7px 9px; }
.ss-input:focus, .ss-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.ss-btn { cursor: pointer; font-size: 13px; }
.ss-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.ss-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ss-btn--primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base); }
.ss-btn--primary:hover:not(:disabled) { filter: brightness(1.06); }
.ss-btn--danger { color: var(--dsw-alias-state-error-primary);
  border-color: var(--dsw-alias-state-error-primary); }
.ss-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; }
.ss-card { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 4px; }
.ss-card--ok { border-left: 3px solid var(--dsw-alias-state-success-primary); }
.ss-card--warn { border-left: 3px solid var(--dsw-alias-state-warn-primary); }
.ss-card--fail { border-left: 3px solid var(--dsw-alias-state-error-primary); }
.ss-card--muted { border-left: 3px solid var(--dsw-alias-border-l2); }
.ss-card-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em;
  color: var(--dsw-alias-label-secondary); }
.ss-card-value { font-size: 16px; font-weight: 600; }
.ss-card-detail { font-size: 12px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.ss-panel { border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
.ss-h2 { margin: 0; font-size: 14px; font-weight: 600; }
.ss-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.ss-field { display: flex; flex-direction: column; gap: 4px; }
.ss-field--wide { grid-column: 1 / -1; }
.ss-input { width: 100%; box-sizing: border-box; }
textarea.ss-input { resize: vertical; min-height: 52px; }
.ss-gate { display: flex; flex-direction: column; gap: 4px; }
.ss-gate code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px;
  background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px; padding: 8px 10px; overflow-wrap: anywhere; }
.ss-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ss-spacer { flex: 1; }
.ss-busy { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.ss-notice { border-radius: 8px; padding: 9px 11px; font-size: 13px;
  border: 1px solid var(--dsw-alias-border-l1); }
.ss-notice--ok { color: var(--dsw-alias-state-success-primary);
  border-color: var(--dsw-alias-state-success-primary); }
.ss-notice--error { color: var(--dsw-alias-state-error-primary);
  border-color: var(--dsw-alias-state-error-primary); }
.ss-notice--warn { color: var(--dsw-alias-state-warn-primary);
  border-color: var(--dsw-alias-state-warn-primary); }
.ss-output { margin: 0; max-height: 320px; overflow: auto; font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
  font-size: 12px; line-height: 1.45; background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; padding: 10px;
  white-space: pre-wrap; }
.ss-muted { font-size: 12px; color: var(--dsw-alias-label-secondary); }
@media (max-width: 720px) {
  .ss-form { grid-template-columns: 1fr; }
  .ss-field--wide { grid-column: auto; }
  .ss-head { flex-direction: column; }
  .ss-workspace { min-width: 0; width: 100%; }
}
`

    /** Bind the locale or fall back to the built-in English dictionary. */
    function translator(props) {
      const bound = typeof props.t === 'function' ? props.t : null
      return key => {
        if (bound !== null) {
          const value = bound(key)
          if (typeof value === 'string' && value !== '') return value
        }
        return EN[key] ?? key
      }
    }

    /** Read the Host-injected page binding. */
    function pageBinding() {
      const value = globalThis.__SCAFFOLD_STUDIO__
      if (typeof value !== 'object' || value === null) return null
      const { endpoint, token } = value
      if (typeof endpoint !== 'string' || endpoint === '') return null
      if (typeof token !== 'string' || token === '') return null
      return value
    }

    /** POST one operation to the Host route. */
    async function call(op, payload = {}, signal = undefined) {
      const binding = pageBinding()
      if (binding === null) {
        const error = new Error('reload')
        error.code = 'reload'
        throw error
      }
      const response = await fetch(binding.endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-scaffold-studio-token': binding.token,
        },
        body: JSON.stringify({ op, ...payload }),
        cache: 'no-store',
        signal,
      })
      let data
      try {
        data = await response.json()
      } catch {
        throw new Error(`HTTP ${response.status}`)
      }
      if (!response.ok || data === null || data.ok === false) {
        const error = new Error(data?.error?.message ?? `HTTP ${response.status}`)
        error.code = data?.error?.code ?? `http-${response.status}`
        throw error
      }
      return data
    }

    /** Turn a passport value into a form value (placeholders become empty). */
    function formValue(value) {
      if (typeof value !== 'string') return ''
      if (/^\[[^\]]*\]$/.test(value)) return ''
      return value === '—' ? '' : value
    }

    /** Empty passport form. */
    function emptyForm() {
      return { name: '', mvp: '', stack: '', build: '', test: '', run: '' }
    }

    /** Form state from a Host state payload. */
    function formFromState(state) {
      const passport = state?.passport ?? {}
      return {
        name: formValue(passport.name),
        mvp: formValue(passport.mvp),
        stack: formValue(passport.stack),
        build: formValue(passport.build),
        test: formValue(passport.test),
        run: formValue(passport.run),
      }
    }

    /** Last path segment for a workspace title fallback. */
    function lastSegment(value) {
      const parts = String(value).split(/[\\/]/).filter(Boolean)
      return parts[parts.length - 1] ?? String(value)
    }

    /** One controlled text field. */
    function Field(props) {
      const { id, label, value, onChange, multiline = false, wide = false } = props
      return h(
        'label',
        { className: `ss-field${wide ? ' ss-field--wide' : ''}`, htmlFor: id },
        h('span', { className: 'ss-field-label' }, label),
        multiline
          ? h('textarea', { id, className: 'ss-input', rows: 2, value, onChange })
          : h('input', { id, className: 'ss-input', value, onChange }),
      )
    }

    /** One controlled select field. */
    function SelectField(props) {
      const { id, label, value, onChange, options } = props
      return h(
        'label',
        { className: 'ss-field', htmlFor: id },
        h('span', { className: 'ss-field-label' }, label),
        h(
          'select',
          { id, className: 'ss-input', value, onChange },
          options.map(option => h('option', { key: option.value, value: option.value }, option.label)),
        ),
      )
    }

    /** Left-sidebar glyph: two scaffold rails, rungs, and a check. */
    function ScaffoldIcon(props) {
      const size = typeof props.size === 'number' ? props.size : 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('path', { d: 'M4 4h4v16H4z' }),
        h('path', { d: 'M16 4h4v16h-4z' }),
        h('path', { d: 'M8 8h8M8 12h8M8 16h5' }),
        h('path', { d: 'M14 19l2 2 3-4' }),
      )
    }

    /** The main panel. */
    function ScaffoldPage(props) {
      const t = translator(props)
      const [panel, setPanel] = useState({ loading: true, offline: false, state: null, error: null })
      const [dir, setDir] = useState('')
      const [form, setForm] = useState(emptyForm)
      const [preset, setPreset] = useState('custom')
      const [busy, setBusy] = useState('')
      const [notice, setNotice] = useState(null)
      const [output, setOutput] = useState(null)
      const [confirm, setConfirm] = useState('')
      const mounted = useRef(true)

      const load = async (target = '') => {
        setPanel(previous => ({ ...previous, loading: true, error: null, offline: false }))
        try {
          const data = await call('state', target === '' ? {} : { dir: target })
          if (!mounted.current) return
          setPanel({ loading: false, offline: false, state: data, error: null })
          setDir(typeof data.dir === 'string' ? data.dir : '')
          setForm(formFromState(data))
        } catch (error) {
          if (!mounted.current) return
          const offline = error.code === 'reload' || error.code === 'forbidden'
          setPanel(previous => ({
            ...previous,
            loading: false,
            offline,
            error: error.message,
          }))
        }
      }

      useEffect(() => {
        const style = document.createElement('style')
        style.id = STYLE_ID
        style.textContent = STYLES
        if (document.getElementById(STYLE_ID) === null) document.head.appendChild(style)
        return () => {
          document.getElementById(STYLE_ID)?.remove()
        }
      }, [])

      useEffect(() => {
        mounted.current = true
        void load('')
        return () => {
          mounted.current = false
        }
        // The first load uses the initial route target; later loads come from the selector.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])

      const state = panel.state
      const workspaces = state?.workspaces ?? []
      const files = state?.files ?? []
      const agents = state?.agents
      const scripts = state?.scripts
      const gatekeeper = state?.gatekeeper
      const web = state?.web
      const missing = files.filter(file => !file.exists).map(file => file.path)
      const agentsExists = agents?.exists === true
      const agentsMissing = state !== null && !agentsExists
      const requiredOk = form.name.trim() !== '' && form.mvp.trim() !== '' && form.stack.trim() !== ''
      const hasState = state !== null

      const updateField = key => event => {
        const value = event.target.value
        setForm(previous => ({ ...previous, [key]: value }))
      }

      const applyPreset = event => {
        const key = event.target.value
        setPreset(key)
        const values = PRESETS[key]
        if (values !== undefined) setForm(previous => ({ ...previous, ...values }))
      }

      const run = async (label, operation) => {
        setBusy(label)
        setNotice(null)
        setConfirm('')
        setOutput(null)
        try {
          await operation()
        } catch (error) {
          setNotice({ kind: 'error', text: error.message })
        } finally {
          setBusy('')
        }
      }

      const save = async () => {
        if (!requiredOk) {
          setNotice({ kind: 'error', text: t('noticeRequired') })
          return
        }
        await run('save', async () => {
          const data = await call('save', { dir, settings: form })
          if (!mounted.current) return
          setPanel(previous => ({ ...previous, state: data.state }))
          setNotice({ kind: 'ok', text: `${t('noticeSaved')} ${data.changed.join(', ')}` })
        })
      }

      const initialize = async () => {
        if (!requiredOk) {
          setNotice({ kind: 'error', text: t('noticeRequired') })
          return
        }
        await run('init', async () => {
          const data = await call('init', { dir, settings: form })
          if (!mounted.current) return
          setPanel(previous => ({ ...previous, state: data.state }))
          setNotice({ kind: 'ok', text: `${t('noticeInitialized')} ${data.created.length}` })
        })
      }

      const repair = async () => {
        await run('repair', async () => {
          const data = await call('repair', { dir })
          if (!mounted.current) return
          setPanel(previous => ({ ...previous, state: data.state }))
          setNotice({ kind: 'ok', text: `${t('noticeRepaired')} ${data.created.length}` })
        })
      }

      const updateGate = async () => {
        if (confirm !== 'gate') {
          setConfirm('gate')
          setNotice({ kind: 'warn', text: t('confirmUpdateGate') })
          return
        }
        await run('updateGate', async () => {
          const data = await call('updateGate', { dir })
          if (!mounted.current) return
          setPanel(previous => ({ ...previous, state: data.state }))
          setNotice({ kind: 'ok', text: `${t('noticeGateUpdated')} ${data.changed.join(', ')}` })
        })
      }

      const verify = async () => {
        await run('verify', async () => {
          const data = await call('gate', { dir })
          if (!mounted.current) return
          const result = data.result
          setOutput(result.lines ?? [])
          if (data.state !== null && data.state !== undefined) {
            setPanel(previous => ({ ...previous, state: data.state }))
          }
          if (result.ok) {
            setNotice({ kind: 'ok', text: t('noticeGatePass') })
          } else {
            const suffix = result.exitCode === null || result.exitCode === undefined ? '' : ` (exit ${result.exitCode})`
            setNotice({ kind: 'error', text: `${t('noticeGateFail')}${suffix}` })
          }
        })
      }

      const clean = async () => {
        if (confirm !== 'clean') {
          setConfirm('clean')
          setNotice({ kind: 'warn', text: t('confirmClean') })
          return
        }
        await run('clean', async () => {
          const data = await call('clean', { dir })
          if (!mounted.current) return
          const result = data.result
          setOutput(result.lines ?? [])
          if (data.state !== null && data.state !== undefined) {
            setPanel(previous => ({ ...previous, state: data.state }))
          }
          setNotice({
            kind: result.ok ? 'ok' : 'error',
            text: result.ok ? t('noticeCleanDone') : t('noticeCleanFail'),
          })
        })
      }

      const button = (label, onClick, options = {}) =>
        h(
          'button',
          {
            type: 'button',
            className: `ss-btn${options.primary ? ' ss-btn--primary' : ''}${options.danger ? ' ss-btn--danger' : ''}`,
            onClick,
            disabled: options.disabled === true || busy !== '' || !hasState,
          },
          label,
        )

      const card = (title, value, tone, detail) =>
        h(
          'div',
          { key: title, className: `ss-card ss-card--${tone}` },
          h('div', { className: 'ss-card-title' }, title),
          h('div', { className: 'ss-card-value' }, value),
          detail === '' ? null : h('div', { className: 'ss-card-detail' }, detail),
        )

      const agentsTone = agentsExists && agents?.ok ? 'ok' : 'fail'
      const agentsDetail = !agentsExists
        ? t('missing')
        : (agents?.placeholders ?? 0) > 0
          ? `${agents?.placeholders} ${t('placeholders')}`
          : t('agentsDetail')

      const scriptsTone = (scripts?.count ?? 0) === 0 ? 'ok' : 'fail'
      const scriptsDetail = (scripts?.count ?? 0) === 0
        ? t('scriptsNone')
        : `${scripts?.count ?? 0} ${t('scriptCount')}: ${(scripts?.files ?? []).join(', ')}`

      const gatekeeperTone = gatekeeper?.current ? 'ok' : gatekeeper?.present ? 'warn' : 'fail'
      const gatekeeperValue = gatekeeper?.current
        ? t('gatekeeperCurrent')
        : gatekeeper?.present
          ? t('gatekeeperOutdated')
          : t('gatekeeperMissing')
      const gatekeeperDetail = gatekeeper?.present
        ? `${t('gatekeeperLimit')} ${gatekeeper?.agentsLimit ?? '?'} · ${t('gatekeeperClean')} ${gatekeeper?.supportsClean ? t('yes') : t('no')}`
        : t('gatekeeperMissing')

      const missingWeb = []
      if (web?.applicable === true) {
        if (!web.hasVite) missingWeb.push('vite')
        if (!web.hasTypescript) missingWeb.push('typescript')
        if (!web.hasVitest) missingWeb.push('vitest')
        if (!web.strict) missingWeb.push('strict: true')
      }
      const webTone = web?.applicable !== true ? 'muted' : web?.ok ? 'ok' : 'warn'
      const webValue = web?.applicable !== true
        ? t('notApplicable')
        : web?.ok
          ? t('webOk')
          : t('webWarn')
      const webDetail = web?.applicable !== true
        ? ''
        : web?.ok
          ? ''
          : `${t('webMissing')}: ${missingWeb.join(', ')}`

      const filesTone = missing.length === 0 ? 'ok' : 'fail'
      const filesDetail = missing.length === 0
        ? t('allPresent')
        : `${t('missing')}: ${missing.join(', ')}`

      const options = workspaces.map(workspace =>
        h(
          'option',
          { key: workspace.id, value: workspace.path },
          `${workspace.title !== '' ? workspace.title : lastSegment(workspace.path)} — ${workspace.path}`,
        ),
      )
      if (dir !== '' && !workspaces.some(workspace => workspace.path === dir)) {
        options.unshift(h('option', { key: dir, value: dir }, dir))
      }

      return h(
        'section',
        { className: 'scaffold-studio' },
        h(
          'header',
          { className: 'ss-head' },
          h(
            'div',
            null,
            h('h1', { className: 'ss-title' }, t('title')),
            h('p', { className: 'ss-sub' }, t('subtitle')),
          ),
          h(
            'div',
            { className: 'ss-head-actions' },
            h(
              'label',
              { className: 'ss-workspace', htmlFor: 'ss-workspace' },
              h('span', { className: 'ss-field-label' }, t('workspace')),
              h(
                'select',
                {
                  id: 'ss-workspace',
                  className: 'ss-input',
                  value: dir,
                  disabled: busy !== '' || panel.loading,
                  onChange: event => {
                    const next = event.target.value
                    setDir(next)
                    void load(next)
                  },
                },
                options,
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'ss-btn',
                disabled: busy !== '' || panel.loading,
                onClick: () => void load(dir),
              },
              t('refresh'),
            ),
          ),
        ),
        panel.offline
          ? h('div', { className: 'ss-notice ss-notice--error', role: 'status' }, `${t('offline')} ${t('offlineHint')}`)
          : null,
        panel.loading ? h('div', { className: 'ss-muted' }, t('loading')) : null,
        panel.error !== null && !panel.offline
          ? h('div', { className: 'ss-notice ss-notice--error', role: 'status' }, `${t('error')}: ${panel.error}`)
          : null,
        hasState && !panel.offline
          ? h(
              Fragment,
              null,
              h(
                'div',
                { className: 'ss-grid' },
                card(t('files'), `${files.filter(file => file.exists).length}/${files.length}`, filesTone, filesDetail),
                card(t('agents'), `${agents?.lines ?? 0}/${agents?.limit ?? 120}`, agentsTone, agentsDetail),
                card(t('scripts'), String(scripts?.count ?? 0), scriptsTone, scriptsDetail),
                card(t('gatekeeper'), gatekeeperValue, gatekeeperTone, gatekeeperDetail),
                card(t('web'), webValue, webTone, webDetail),
                card(t('ignores'), state.ignoresIdentical ? t('yes') : t('no'), state.ignoresIdentical ? 'ok' : 'warn', state.ignoresIdentical ? t('ignoresOk') : t('ignoresWarn')),
              ),
              h(
                'section',
                { className: 'ss-panel' },
                h('h2', { className: 'ss-h2' }, t('passport')),
                h(
                  'div',
                  { className: 'ss-form' },
                  h(SelectField, {
                    id: 'ss-preset',
                    label: t('preset'),
                    value: preset,
                    onChange: applyPreset,
                    options: [
                      { value: 'custom', label: t('custom') },
                      { value: 'rust', label: t('rust') },
                      { value: 'web', label: t('webPreset') },
                      { value: 'android', label: t('android') },
                    ],
                  }),
                  h(Field, {
                    id: 'ss-stack',
                    label: t('stack'),
                    value: form.stack,
                    onChange: updateField('stack'),
                  }),
                  h(Field, {
                    id: 'ss-name',
                    label: t('name'),
                    value: form.name,
                    onChange: updateField('name'),
                  }),
                  h(Field, {
                    id: 'ss-mvp',
                    label: t('mvp'),
                    value: form.mvp,
                    onChange: updateField('mvp'),
                    multiline: true,
                    wide: true,
                  }),
                  h(Field, {
                    id: 'ss-build',
                    label: t('build'),
                    value: form.build,
                    onChange: updateField('build'),
                  }),
                  h(Field, {
                    id: 'ss-test',
                    label: t('test'),
                    value: form.test,
                    onChange: updateField('test'),
                  }),
                  h(Field, {
                    id: 'ss-run',
                    label: t('run'),
                    value: form.run,
                    onChange: updateField('run'),
                  }),
                  h(
                    'div',
                    { className: 'ss-field ss-field--wide ss-gate' },
                    h('span', { className: 'ss-field-label' }, t('gateCommand')),
                    h('code', null, 'cargo run --quiet --manifest-path tools/xtask/Cargo.toml -- verify'),
                  ),
                ),
              ),
              h(
                'section',
                { className: 'ss-panel' },
                h(
                  'div',
                  { className: 'ss-actions' },
                  agentsMissing
                    ? button(t('initialize'), initialize, { primary: true })
                    : button(t('save'), save, { primary: true, disabled: !agentsExists }),
                  button(t('repair'), repair, { disabled: !agentsExists }),
                  h('span', { className: 'ss-spacer' }),
                  button(confirm === 'gate' ? t('confirmShort') : t('updateGate'), updateGate, { danger: true }),
                  button(t('verify'), verify),
                  button(confirm === 'clean' ? t('confirmShort') : t('clean'), clean, { danger: true }),
                  busy !== '' ? h('span', { className: 'ss-busy' }, t('busy')) : null,
                ),
                notice !== null
                  ? h('div', { className: `ss-notice ss-notice--${notice.kind}`, role: 'status' }, notice.text)
                  : null,
              ),
              output !== null
                ? h(
                    'section',
                    { className: 'ss-panel' },
                    h('h2', { className: 'ss-h2' }, t('output')),
                    h('pre', { className: 'ss-output' }, output.length === 0 ? t('emptyOutput') : output.join('\n')),
                  )
                : null,
            )
          : null,
      )
    }

    /** Register the sidebar entry and the main panel. */
export const inject = ['slots', 'locale']

export function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en: EN, ru: RU }), 'scaffold-studio: dictionaries')
      const t = ctx.locale.bind(NS)

      ctx.effect(
        () =>
          ctx.slots.inject('main', () =>
            ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, ScaffoldPage),
          ),
        'scaffold-studio: main panel',
      )

      ctx.effect(
        () =>
          ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: PANEL_ID,
                order: 40,
                locale: NS,
                label: () => t('nav'),
              },
              ScaffoldIcon,
            ),
          ),
        'scaffold-studio: sidebar entry',
      )
    }
