import { mountGlass } from './glass.js'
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
  dateIn,
  symbols,
  link,
  button,
  form,
  field,
  number,
  select,
  check,
  modal,
} from './ui.js'

import { mountGlobe } from './globe.js'
import { duration, summarize } from './summary.js'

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
  samples: null,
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
let cards = read('view') === 'cards'
const favorites = new Set((read('saved') || '').split(',').filter(Boolean))
const savedKey = (item) => page + '-' + item.id
const categories = () =>
  Array.from(
    new Set([
      ...Object.keys(data.directions),
      ...list.flatMap((item) => (talent ? item.directions : [item.category])),
    ]),
  )

let posted, samples, timer
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const budgets = (sort) => ['highest', 'lowest'].includes(sort)

export function showPublished(view) {
  preferences[view] = initial()
  preferences[view].samples = false
}
function chooseSource() {
  samples = f.samples ?? !posted.length
  list = samples ? data[page] : posted
}
export function board(view, rows) {
  page = view
  posted = rows
  talent = view === 'talents'
  f = preferences[view]
  chooseSource()
  const results = filtered()
  return `<section class="overview"><div class="wrap overview-inner">
    <div class="planet"><canvas aria-hidden="true"></canvas><button type="button" class="motion-toggle" aria-label="${t('pauseMotion')}"></button>
      <div class="float code-sat" data-glass aria-hidden="true">${icon('code', 34)}</div>
      <div class="float star-sat" data-glass aria-hidden="true">${icon('sparkles', 37)}</div>
    </div>
    <div class="headline"><h1>${t(talent ? 'talentBoard' : 'projectBoard').replace('AI', '<span>AI</span>')}</h1>
      <label class="source">
        ${select('source', { market: t('market'), examples: t('examples') }, samples ? 'examples' : 'market', `aria-label="${t('source')}"`)}
        <span>${t(samples ? 'examples' : 'market')}</span>${icon('chevron-down', 14)}
      </label>
    </div>
    <div class="intro"><span>${t(talent ? 'talentIntro' : 'projectIntro')}</span>
      ${link('profile', t('show') + icon('arrow-up-right', 16), 'profile-cta text-link')}</div>
    <div class="metrics" data-glass aria-live="polite" aria-atomic="true">${summary(results)}</div>
  </div></section>
  <section class="wrap board">
    <aside class="rail"><h2>${t('browseBy')}</h2><div class="directions">${rail()}</div></aside>
    <div class="results-panel">
    <div class="board-tools">
      <form class="search" data-form="search" role="search">
        ${icon('search', 20)}<input name="q" type="search" maxlength="120" aria-label="${t('search')}" value="${esc(f.q)}" placeholder="${t(talent ? 'talentQuery' : 'query')}">
        <kbd aria-hidden="true">/</kbd>
      </form>
      <div id="toolbar">${toolbar()}</div>
    </div>
    <div id="results">${directory(results)}</div></div>
  </section>`
}

function stat(key, value, unit = '', prefix = '', help = '') {
  const quantity = value == null ? '–' : Number(value).toLocaleString('en-US')
  const glyph = {
    peopleTotal: 'users',
    activeTalent: 'circle-check',
    skillTotal: 'stack-2',
    spoken: 'language',
    projectTotal: 'briefcase-2',
    medBudget: 'wallet',
    medDays: 'clock-hour-4',
  }[key]
  return `<div class="metric">
    <span class="stat-icon">${icon(glyph, 22)}</span>
    <div class="figure ${quantity.length > 7 ? 'long-number' : ''}" role="img" aria-label="${prefix}${quantity} ${unit}">
      <span aria-hidden="true">${prefix}<b data-count="${value ?? ''}" data-target="${quantity}">${quantity}</b></span>
      ${unit ? `<span class="unit">${unit}</span>` : ''}
    </div>
    <div class="metric-label">${t(key)}${help}</div>
  </div>`
}
function summary(rows) {
  const s = summarize(rows, talent, dateIn(0))
  if (talent)
    return (
      stat('peopleTotal', s.count) +
      stat('activeTalent', s.availableCount) +
      stat('skillTotal', s.skillCount) +
      stat('spoken', s.languageCount)
    )
  const note =
    s.budgetCount && s.budgetCount !== s.count
      ? `<button class="basis" type="button" data-act="basis" aria-label="${t('budgetBasis')}" title="${t('budgetBasis')}">${icon('info-circle', 15)}</button>`
      : ''
  return (
    stat('projectTotal', s.count) +
    stat('medBudget', s.medianBudget, s.currency || '', symbols[s.currency] || '', note) +
    stat('medDays', s.medianDays, s.medianDays === null ? '' : t(s.medianDays === 1 ? 'day' : 'days').trim())
  )
}
function animateStats(before = []) {
  cancelAnimationFrame(timer)
  if (motion.matches) return
  const targets = Array.from(document.querySelectorAll('.metric b'), (el, i) => ({
    el,
    start: Number(before[i]) || 0,
    end: Number(el.dataset.count),
  })).filter(({ el, start, end }) => el.dataset.count !== '' && start !== end)
  if (!targets.length) return
  const begin = performance.now(),
    total = before.length ? 360 : 760
  function draw(now) {
    const k = Math.min(1, Math.max(0, (now - begin) / total))
    for (const { el, start, end } of targets) {
      const value = start + (end - start) * (1 - (1 - k) ** 4)
      el.textContent = (k === 1 ? end : Math.round(value)).toLocaleString('en-US')
    }
    if (k < 1) timer = requestAnimationFrame(draw)
  }
  draw(begin)
}
function shortcut(event) {
  if (
    event.key === '/' &&
    !event.altKey &&
    !event.metaKey &&
    !event.ctrlKey &&
    !$('dialog').open &&
    !event.target.closest('input,select,textarea,[contenteditable]')
  ) {
    event.preventDefault()
    $('.search input').focus()
  }
}
function switchFilter(event) {
  const { name, value } = event.target
  if (name === 'source') {
    f.samples = value === 'examples'
    chooseSource()
    updateBoard({ ...initial(), samples: f.samples })
  }
  if (name === 'boardCurrency')
    updateBoard({ currency: value, minimum: '', maximum: '', sort: budgets(f.sort) ? 'newest' : f.sort })
  if (name === 'boardIdentity') updateBoard({ identity: value })
}
export function mountBoard() {
  const cleanup = mountGlass($('main'))
  const unmount = mountGlobe($('.planet canvas'))
  document.addEventListener('keydown', shortcut)
  document.addEventListener('change', switchFilter)
  animateStats()
  return () => {
    cleanup()
    unmount()
    cancelAnimationFrame(timer)
    document.removeEventListener('keydown', shortcut)
    document.removeEventListener('change', switchFilter)
  }
}
function toolbar() {
  const active =
    f.minimum || f.maximum || !f.onlyOpen || f.available || f.skills || f.languages || f.sort !== 'newest'
  const values = talent
    ? {
        '': t('identity'),
        ...data.identities,
        ...Object.fromEntries(list.map((p) => [p.identity, label(data.identities, p.identity)])),
      }
    : { '': t('filterMoney'), ...currencies }
  const value = talent ? f.identity : f.currency
  return `<button type="button" class="tool by-category" data-act="more" aria-pressed="${!!f.category}">${f.category ? `<span>${dir(f.category)}</span>` : `<span class="expanded">${t('specialties')}</span><span class="compact">${t('compactSpecialty')}</span>`}${icon('chevron-down', 16)}</button>
    <label class="tool select-tool ${value ? 'chosen' : ''}">${select(talent ? 'boardIdentity' : 'boardCurrency', values, value, `aria-label="${t(talent ? 'identity' : 'currency')}"`)}
      ${value || talent ? `<span>${esc(value ? (talent ? label(data.identities, value) : value) : values[''])}</span>` : `<span class="expanded">${t('filterMoney')}</span><span class="compact">${t('currency')}</span>`}${icon('chevron-down', 16)}</label>
    <button type="button" class="tool refine" aria-label="${t('filters')}" data-act="filters" aria-pressed="${!!active}">${icon('adjustments-horizontal', 18)} <span>${t('filters')}</span></button>
    <button type="button" class="tool saved" data-act="saved" aria-pressed="${f.saved}" aria-label="${t('saved')}" title="${t('saved')}">${icon(f.saved ? 'bookmark-filled' : 'bookmark', 18)}<span>${t('saved')}</span></button>
    <div class="modes">${['list', 'card'].map((name, i) => `<button type="button" data-act="${name}" aria-label="${t(name + 'View')}" title="${t(name + 'View')}" aria-pressed="${cards === !!i}">${icon(i ? 'layout-grid' : 'list', 19)}</button>`).join('')}</div>`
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
        select(
          'sort',
          {
            newest: t('newest'),
            shortest: t('shortest'),
            longest: t('longest'),
            highest: t('highest'),
            lowest: t('lowest'),
          },
          f.sort,
        ),
      ) +
      `<div class="pair">${field('minimum', number('minimum', f.minimum, 1e7, false))}${field('maximum', number('maximum', f.maximum, 1e7, false))}</div>` +
      check('onlyOpen', f.onlyOpen)
  modal(
    'filters',
    form('filters', content + check('saved', f.saved), 'apply') + button('reset', t('reset'), 'plain center'),
  )
}
export function categoryIcon(key) {
  return `<span class="tile ${icons.has(key) ? key : 'other'}">${icon(icons.get(key) || 'sparkles', 22)}</span>`
}
export function avatar(p) {
  const initials = Array.from(p.name.trim()).slice(0, 1).join('').toUpperCase()
  return `<span class="tile avatar ${icons.has(p.directions[0]) ? p.directions[0] : 'other'}">${esc(initials)}</span>`
}
function star(item) {
  const saved = favorites.has(savedKey(item))
  return `<button data-star="${item.id}" class="plain mark" aria-label="${t(saved ? 'unsave' : 'bookmark')}" aria-pressed="${saved}">${icon(saved ? 'bookmark-filled' : 'bookmark', 21)}</button>`
}
function rail() {
  // Facet counts ignore only the selected specialty and keep every other filter.
  const counts = new Map()
  const pool = list.filter((p) => matches(p, true))
  for (const p of pool)
    for (const key of new Set(talent ? p.directions : [p.category]))
      counts.set(key, (counts.get(key) || 0) + 1)
  const topics = categories()
  const first = topics.slice(0, 12)
  if (f.category && !first.includes(f.category)) first.push(f.category)
  return (
    ['', ...first]
      .map(
        (key) => `<button type="button" data-category="${esc(key)}" aria-pressed="${f.category === key}">
    ${icon(key ? icons.get(key) || 'sparkles' : 'layout-grid', 19)}
    <span>${key ? dir(key) : t(talent ? 'everyone' : 'all')}</span>
    <b>${key ? counts.get(key) || 0 : pool.length}</b></button>`,
      )
      .join('') + (first.length < topics.length ? button('more', t('more'), 'text-link', 'dots') : '')
  )
}
function matches(p, ignoreCategory = false) {
  if (f.saved && !favorites.has(savedKey(p))) return false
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
  if (!ignoreCategory && f.category && !directions.includes(f.category)) return false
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

function filtered() {
  const rows = list.filter((p) => matches(p))
  if (budgets(f.sort)) rows.sort((a, b) => (a.budget - b.budget) * (f.sort === 'lowest' ? 1 : -1))
  if (['shortest', 'longest'].includes(f.sort)) {
    const today = dateIn(0)
    rows.sort((a, b) => (duration(a, today) - duration(b, today)) * (f.sort === 'shortest' ? 1 : -1))
  }
  return rows
}
function projectRow(p, maxDays, today) {
  const n = duration(p, today)
  const client = p.company || label(data.clientTypes, p.clientType)
  return `<article class="row project-row">
    <div class="identity">${categoryIcon(p.category)}
      <div><h2>${link('project/' + p.id, esc(p.title), 'cover')}</h2>
        <div class="byline">${badge(p)}<span>${esc(client)}</span><span class="mobile-specialty">${dir(p.category)}</span></div>
      </div>
    </div>
    <div class="specialty">${dir(p.category)}</div>
    ${cards ? `<p class="excerpt">${esc(p.description)}</p>` : ''}
    <div class="timeline">
      <div class="duration-graph" aria-hidden="true">
        <svg viewBox="0 0 58 6"><rect width="58" height="6" rx="3"/><rect class="duration-value" width="${Math.max(1, (58 * n) / maxDays)}" height="6" rx="3"/></svg>
      </div>
      <div>${days(n)}${example(p) ? '' : `<small>${date(p.deadline)}</small>`}</div>
    </div>
    ${money(p.budget, p.currency)}
    <div class="row-end">${star(p)}${icon('chevron-right', 18)}</div>
  </article>`
}
function talentRow(p) {
  const skills = p.skills
    .slice(0, 3)
    .map((k) => esc(label(data.skills, k)))
    .join(' · ')
  return `<article class="row person">
    <div class="identity">${avatar(p)}
      <div><h2>${link('talent/' + p.id, esc(p.name), 'cover')}</h2>
        <div class="byline">${example(p) ? badge(p) : ''}<span>${esc(label(data.identities, p.identity))}</span></div>
      </div>
    </div>
    <div class="specialty"><strong>${p.directions.slice(0, 2).map(dir).join(' · ')}</strong><small>${skills}</small></div>
    ${cards ? `<p class="excerpt">${esc(p.bio)}</p>` : ''}
    <div class="working">${esc(p.languages.join(' · ')) || '–'}</div>
    <span class="availability ${p.available ? 'ready' : ''}">${t(p.available ? 'activeTalent' : 'busy')}</span>
    <div class="row-end">${star(p)}${icon('chevron-right', 18)}</div>
  </article>`
}
function sortButton(key, asc, desc) {
  return `<button type="button" data-act="${asc}" class="sort" aria-label="${t(key)} · ${t('sort')}">${t(key)}${icon(f.sort === asc ? 'arrow-up' : f.sort === desc ? 'arrow-down' : 'arrows-sort', 14)}</button>`
}
function directory(rows) {
  if (!rows.length) {
    const empty = list.length === 0
    if (!empty && !talent && !samples && f.onlyOpen && !list.some((p) => status(p) === 'open')) {
      return `<div class="empty">${icon('briefcase', 30)}<h2>${t('noneOpen')}</h2>
        ${button('allStatuses', t('pastProjects'), 'secondary')}${button('examples', t('browseExamples'), 'text-link')}</div>`
    }
    return `<div class="empty">${icon(empty ? 'briefcase' : 'search', 30)}
      <h2>${t(empty ? (talent ? 'noProfile' : 'noProject') : 'noResults')}</h2>
      ${empty ? link(talent ? 'profile' : 'post', t(talent ? 'show' : 'publish'), 'primary') + button('examples', t('browseExamples'), 'text-link') : button('reset', t('reset'), 'secondary')}</div>`
  }
  const today = dateIn(0)
  const maxDays = talent ? 0 : Math.max(1, ...rows.map((p) => duration(p, today)))
  const header = talent
    ? `<span>${t('profileTitle')}</span><span>${t('directions')}</span><span>${t('spoken')}</span><span>${t('status')}</span>`
    : `<span>${t('task')}</span><span>${t('category')}</span><div title="${t('lengthInfo')}">${sortButton('durationCol', 'shortest', 'longest')}</div>${sortButton('budget', 'lowest', 'highest')}`
  return `<div class="directory ${cards ? 'cards' : ''} ${talent ? 'talent-view' : 'project-view'}">
      <div class="columns">${header}</div>
      ${rows
        .slice(0, f.count)
        .map((p) => (talent ? talentRow(p) : projectRow(p, maxDays, today)))
        .join('')}
    </div>${rows.length > f.count ? button('loadMore', t('loadMore'), 'secondary center') : ''}`
}

export function updateBoard(patch) {
  const slot = [...document.querySelectorAll('.directions button')].indexOf(document.activeElement)
  const focused = document.activeElement.dataset.act
  const selection = document.activeElement.name
  const previous = Array.from(document.querySelectorAll('.metric b'), (el) => el.dataset.count)
  const oldCurrency = $('.metric:nth-child(2) .unit')?.textContent
  Object.assign(f, { count: 12 }, patch || { ...initial(), samples: f.samples })
  $('dialog').close()
  if ($('.search input').value !== f.q) $('.search input').value = f.q
  const rows = filtered()
  $('.source span').textContent = t(samples ? 'examples' : 'market')
  $('.source select').value = samples ? 'examples' : 'market'
  $('.metrics').innerHTML = summary(rows)
  if (oldCurrency !== $('.metric:nth-child(2) .unit')?.textContent) previous[1] = 0
  animateStats(previous)
  $('#toolbar').innerHTML = toolbar()
  $('.directions').innerHTML = rail()
  if (slot >= 0) $('.directions').children[slot]?.focus({ preventScroll: true })
  const oldCount = document.querySelectorAll('.directory article').length
  $('#results').innerHTML = directory(rows)
  if (!motion.matches && !Object.hasOwn(patch || {}, 'q')) {
    const start = patch?.count ? oldCount : 0
    const visible = [...document.querySelectorAll('.directory article')].slice(start, start + 12)
    visible.forEach((row, i) =>
      row.animate(
        [
          { opacity: 0.25, transform: 'translateY(7px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        { duration: 260, delay: i * 24, fill: 'backwards', easing: 'ease-out' },
      ),
    )
  }
  if (['boardCurrency', 'boardIdentity'].includes(selection))
    $('#toolbar select')?.focus({ preventScroll: true })
  if (focused && ['saved', 'lowest', 'shortest', 'list', 'card'].includes(focused))
    $(`[data-act="${focused}"]`)?.focus({ preventScroll: true })
}
export function handleBoard(action, el) {
  if (el?.hasAttribute('data-category')) updateBoard({ category: el.dataset.category })
  if (el?.dataset.star) {
    const item = list.find((p) => String(p.id) === el.dataset.star)
    const key = savedKey(item)
    if (favorites.has(key)) favorites.delete(key)
    else favorites.add(key)
    write('saved', [...favorites].join(','))
    if (f.saved) updateBoard({})
    else {
      el.outerHTML = star(item)
      const mark = $(`[data-star="${item.id}"]`)
      mark.focus({ preventScroll: true })
      if (!motion.matches)
        mark.animate([{ transform: 'scale(.78)' }, { transform: 'scale(1.16)' }, { transform: 'none' }], {
          duration: 280,
        })
    }
  }
  if (action === 'filters' || action === 'more') filterDialog(action === 'more')
  if (action === 'list' || action === 'card') {
    cards = action === 'card'
    write('view', cards ? 'cards' : 'list')
    updateBoard({ count: f.count })
  }
  if (action === 'saved') updateBoard({ saved: !f.saved })
  if (action === 'allStatuses') updateBoard({ ...initial(), samples: false, onlyOpen: false })
  if (action === 'examples') {
    f.samples = true
    chooseSource()
    updateBoard()
  }
  if (action === 'reset') updateBoard()
  if (action === 'loadMore') updateBoard({ count: f.count + 12 })
  if (action === 'basis') {
    const s = summarize(filtered(), false, dateIn(0))
    modal('medBudget', tip('budgetBasis') + `<p>${s.currency} · ${s.budgetCount} / ${s.count}</p>`)
  }
  if (action === 'shortest')
    updateBoard({ sort: f.sort === 'shortest' ? 'longest' : f.sort === 'longest' ? 'newest' : 'shortest' })
  if (action === 'lowest') {
    const rows = filtered()
    if (new Set(rows.map((p) => p.currency)).size > 1) {
      filterDialog(false)
      $('dialog [name=sort]').value = 'lowest'
      $('dialog [name=currency]').focus()
    } else
      updateBoard({
        sort: f.sort === 'lowest' ? 'highest' : f.sort === 'highest' ? 'newest' : 'lowest',
        currency: rows[0]?.currency || '',
      })
  }
}
