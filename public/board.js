import {
  $,
  esc,
  icon,
  read,
  write,
  label,
  t,
  data,
  money,
  currencies,
  tip,
  days,
  date,
  status,
  example,
  badge,
  dir,
  tags,
  link,
  button,
  form,
  field,
  number,
  select,
  check,
  modal,
} from './ui.js'

const icons = new Map(
  Object.entries({
    agents: 'robot',
    creative: 'palette',
    apps: 'code',
    workflow: 'topology-star',
    support: 'message-chatbot',
    models: 'cpu',
    data: 'chart-bar',
    commerce: 'shopping-bag',
    training: 'school',
  }),
)
const initial = () => ({
  q: '',
  category: '',
  samples: true,
  saved: false,
  onlyOpen: true,
  minimum: '',
  maximum: '',
  currency: '',
  sort: 'newest',
  identity: '',
  skills: '',
  languages: '',
  available: false,
  count: 12,
})
const preferences = { projects: initial(), talents: initial() }
let f, talent, list, page
const favorites = new Set((read('saved') || '').split(',').filter(Boolean))
const savedKey = (item) => page + '-' + item.id
const categories = () =>
  Array.from(
    new Set([
      ...Object.keys(data.directions),
      ...list.flatMap((item) => (talent ? item.directions : [item.category])),
    ]),
  )

export function board(view, rows) {
  page = view
  talent = view === 'talents'
  f = preferences[view]
  list = [...rows, ...data[view]]
  const [start, end] = t(talent ? 'talentHero' : 'hero').split('|')
  return `<section class="hero"><div class="wrap hero-inner">
    <img class="art" width="1774" height="887" src="/orbit.webp" alt="" fetchpriority="high">
    <div class="hero-copy">
      <h1>${start}<em>${end}</em></h1>
      <p>${t(talent ? 'talentLead' : 'lead')} ${link('profile', t('show') + ' ' + icon('arrow-up-right', 16), 'text-link')}</p>
      <form class="search" data-form="search">
        ${icon('search', 23)}<input name="q" type="search" maxlength="120" aria-label="${t('search')}" value="${esc(f.q)}" placeholder="${t(talent ? 'talentQuery' : 'query')}">
        <button class="primary">${t('search')}</button>
      </form>
    </div>
  </div></section>
  <section class="wrap board"><div id="toolbar">${toolbar()}</div>
    <div id="results" aria-live="polite">${results()}</div></section>`
}
function toolbar() {
  const active =
    f.currency ||
    f.minimum ||
    f.maximum ||
    !f.samples ||
    f.saved ||
    !f.onlyOpen ||
    f.available ||
    f.identity ||
    f.skills ||
    f.languages ||
    f.sort !== 'newest'
  const visible = categories().slice(0, 4)
  const more = f.category && !visible.includes(f.category)
  return `<div class="tools">
    <div class="categories">
      ${['', ...visible].map((key) => `<button type="button" data-category="${key}" class="chip" aria-pressed="${key === f.category}">${key ? dir(key) : t(talent ? 'everyone' : 'all')}</button>`).join('')}
      <button class="chip" data-act="more" aria-pressed="${!!more}">${more ? dir(f.category) : t('more')} ${icon('chevron-down', 16)}</button>
    </div>
    <button class="filter" data-act="filters" aria-pressed="${!!active}">${icon('adjustments-horizontal', 18)} ${t('filters')}</button>
  </div>`
}
export function filterDialog(more) {
  if (more) {
    modal(
      'category',
      `<div class="category-menu">${['', ...categories()]
        .map(
          (key) =>
            `<button data-category="${esc(key)}" class="category-option">${icon(icons.get(key) || 'layout-grid')}${key ? dir(key) : t(talent ? 'everyone' : 'all')} ${f.category === key ? icon('check') : ''}</button>`,
        )
        .join('')}</div>`,
    )
    return
  }
  const choose = (name, dict, values) =>
    field(
      name,
      select(
        name,
        {
          '': t('any'),
          ...Object.fromEntries(
            [...new Set([...Object.keys(dict), ...values])].map((k) => [k, label(dict, k)]),
          ),
        },
        f[name],
      ),
    )
  const content = talent
    ? choose(
        'identity',
        data.identities,
        list.map((p) => p.identity),
      ) +
      choose(
        'skills',
        data.skills,
        list.flatMap((p) => p.skills),
      ) +
      choose(
        'languages',
        data.languages,
        list.flatMap((p) => p.languages),
      ) +
      check('available', f.available)
    : field('currency', select('currency', { '': t('any'), ...currencies }, f.currency)) +
      tip('currencyHint') +
      field(
        'sort',
        select('sort', { newest: t('newest'), highest: t('highest'), lowest: t('lowest') }, f.sort),
      ) +
      `<div class="pair">${field('minimum', number('minimum', f.minimum, 1e7, false))}${field('maximum', number('maximum', f.maximum, 1e7, false))}</div>` +
      check('onlyOpen', f.onlyOpen)
  modal(
    'filters',
    form('filters', content + check('saved', f.saved) + check('samples', f.samples), 'apply') +
      button('reset', t('reset'), 'plain center'),
  )
}
export function categoryIcon(key) {
  return `<span class="tile ${icons.has(key) ? key : 'other'}">${icon(icons.get(key) || 'sparkles', 25)}</span>`
}
export function avatar(p) {
  const initials = Array.from(p.name.trim()).slice(0, 1).join('').toUpperCase()
  return `<span class="tile avatar ${icons.has(p.directions[0]) ? p.directions[0] : 'other'}">${esc(initials)}</span>`
}
function star(item) {
  const saved = favorites.has(savedKey(item))
  return `<button data-star="${item.id}" class="plain mark" aria-label="${t(saved ? 'unsave' : 'bookmark')}" aria-pressed="${saved}">${icon(saved ? 'bookmark-filled' : 'bookmark', 21)}</button>`
}
function projectCard(p) {
  return `<article class="card">
    <div class="card-top">${categoryIcon(p.category)}<span class="type">${dir(p.category)}</span>${star(p)}</div>
    <h2>${link('project/' + p.id, esc(p.title), 'cover')}</h2>
    <p class="excerpt">${esc(p.description)}</p>
    <div class="meta">${badge(p)}<span>${icon('clock', 16)}${example(p) ? days(p.days) : date(p.deadline)}</span></div>
    <div class="card-bottom">${money(p.budget, p.currency)}<span class="arrow">${icon('arrow-up-right', 20)}</span></div>
  </article>`
}
function talentCard(p) {
  return `<article class="card person">
    <div class="card-top">${avatar(p)}<div><h2>${link('talent/' + p.id, esc(p.name), 'cover')}</h2><span class="type">${esc(label(data.identities, p.identity))}</span></div>${star(p)}</div>
    <p class="excerpt">${esc(p.bio)}</p>
    ${tags(data.directions, p.directions.slice(0, 2))}
    <div class="meta">${example(p) ? badge(p) : ''}<span>${esc(p.languages.join(' · '))}</span></div>
    <div class="card-bottom"><span class="state ${p.available ? 'open' : ''}">${t(p.available ? 'available' : 'busy')}</span>
      <strong>${t('view')} ${icon('arrow-up-right', 17)}</strong></div>
  </article>`
}
function matches(p) {
  if ((!f.samples && example(p)) || (f.saved && !favorites.has(savedKey(p)))) return false
  if (talent) {
    if (
      (f.available && !p.available) ||
      (f.identity && f.identity !== p.identity) ||
      ['skills', 'languages'].some((k) => f[k] && !p[k].includes(f[k]))
    )
      return false
  } else if (
    (f.currency && p.currency !== f.currency) ||
    (f.onlyOpen && !example(p) && status(p) !== 'open') ||
    (f.minimum && p.budget < +f.minimum) ||
    (f.maximum && p.budget > +f.maximum)
  )
    return false
  const directions = talent ? p.directions : [p.category]
  if (f.category && !directions.includes(f.category)) return false
  const values = talent
    ? [
        p.name,
        p.bio,
        label(data.identities, p.identity),
        ...p.languages,
        ...p.skills.map((s) => label(data.skills, s)),
      ]
    : [p.title, p.description, p.acceptance, p.company, p.owner?.name, label(data.clientTypes, p.clientType)]
  const haystack = [...values, ...directions.map((s) => label(data.directions, s))].join(' ').toLowerCase()
  return f.q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((part) => haystack.includes(part))
}
function results() {
  const rows = list.filter(matches)
  if (f.sort !== 'newest') rows.sort((a, b) => (a.budget - b.budget) * (f.sort === 'lowest' ? 1 : -1))
  return rows.length
    ? `<div class="grid">${rows
        .slice(0, f.count)
        .map(talent ? talentCard : projectCard)
        .join('')}</div>
    ${rows.length > f.count ? button('loadMore', t('loadMore'), 'secondary center') : ''}`
    : `<div class="empty">${icon('search', 32)}<h2>${t('noResults')}</h2>${button('reset', t('reset'), 'secondary')}</div>`
}
export function updateBoard(patch) {
  Object.assign(f, { count: 12 }, patch || initial())
  $('dialog').close()
  $('.search input').value = f.q
  $('#toolbar').innerHTML = toolbar()
  $('#results').innerHTML = results()
  const current = $('.chip[aria-pressed=true]')
  if (current) current.parentElement.scrollLeft = current.offsetLeft - current.parentElement.offsetLeft - 14
}
export function handleBoard(action, el) {
  if (el?.hasAttribute('data-category')) updateBoard({ category: el.dataset.category })
  if (el?.dataset.star) {
    const id = el.dataset.star
    const item = list.find((p) => String(p.id) === id)
    const key = savedKey(item)
    if (favorites.has(key)) favorites.delete(key)
    else favorites.add(key)
    write('saved', [...favorites].join(','))
    if (f.saved) $('#results').innerHTML = results()
    else el.outerHTML = star(item)
  }
  if (action === 'filters' || action === 'more') filterDialog(action === 'more')
  if (action === 'reset') updateBoard()
  if (action === 'loadMore') updateBoard({ count: f.count + 12 })
}
