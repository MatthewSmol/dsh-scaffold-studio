/**
 * Scaffold Studio — browser half.
 *
 * One left-sidebar entry and one minimal screen: a project name, a target
 * directory (with the Host's native folder picker when it is available), one
 * Create button, and a plain status area. English and Russian dictionaries
 * are registered through the DSH locale service, so the panel follows the
 * language chosen in Settings and appears in the sidebar in both.
 */
import { createElement as h, useEffect, useState } from 'react'

const NS = 'scaffold-studio'
const PANEL_ID = 'scaffold-studio'
const STYLE_ID = 'scaffold-studio-styles'

const en = {
  nav: 'Scaffold',
  title: 'New project',
  subtitle: 'Copy the scaffold template into a new folder.',
  name: 'Project name',
  nameHint: 'Folder name to create',
  target: 'Target directory',
  targetHint: 'Parent folder; the project is created inside it',
  pick: 'Select folder…',
  pickFailed: 'Could not open the folder picker',
  create: 'Create project',
  creating: 'Creating…',
  created: 'Project created at:',
  createdFiles: 'Files:',
  failed: 'Failed:',
  emptyStatus: 'Enter a project name and a target directory.',
  offline: 'The page has no Scaffold Studio binding. Reload after restarting the plugin.',
  emptyField: 'Project name and target directory are both required.',
  invalidName: 'Use a single folder name without slashes or two dots.',
  targetNotEmpty: 'The destination folder already exists and is not empty. Nothing was overwritten.',
}

const zh = {
  nav: '脚手架',
  title: '新建项目',
  subtitle: '将脚手架模板复制到一个新文件夹。',
  name: '项目名称',
  nameHint: '要创建的文件夹名称',
  target: '目标目录',
  targetHint: '父文件夹；项目将在其中创建',
  pick: '选择文件夹…',
  pickFailed: '无法打开文件夹选择器',
  create: '创建项目',
  creating: '正在创建…',
  created: '项目已创建于：',
  createdFiles: '文件数：',
  failed: '失败：',
  emptyStatus: '请输入项目名称和目标目录。',
  offline: '页面没有 Scaffold Studio 绑定。重启插件后重新加载。',
  emptyField: '项目名称和目标目录都必须填写。',
  invalidName: '请使用单个文件夹名称，不要包含斜杠或两个点。',
  targetNotEmpty: '目标文件夹已存在且不为空，未覆盖任何内容。',
}

const ru = {
  nav: 'Каркас',
  title: 'Новый проект',
  subtitle: 'Копирует шаблон каркаса в новую папку.',
  name: 'Имя проекта',
  nameHint: 'Имя создаваемой папки',
  target: 'Целевая папка',
  targetHint: 'Родительская папка; проект создаётся внутри неё',
  pick: 'Выбрать папку…',
  pickFailed: 'Не удалось открыть выбор папки',
  create: 'Создать проект',
  creating: 'Создание…',
  created: 'Проект создан по пути:',
  createdFiles: 'Файлов:',
  failed: 'Ошибка:',
  emptyStatus: 'Введите имя проекта и целевую папку.',
  offline: 'На странице нет привязки Scaffold Studio. Перезагрузите после перезапуска плагина.',
  emptyField: 'Нужны и имя проекта, и целевая папка.',
  invalidName: 'Укажите одно имя папки без слэшей и двух точек.',
  targetNotEmpty: 'Целевая папка уже существует и не пуста. Ничего не перезаписано.',
}

const STYLES = `
.ss-root { display: flex; flex-direction: column; gap: 18px; max-width: 720px; padding: 24px 4px; }
.ss-head h1 { margin: 0 0 4px; font-size: 18px; font-weight: 650; }
.ss-head p { margin: 0; opacity: .65; font-size: 13px; }
.ss-form { display: flex; flex-direction: column; gap: 16px; }
.ss-field { display: flex; flex-direction: column; gap: 6px; }
.ss-label { font-size: 12px; font-weight: 600; opacity: .8; }
.ss-row { display: flex; gap: 8px; align-items: center; }
.ss-input { flex: 1; padding: 8px 10px; border-radius: 8px; border: 1px solid rgba(127,127,127,.35);
  background: transparent; color: inherit; font: inherit; font-size: 14px; }
.ss-input:focus { outline: 2px solid rgba(47,111,235,.55); outline-offset: 1px; }
.ss-hint { font-size: 11px; opacity: .55; }
.ss-button { padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(127,127,127,.35);
  background: transparent; color: inherit; font: inherit; font-size: 13px; cursor: pointer; white-space: nowrap; }
.ss-button:hover:not(:disabled) { border-color: rgba(47,111,235,.7); }
.ss-button:disabled { opacity: .5; cursor: default; }
.ss-primary { background: #2f6feb; border-color: #2f6feb; color: #fff; font-weight: 600; }
.ss-primary:hover:not(:disabled) { background: #2559c4; border-color: #2559c4; }
.ss-status { min-height: 62px; margin: 0; padding: 10px 12px; border-radius: 8px; font-size: 13px;
  line-height: 1.5; white-space: pre-wrap; word-break: break-word;
  background: rgba(127,127,127,.1); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.ss-status--error { background: rgba(214,64,64,.12); color: #d64040; }
.ss-status--ok { background: rgba(38,160,92,.12); }
`

/** Host error codes mapped onto dictionary keys. */
const ERROR_KEYS = {
  'empty-field': 'emptyField',
  'invalid-name': 'invalidName',
  'target-not-empty': 'targetNotEmpty',
}

const pageBinding = () => {
  const value = globalThis.__SCAFFOLD_STUDIO__
  if (typeof value !== 'object' || value === null) return null
  const { endpoint, token } = value
  if (typeof endpoint !== 'string' || typeof token !== 'string' || !endpoint || !token) return null
  return value
}

/** POST one operation to the Host route. */
async function call(op, body = {}) {
  const binding = pageBinding()
  if (binding === null) throw new Error('offline')
  const response = await fetch(binding.endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-scaffold-studio-token': binding.token },
    body: JSON.stringify({ op, ...body }),
    cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || data?.ok !== true) {
    const error = new Error(data?.error?.reason ?? data?.error?.message ?? `HTTP ${response.status}`)
    error.code = data?.error?.code ?? `http-${response.status}`
    throw error
  }
  return data
}

/** Left-sidebar glyph: two rails, rungs, and a check. */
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

/** The single screen; `t` comes from the slot's locale seat. */
export function ScaffoldPage(props) {
  const t = typeof props.t === 'function' ? props.t : key => en[key] ?? key
  const [projectName, setProjectName] = useState('')
  const [targetDirectory, setTargetDirectory] = useState('')
  const [pickerAvailable, setPickerAvailable] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState({ text: '', kind: '' })

  useEffect(() => {
    let cancelled = false
    call('pick-directory')
      .then(() => !cancelled && setPickerAvailable(true))
      .catch(() => !cancelled && setPickerAvailable(false))
    return () => {
      cancelled = true
    }
  }, [])

  const pick = async () => {
    try {
      const picked = await call('pick-directory')
      if (typeof picked.path === 'string' && picked.path !== '') setTargetDirectory(picked.path)
    } catch {
      setStatus({ text: t('pickFailed'), kind: 'error' })
    }
  }

  const create = async event => {
    event.preventDefault()
    setBusy(true)
    setStatus({ text: t('creating'), kind: '' })
    try {
      const created = await call('create', { projectName, targetDirectory })
      setStatus({ text: `${t('created')} ${created.path}\n${t('createdFiles')} ${created.files}`, kind: 'ok' })
    } catch (error) {
      const key = ERROR_KEYS[error.code]
      const text = key ? t(key) : `${t('failed')} ${error.message}`
      setStatus({ text, kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const statusText = status.text === '' ? t('emptyStatus') : status.text

  return h(
    'div',
    { className: 'ss-root' },
    h('header', { className: 'ss-head' }, h('h1', null, t('title')), h('p', null, t('subtitle'))),
    h(
      'form',
      { className: 'ss-form', onSubmit: create },
      h(
        'label',
        { className: 'ss-field' },
        h('span', { className: 'ss-label' }, t('name')),
        h('input', {
          className: 'ss-input',
          value: projectName,
          placeholder: t('nameHint'),
          onChange: event => setProjectName(event.target.value),
        }),
      ),
      h(
        'label',
        { className: 'ss-field' },
        h('span', { className: 'ss-label' }, t('target')),
        h(
          'span',
          { className: 'ss-row' },
          h('input', {
            className: 'ss-input',
            value: targetDirectory,
            placeholder: t('targetHint'),
            onChange: event => setTargetDirectory(event.target.value),
          }),
          pickerAvailable ? h('button', { type: 'button', className: 'ss-button', onClick: pick }, t('pick')) : null,
        ),
        h('span', { className: 'ss-hint' }, t('targetHint')),
      ),
      h('div', { className: 'ss-row' }, h('button', { type: 'submit', className: 'ss-button ss-primary', disabled: busy }, t('create'))),
    ),
    h('pre', { className: `ss-status${status.kind ? ` ss-status--${status.kind}` : ''}`, 'aria-live': 'polite' }, statusText),
  )
}

export const inject = ['slots', 'locale']

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ru }), 'scaffold-studio: dictionaries')

  ctx.effect(() => {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = STYLES
    document.head.appendChild(style)
    return () => style.remove()
  }, 'scaffold-studio: styles')

  ctx.effect(
    () => ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, ScaffoldPage)),
    'scaffold-studio: main panel',
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist', () => {
        const t = ctx.locale.bind(NS)
        return ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 40, locale: NS, label: () => t('nav') },
          ScaffoldIcon,
        )
      }),
    'scaffold-studio: sidebar entry',
  )
}
