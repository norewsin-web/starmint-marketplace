import { landing, mountLanding } from './home.js'
import { mountGlass } from './glass.js'
import { locales } from './i18n.js'
import {
  $,
  all,
  esc,
  icon,
  t,
  data,
  lang,
  setLanguage,
  api as request,
  link,
  button,
  select,
  toast,
} from './ui.js'
import { board, updateBoard, handleBoard, mountBoard, showPublished } from './board.js'
import {
  auth,
  shell,
  postPage,
  profilePage,
  workspace,
  projectPage,
  talentPage,
  invitation,
  transactionDialog,
} from './pages.js'

let user,
  page,
  id,
  current,
  intent,
  sequence = 0
const home = 'home'
const boardPage = () => page === 'projects' || page === 'talents'
const privatePage = () => ['profile', 'workspace', 'post'].includes(page)
const main = $('main')
const dialog = $('dialog')
let draft
let unmountView
const api = (path, body) => request(path, body, user?.id)
const sessions = typeof BroadcastChannel === 'function' ? new BroadcastChannel('starmint-session') : null
sessions?.addEventListener('message', () => {
  sequence++
  draft = null
  current = null
  user = null
  dialog.close()
  main.replaceChildren()
  chrome()
  refresh()
})

// Reflect the pointer on the glass surface, beneath the labels.
const shine = matchMedia(
  '(hover:hover) and (prefers-reduced-motion:no-preference) and (prefers-reduced-transparency:no-preference)',
)
document.addEventListener(
  'pointermove',
  (event) => {
    if (!shine.matches || event.pointerType !== 'mouse') return
    const target = event.target.closest('.header, .metrics')
    if (!target) return
    const { left, top } = target.getBoundingClientRect()
    target.style.setProperty('--glow-x', event.clientX - left + 'px')
    target.style.setProperty('--glow-y', event.clientY - top + 'px')
  },
  { passive: true },
)

let removeGlass
function chrome() {
  removeGlass?.()
  const lastActive = $('nav .active')?.getBoundingClientRect()
  const nav = [home, 'projects', 'talents', 'workspace']
    .map((k) =>
      link(
        k,
        t(k),
        page === k ||
          (k === 'projects' && page === 'project') ||
          (k === 'talents' && page === 'talent') ||
          (k === 'workspace' && privatePage())
          ? 'active'
          : '',
        { home: 'home-2', projects: 'briefcase-2', talents: 'users', workspace: 'layout-dashboard' }[k],
      ),
    )
    .join('')
  $('header').innerHTML = `<div class="wrap header" data-glass>
    <a href="#/home" class="brand" aria-label="StarMint · ${t(home)}"><img src="/star.svg" alt="" width="36" height="36">StarMint</a>
    <nav>${nav}</nav>
    <div class="account">
      <label class="locale">${icon('world', 19)}<span>${{ en: 'EN', ja: 'JA', ko: 'KO', 'zh-CN': '简中' }[lang]}</span>
        ${icon('chevron-down', 14)}${select('lang', locales, lang, `aria-label="${t('language')}"`)}</label>
      ${user ? link('workspace', esc(Array.from(user.name)[0]), 'user-icon') : button('login', t('login'), 'plain')}
      ${link('post', t('post'), 'primary', 'plus')}
    </div></div>`
  removeGlass = mountGlass($('header'))
  const active = $('nav .active')
  if (active) {
    active.setAttribute('aria-current', 'page')
    const lens = document.createElement('span')
    lens.className = 'nav-lens'
    active.prepend(lens)
    const rect = active.getBoundingClientRect()
    if (lastActive && lastActive.x !== rect.x && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const delta = lastActive.x - rect.x + (lastActive.width - rect.width) / 2
      lens.animate(
        [
          { transform: `translateX(${delta}px) scaleX(${lastActive.width / rect.width})` },
          { transform: `translateX(${delta * 0.4}px) scale(1.18, .91)`, offset: 0.34 },
          { transform: 'scale(.98, 1.02)', offset: 0.72 },
          { transform: 'none' },
        ],
        { duration: 360, easing: 'cubic-bezier(.25,.72,.28,1)' },
      )
    }
  }
  $('footer').innerHTML = `<div class="wrap foot"><strong>StarMint</strong><span>${t('free')}</span>
    <a href="https://github.com/norewsin-web/starmint-marketplace" target="_blank" rel="noopener noreferrer">${icon('brand-github', 18)} GitHub</a></div>`
}
function showAuth(register = false) {
  const preferred = page === 'post' || page === 'talents' || page === 'talent' ? 'client' : 'talent'
  auth(register, preferred)
}
function go(route) {
  if (location.hash === '#/' + route) render()
  else location.hash = '/' + route
}
function errorView(message) {
  main.innerHTML = shell(
    `<div class="empty"><h2>${esc(message)}</h2>${button('retry', t('retry'), 'primary', 'refresh')}${link(home, t(home), 'text-link')}</div>`,
  )
}
async function render({ restore = false } = {}) {
  const seq = ++sequence
  unmountView?.()
  unmountView = undefined
  dialog.close()
  ;[page = home, id] = location.hash.replace(/^#\/?/, '').split('/')
  if (!page) page = home
  document.body.classList.toggle('browsing', boardPage())
  document.body.classList.toggle('front', page === home)
  if (page === 'post' && !/^s[1-9]$/.test(id)) id = undefined
  chrome()
  const titleKey = {
    home: 'siteTitle',
    project: 'detail',
    talent: 'view',
    post: 'publish',
    profile: 'edit',
    projects: 'projects',
    talents: 'talents',
    workspace: 'workspace',
  }[page]
  document.title = 'StarMint · ' + t(typeof titleKey === 'string' ? titleKey : home)
  if (!restore) window.scrollTo(0, 0)
  main.innerHTML = '<div class="loader" role="status"></div>'
  try {
    let content
    if (privatePage() && !user) {
      main.innerHTML = shell(
        `<div class="empty"><h2>${t(titleKey)}</h2>${button('login', t('login'))}${button('signup', t('signup'), 'text-link')}</div>`,
      )
      showAuth(true)
      return
    }
    if (page === home) content = landing()
    else if (boardPage()) {
      const view = page
      const result = await api(view)
      if (seq !== sequence) return
      content = board(view, result[view])
    } else if (page === 'post') content = postPage(id)
    else if (page === 'profile') content = profilePage((await api('profile')).profile)
    else if (page === 'workspace') content = workspace(user, await api('workspace'), id)
    else if (['talent', 'project'].includes(page) && /^s?[1-9]\d{0,15}$/.test(id)) {
      if (page === 'project') {
        const result = id.startsWith('s')
          ? { project: data.projects.find((p) => p.id === id) }
          : await api('projects/' + id)
        if (seq !== sequence) return
        current = result
        if (result.project) content = projectPage(result, user)
      } else {
        const talents = id.startsWith('s') ? data.talents : (await api('talents')).talents
        const person = talents.find((p) => String(p.id) === id)
        if (person) content = talentPage(person, user)
      }
    }
    if (seq !== sequence) return
    if (content) {
      main.innerHTML = content
      if (boardPage()) unmountView = mountBoard()
      if (page === home) unmountView = mountLanding()
    } else errorView(t('missing'))
  } catch (e) {
    if (seq !== sequence) return
    if (e.status === 401) {
      user = null
      return render()
    }
    errorView(e.message)
  }
}
async function refresh() {
  try {
    user = (await api('me')).user
    await render()
  } catch (e) {
    chrome()
    errorView(e.message)
  }
}

function customInput(el) {
  const input = el.closest('.field').nextElementSibling
  input.disabled = input.hidden = !!el.value
}
async function changeLanguage(value) {
  const scroll = window.scrollY
  const before = all('main form [name]').map((el) => [el.name, el.value, el.checked, el.defaultValue])
  const hasTemplate = page === 'post' && !!id
  setLanguage(value)
  const url = new URL(location.href)
  url.searchParams.set('lang', value)
  history.replaceState(null, '', url)
  const changing = render({ restore: true })
  const seq = sequence
  $('[name=lang]').disabled = true
  await changing
  if (sequence !== seq) return
  $('[name=lang]').disabled = false
  all('main form [name]').forEach((el, i) => {
    if (before[i]?.[0] !== el.name) return
    if (el.type === 'checkbox') el.checked = before[i][2]
    else if (
      !hasTemplate ||
      !['title', 'description', 'acceptance'].includes(el.name) ||
      before[i][1] !== before[i][3]
    )
      el.value = before[i][1]
    if (el.hasAttribute('data-custom')) customInput(el)
  })
  window.scrollTo(0, scroll)
}
document.addEventListener('change', (e) => {
  const el = e.target
  if (el.name === 'lang') changeLanguage(el.value)
  if (el.hasAttribute('data-custom')) customInput(el)
  if (el.name === 'template') {
    const clientType = $('[name=clientType]').value
    const other = $('[name=clientTypeOther]').value
    const company = $('[name=company]').value
    id = el.value || undefined
    history.replaceState(null, '', location.pathname + location.search + '#/post' + (id ? '/' + id : ''))
    main.innerHTML = postPage(id)
    $('[name=company]').value = company
    if (company || other || !el.value) {
      $('[name=clientType]').value = clientType
      customInput($('[name=clientType]'))
      $('[name=clientTypeOther]').value = other
    }
  }
})
document.addEventListener('input', (e) => {
  if (e.target.name === 'q') updateBoard({ q: e.target.value })
})
async function action(el) {
  const [act, arg] = (el.dataset.act || '').split('/')
  if (act === 'close') return dialog.close()
  if (act === 'retry') return refresh()
  if (act === 'login' || act === 'signup') return showAuth(act === 'signup')
  if (act === 'logout') {
    await api('logout', {})
    sessions?.postMessage('changed')
    draft = null
    user = null
    intent = null
    return go(home)
  }
  if (el.dataset.role) {
    user = (await api('role', { role: el.dataset.role })).user
    return go('workspace')
  }
  if (boardPage()) return handleBoard(act, el)
  if (['bid', 'select', 'send', 'reject', 'accept', 'invite'].includes(act)) {
    if (!user) {
      intent = act
      return showAuth()
    }
    if (act === 'invite') {
      const work = await api('workspace')
      if (page === 'talent') invitation(work)
    } else transactionDialog(act, arg, current)
  }
}
document.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
  }
  const el = e.target.closest(
    'button[type=button],button:not([type]),button[data-star],button[data-category]',
  )
  if (el) action(el).catch((e) => (e.status === 401 ? refresh() : toast(e.message)))
  const anchor = e.target.closest('a[href^="#/"]')
  if (anchor && anchor.hash === location.hash && !e.ctrlKey && !e.metaKey) {
    e.preventDefault()
    render()
  }
})
dialog.addEventListener('close', () => {
  intent = null
})

function fieldsOf(form) {
  for (const el of form.elements) {
    if (!el.willValidate || el.validity.valid) continue
    el.focus()
    const name = el.closest('label')?.querySelector('span')?.textContent || ''
    throw new Error(name + ' · ' + (el.validity.valueMissing ? t('required') : t('invalid')))
  }
  const fd = new FormData(form)
  const body = Object.fromEntries(fd)
  for (const el of all('input[type=number]', form)) if (el.value !== '') body[el.name] = Number(el.value)
  for (const el of all('input[type=checkbox]', form)) body[el.name] = el.checked
  for (const el of all('select[data-custom]', form)) {
    if (!el.value) body[el.name] = body[el.name + 'Other']
    delete body[el.name + 'Other']
  }
  if (form.dataset.form === 'profile')
    for (const key of ['skills', 'directions', 'languages']) {
      body[key] = [
        ...new Set([
          ...fd.getAll(key),
          ...fd
            .get(key + 'Other')
            .split(/[,，、]/)
            .map((v) => v.trim())
            .filter(Boolean),
        ]),
      ]
      delete body[key + 'Other']
      if (!body[key].length && key !== 'languages') throw new Error(t(key) + ' · ' + t('multi'))
    }
  return body
}
async function submit(kind, b) {
  if (kind === 'search') {
    updateBoard({ q: b.q })
    $('.board').scrollIntoView({ block: 'nearest' })
    return
  }
  if (kind === 'filters') {
    if (
      page === 'projects' &&
      !b.currency &&
      (['highest', 'lowest'].includes(b.sort) || b.minimum || b.maximum)
    )
      throw new Error(t('currencyHint'))
    if (b.maximum && b.minimum && b.minimum > b.maximum) throw new Error(t('invalid') + ' · ' + t('maximum'))
    return updateBoard(b)
  }
  if (kind === 'signup' || kind === 'login') {
    user = (await api(kind === 'signup' ? 'register' : 'login', b)).user
    sessions?.postMessage('changed')
    const next = intent
    const recover = draft?.owner === user.id && draft.route === location.hash ? draft : null
    draft = null
    await render()
    if (recover) {
      if (recover.action) {
        const el = $(`main [data-act="${recover.action}"]`)
        if (el) await action(el)
      }
      const form = $(`form[data-form="${recover.kind}"]`)
      if (form) {
        all('[name]', form).forEach((field, i) => {
          const old = recover.fields[i]
          if (old?.name !== field.name) return
          if (field.type === 'checkbox') field.checked = old.checked
          else field.value = old.value
          if (field.hasAttribute('data-custom')) customInput(field)
        })
        return
      }
    }
    if (next) {
      const el = $(`[data-act="${next}"]`, main)
      if (el) await action(el)
    } else if (kind === 'signup' && (boardPage() || page === home))
      go(user.role === 'client' ? 'post' : 'profile')
    return
  }
  if (kind === 'post') {
    delete b.template
    const { project } = await api('projects', b)
    showPublished('projects')
    return go('project/' + project.id)
  }
  if (kind === 'profile') {
    const { profile } = await api('profile', b)
    showPublished('talents')
    toast(t('profileSaved'))
    return go(profile.published ? 'talent/' + profile.id : 'workspace')
  }
  if (kind === 'invite') {
    await api('projects/' + b.project + '/invite', { talentId: Number(id) })
    dialog.close()
    toast(t('inviteSent'))
    return
  }
  const endpoint = { bid: 'bids', select: 'select', send: 'deliver', accept: 'review', reject: 'review' }[
    kind
  ]
  if (!endpoint) return
  if (kind === 'bid') b.currency = current.project.currency
  if (kind === 'select') b.bidId = Number(b.bidId)
  if (endpoint === 'review') b.accept = kind === 'accept'
  await api('projects/' + id + '/' + endpoint, b)
  await render()
  if (kind === 'bid') toast(t('bidSent'))
}
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const form = e.target
  const submitButton = $('button[type=submit],button:not([type])', form)
  if (submitButton?.disabled) return
  const error = $('.error', form)
  if (error) error.textContent = ''
  try {
    const body = fieldsOf(form)
    if (submitButton) submitButton.disabled = true
    await submit(form.dataset.form, body)
  } catch (e) {
    if (e.status === 401 && !['login', 'signup'].includes(form.dataset.form)) {
      const kind = form.dataset.form
      if (user && ['bid', 'send', 'post', 'profile', 'reject'].includes(kind)) {
        draft = {
          owner: user.id,
          route: location.hash,
          kind,
          action: form.closest('dialog') ? kind : null,
          fields: all('[name]', form).map(({ name, value, checked }) => ({ name, value, checked })),
        }
      }
      user = null
      await render()
      showAuth()
    } else if (error) {
      error.textContent = e.message
      error.scrollIntoView({ block: 'nearest' })
    } else toast(e.message)
  } finally {
    if (submitButton) submitButton.disabled = false
  }
})
window.addEventListener('hashchange', () => render())
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refresh()
})
refresh()
