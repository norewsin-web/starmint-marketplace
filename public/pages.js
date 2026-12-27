import {
  $,
  esc,
  icon,
  t,
  data,
  label,
  currencies,
  money,
  days,
  date,
  dateIn,
  status,
  example,
  badge,
  dir,
  tags,
  button,
  link,
  back,
  external,
  tip,
  form,
  field,
  input,
  area,
  number,
  select,
  check,
  single,
  multi,
  modal,
} from './ui.js'
import { categoryIcon, avatar } from './board.js'

const title = (text) => `<h1>${text}</h1>`
const section = (key, body) => `<section class="block"><h2>${t(key)}</h2>${body}</section>`
const copy = (value) => `<p class="copy">${esc(value)}</p>`
const pair = (a, b) => `<div class="pair">${a}${b}</div>`
const info = (key) => `<p class="notice">${t(key)}</p>`
const url = (name, value, required) =>
  input(name, value, 'placeholder="https://" maxlength="2048"', 'url', required)
export const shell = (html) => `<div class="wrap inner">${html}</div>`
const editor = (key, content) =>
  shell(`<div class="editor">${back('workspace', 'workspace')}${title(t(key))}${content}</div>`)
const roles = (role, change = false) =>
  `<div class="roles">${['client', 'talent']
    .map((key) => {
      const content =
        icon(key === 'client' ? 'briefcase' : 'user') + t(change ? key : key === 'client' ? 'hire' : 'offer')
      return change
        ? `<button type="button" data-role="${key}" aria-pressed="${role === key}">${content}</button>`
        : `<label><input type="radio" name="role" value="${key}" ${role === key ? 'checked' : ''}><span>${content}</span></label>`
    })
    .join('')}</div>`

export function auth(register, preferred) {
  const action = register ? 'signup' : 'login'
  const intro = register
    ? roles(preferred) +
      tip('roleHelp') +
      field('name', input('name', '', 'minlength="2" maxlength="24" autocomplete="nickname"'))
    : ''
  const email = field('email', input('email', '', 'autocomplete="email" maxlength="254"', 'email'))
  const password = field(
    'password',
    input(
      'password',
      '',
      `minlength="8" maxlength="128" autocomplete="${register ? 'new' : 'current'}-password" placeholder="${t('passwordHint')}"`,
      'password',
    ),
  )
  modal(
    action,
    form(action, intro + email + password, action) +
      `<div class="switch">${t(register ? 'returning' : 'new')} ${register ? button('login', t('login'), 'text-link') : button('signup', t('signup'), 'text-link')}</div>`,
  )
}

export function postPage(template) {
  const p = data.projects.find((p) => p.id === template)
  const templates = { '': t('scratch'), ...Object.fromEntries(data.projects.map((p) => [p.id, p.title])) }
  return editor(
    'publish',
    tip('free') +
      form(
        'post',
        field('templates', select('template', templates, p?.id)) +
          pair(
            single('clientType', data.clientTypes, p?.clientType || 'company'),
            field('company', input('company', '', 'maxlength="60"', 'text', false)),
          ) +
          single('category', data.directions, p?.category || 'agents') +
          field('title', input('title', p?.title, 'minlength="4" maxlength="80"')) +
          field('description', area('description', p?.description, 10, 4000)) +
          field('acceptance', area('acceptance', p?.acceptance)) +
          field('currency', select('currency', currencies, p?.currency || 'USD')) +
          pair(
            field('budget', number('budget', p?.budget)),
            field('deadline', input('deadline', dateIn(p?.days || 14), `min="${dateIn(1)}"`, 'date')),
          ) +
          tip('visible'),
        'publish',
        'panel',
      ),
  )
}
export function profilePage(p) {
  return editor(
    p ? 'edit' : 'show',
    tip('privacy') +
      form(
        'profile',
        single('identity', data.identities, p?.identity || 'freelancer') +
          multi('skills', p?.skills) +
          multi('directions', p?.directions) +
          multi('languages', p?.languages) +
          field('bio', area('bio', p?.bio, 10)) +
          field('portfolio', url('portfolio', p?.portfolio, false)) +
          check('available', p?.available ?? true) +
          check('published', p?.published),
        'save',
        'panel',
      ),
  )
}
export function workspace(user, work, tab) {
  const talent = user.role === 'talent'
  if (!['owned', 'applied', 'invited'].includes(tab)) tab = talent ? 'applied' : 'owned'
  const tabs = ['owned', 'applied', 'invited']
    .map((k) => link('workspace/' + k, t(k) + ` <span>${work[k].length}</span>`, k === tab ? 'selected' : ''))
    .join('')
  const list = work[tab]
    .map(
      (p) => `<a class="work-row" href="#/project/${p.id}">
    ${categoryIcon(p.category)}
    <div><h3>${esc(p.title)}</h3><small>${date(p.deadline)} · ${t('bids')} (${p.bidCount})</small></div>
    ${money(p.budget, p.currency)}${badge(p)}${icon('chevron-down')}</a>`,
    )
    .join('')
  return shell(`<div class="workspace-head"><div>${title(t('workspace'))}<p>${esc(user.name)}</p></div>
    <div>${roles(user.role, true)}${tip('roleHelp')}</div></div>
    <div class="actions">
      ${link('post', t('publish'), talent ? 'secondary' : 'primary', 'plus')}
      ${link('profile', t('show'), talent ? 'primary' : 'secondary', 'user')}
      ${button('logout', t('logout'), 'plain', 'logout')}
    </div>
    <div class="panel work"><div class="tabs">${tabs}</div>
      ${
        list ||
        `<div class="empty">${icon('briefcase', 30)}<h2>${t('empty')}</h2>
        ${tab === 'owned' ? link('post', t('publish'), 'text-link') : link('projects', t('projects'), 'text-link')}</div>`
      }
    </div>`)
}
export function talentPage(p, user) {
  const own = user?.id === p.id
  return shell(
    back('talents', 'talents') +
      `<div class="detail"><article class="panel">
    <div class="who">${avatar(p)}<div>${title(esc(p.name))}${esc(label(data.identities, p.identity))}</div></div>
    ${section('bio', copy(p.bio))}${section('skills', tags(data.skills, p.skills))}
    ${section('directions', tags(data.directions, p.directions))}
    ${p.languages.length ? section('languages', tags(data.languages, p.languages)) : ''}
    ${p.portfolio ? section('visit', external(p.portfolio, t('visit'))) : ''}
    </article><aside class="panel">
      ${example(p) ? info('sampleInfo') : `<h3>${t(p.available ? 'available' : 'busy')}</h3>`}
      ${
        own
          ? link('profile', t('edit'), 'primary')
          : example(p)
            ? link('profile', t('show'), 'primary')
            : p.available
              ? button('invite', t('invite'), 'primary', 'user-plus')
              : ''
      }
      ${link('post', t('publish'), 'secondary')}
    </aside></div>`,
  )
}
export function invitation(work) {
  const projects = work.owned.filter((p) => status(p) === 'open')
  modal(
    'invite',
    projects.length
      ? form(
          'invite',
          tip('inviteHelp') +
            field('owned', select('project', Object.fromEntries(projects.map((p) => [p.id, p.title])))),
          'invite',
        )
      : tip('inviteHelp') + link('post', t('publish'), 'primary'),
  )
}
function proposals(p, bids, owner) {
  return section(
    'bids',
    bids
      .map(
        (b) => `<div class="entry">
    <div class="spread"><h3>${esc(b.bidder.name)}</h3>${b.id === p.selectedBidId ? `<span class="state open">${t('chosen')}</span>` : ''}</div>
    ${b.bidder.listed ? link('talent/' + b.bidder.id, t('view'), 'text-link', 'user') : ''}
    <div class="quote">${money(b.amount, p.currency)} · ${days(b.days)}</div>
    ${copy(b.message)}
    ${owner && status(p) === 'open' ? button('select/' + b.id, t('select'), 'secondary') : ''}
    ${!owner && p.selectedBidId && b.id !== p.selectedBidId ? tip('declined') : ''}</div>`,
      )
      .join('') || tip('empty'),
  )
}
function submissions(deliveries) {
  return section(
    'deliveries',
    deliveries
      .map(
        (d, i) => `<article class="entry"><h3>#${i + 1} · ${date(d.createdAt)}</h3>
    ${copy(d.message)}${external(d.url, t('link'))}
    ${d.feedback ? `<div class="notice"><strong>${t('feedback')}</strong>${copy(d.feedback)}</div>` : ''}
  </article>`,
      )
      .join(''),
  )
}
export function projectPage({ project: p, bids = [], deliveries = [] }, user) {
  const sample = example(p)
  const owner = p.owner?.id === user?.id && !sample
  const selected = !owner && bids.some((b) => b.id === p.selectedBidId)
  let cta = ''
  if (sample) cta = info('sampleInfo') + link('post/' + p.id, t('use'), 'primary', 'file-description')
  else if (owner && p.status === 'review')
    cta = button('accept', t('accept'), 'primary', 'check') + button('reject', t('reject'), 'secondary')
  else if (owner && status(p) === 'open') cta = link('talents', t('talents'), 'primary', 'users')
  else if (selected && ['active', 'revision'].includes(p.status))
    cta = button('send', t('send'), 'primary', 'send')
  else if (!owner && status(p) === 'open' && !bids.length) cta = button('bid', t('bid'), 'primary', 'send')
  else cta = link('projects', t('projects'), 'secondary')
  const client = [label(data.clientTypes, p.clientType), p.company, p.owner?.name]
    .filter(Boolean)
    .map(esc)
    .join(' · ')
  return shell(`<div class="spread">${back('projects', 'projects')}${user ? link('workspace', t('workspace'), 'back', 'briefcase') : ''}</div>
    <div class="detail"><article class="panel">
      <div class="card-top">${categoryIcon(p.category)}<strong>${dir(p.category)}</strong>${badge(p)}</div>
      ${title(esc(p.title))}<p>${client}</p>
      ${section('description', copy(p.description))}${section('acceptance', copy(p.acceptance))}
      ${deliveries.length ? submissions(deliveries) : ''}
      ${owner || bids.length ? proposals(p, bids, owner) : ''}
    </article><aside class="panel">
      <div>${t('budget')}<br>${money(p.budget, p.currency)}</div>
      <div>${t('deadline')}<h3>${sample ? days(p.days) : date(p.deadline)}</h3></div>
      ${sample ? '' : `<div class="spread">${t('bids')}<b>${p.bidCount}</b></div>`}
      ${cta}${tip('free')}
    </aside></div>`)
}
export function transactionDialog(key, id, { bids, project: p }) {
  let content
  if (key === 'bid')
    content =
      `<strong>${t('budget')} · ${money(p.budget, p.currency)}</strong>` +
      pair(field('amount', number('amount')), field('duration', number('days', '', 365))) +
      field('proposal', area('message', '', 5))
  if (key === 'send') content = field('link', url('url', '', true)) + field('notes', area('message'))
  if (key === 'select') {
    const b = bids.find((b) => b.id === Number(id))
    content =
      `<h3>${esc(b.bidder.name)} · ${money(b.amount, p.currency)} · ${days(b.days)}</h3>` +
      input('bidId', b.id, '', 'hidden') +
      info('irreversible')
  }
  if (key === 'reject') content = field('feedback', area('feedback'))
  if (key === 'accept') content = info('completeHint')
  modal(key, form(key, content + tip('free'), key === 'select' ? 'confirm' : key))
}
