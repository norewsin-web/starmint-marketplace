import { locales, translator } from './i18n.js'
import { catalog } from './catalog.js'

export const $ = (selector, root = document) => root.querySelector(selector)
export const all = (selector, root = document) => [...root.querySelectorAll(selector)]
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  )
export const icon = (name, size = 19) =>
  `<svg width="${size}" height="${size}" class="icon" aria-hidden="true"><use href="/icons.svg#${name}"/></svg>`
export const read = (key) => {
  try {
    return localStorage.getItem('mint.' + key)
  } catch {
    return null
  }
}
export const write = (key, value) => {
  try {
    localStorage.setItem('mint.' + key, value)
  } catch {}
}
export const label = (dict, value) => (Object.hasOwn(dict, value) ? dict[value] : value)
export let lang, t, data
export function setLanguage(value) {
  lang = Object.hasOwn(locales, value) ? value : 'en'
  document.documentElement.lang = lang
  t = translator(lang)
  data = catalog(lang)
  data.languages = Object.fromEntries(Object.values(locales).map((a) => [a, a]))
  write('lang', lang)
}
setLanguage(new URL(location.href).searchParams.get('lang') || read('lang'))

export const symbols = { USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥', KRW: '₩' }
export const currencies = Object.fromEntries(Object.entries(symbols).map(([k, v]) => [k, k + ' (' + v + ')']))
export const money = (n, currency) =>
  `<span class="money">${symbols[currency]}${Number(n).toLocaleString('en-US')} <small>${esc(currency)}</small></span>`
export const days = (n) => n + t(n === 1 ? 'day' : 'days')
export const dateIn = (n) => new Date(Date.now() + (8 + n * 24) * 3600000).toISOString().slice(0, 10)
export const date = (iso) =>
  new Intl.DateTimeFormat(lang, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(new Date(iso))
export const status = (p) => (p.status === 'open' && p.deadline < dateIn(0) ? 'expired' : p.status)
export const example = (p) => typeof p.id === 'string'
export const badge = (p) =>
  example(p)
    ? `<span class="sample">${t('sample')}</span>`
    : `<span class="state ${status(p)}">${t(status(p))}</span>`
export const dir = (key) => esc(label(data.directions, key))
export const tags = (dict, list) =>
  `<div class="tags">${list.map((key) => `<span>${esc(label(dict, key))}</span>`).join('')}</div>`
export const button = (act, text, cls = 'primary', symbol = '') =>
  `<button type="button" data-act="${act}" class="${cls}">${symbol ? icon(symbol) : ''}${text}</button>`
export const link = (path, text, cls = '', symbol = '') =>
  `<a href="#/${path}" class="${cls}">${symbol ? icon(symbol) : ''}${text}</a>`
export const back = (path, key) => link(path, t(key), 'back', 'arrow-left')
export const external = (url, text) =>
  `<a class="external" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${text} ${icon('external-link', 16)} <span>${esc(url)}</span></a><small>${t('thirdParty')}</small>`
export const tip = (key) => `<p class="hint">${t(key)}</p>`
export const form = (action, fields, submit, cls = '') =>
  `<form data-form="${action}" class="fields ${cls}" novalidate>${fields}
    <p class="error" role="alert"></p><button type="submit" class="primary">${t(submit)}</button></form>`
export const field = (key, input) => `<label class="field"><span>${t(key)}</span>${input}</label>`
export const input = (name, value = '', attrs = '', type = 'text', required = true) =>
  `<input name="${name}" type="${type}" value="${esc(value)}" ${attrs} ${required ? 'required' : ''}>`
export const area = (name, value = '', min = 2, max = 1500) =>
  `<textarea name="${name}" required minlength="${min}" maxlength="${max}" placeholder="${t('min')} · ${min}" rows="4">${esc(value)}</textarea>`
export const number = (name, value = '', max = 10000000, required = true) =>
  input(name, value, `min="${required ? 1 : 0}" max="${max}" inputmode="numeric"`, 'number', required)
export const options = (dict, value) =>
  Object.entries(dict)
    .map(([k, v]) => `<option value="${esc(k)}" ${k === value ? 'selected' : ''}>${esc(v)}</option>`)
    .join('')
export const select = (name, dict, value, attrs = '') =>
  `<select name="${name}" ${attrs}>${options(dict, value)}</select>`
export const check = (key, checked = false) =>
  `<label class="check"><input type="checkbox" name="${key}" ${checked ? 'checked' : ''}>${t(key)}</label>`
export const single = (name, dict, value) => {
  const custom = value && !Object.hasOwn(dict, value)
  return `<div>${field(name, select(name, { ...dict, '': t('other') }, custom ? '' : value, 'data-custom'))}
    ${input(name + 'Other', custom ? value : '', `aria-label="${t('custom')}" placeholder="${t('custom')}" maxlength="24" ${custom ? '' : 'hidden disabled'}`)}</div>`
}
export function multi(key, values = []) {
  const dict = data[key]
  const extra = values.filter((v) => !Object.hasOwn(dict, v))
  return `<fieldset><legend>${t(key)} <small>${key === 'languages' ? '' : t('multi')}</small></legend>
    <div class="choices">${Object.entries(dict)
      .map(
        ([v, text]) =>
          `<label><input type="checkbox" name="${key}" value="${esc(v)}" ${values.includes(v) ? 'checked' : ''}><span>${esc(text)}</span></label>`,
      )
      .join('')}</div>
    ${input(key + 'Other', extra.join(', '), `maxlength="380" aria-label="${t(key)} · ${t('other')}" placeholder="${t('other')} · ${t('customHint')}"`, 'text', false)}</fieldset>`
}

export function modal(key, html) {
  const dialog = $('dialog')
  dialog.innerHTML = `<div class="spread"><h2 id="dialog-title">${t(key)}</h2>
    <button aria-label="${t('close')}" class="plain" data-act="close">${icon('x', 22)}</button></div>${html}`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
let timer
export function toast(text) {
  clearTimeout(timer)
  $('#toast').textContent = text
  timer = setTimeout(() => {
    $('#toast').textContent = ''
  }, 3200)
}
export async function api(path, body, accountId) {
  const headers = { 'Accept-Language': lang }
  const config = { headers }
  if (body) {
    config.method = 'POST'
    if (accountId) headers['X-Account-Id'] = String(accountId)
    headers['Content-Type'] = 'application/json'
    config.body = JSON.stringify(body)
  }
  let res, result
  try {
    res = await fetch('/api/' + path, config)
    result = await res.json()
  } catch {
    throw new Error(t('offline'))
  }
  if (!res.ok) throw Object.assign(new Error(result.error), { status: res.status })
  return result
}
