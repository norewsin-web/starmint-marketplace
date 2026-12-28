import { $, all, data, dir, days, esc, icon, link, money, read, t, write } from './ui.js'
import { mountGlass } from './glass.js'
import { categoryIcon } from './board.js'

const tour = {
  client: [
    ['postBrief', 'postText', 'file-description'],
    ['compareTalent', 'compareText', 'users'],
    ['checkResult', 'resultText', 'circle-check'],
  ],
  talent: [
    ['showWork', 'showText', 'user'],
    ['sendQuote', 'quoteText', 'send'],
    ['submitWork', 'submitText', 'link'],
  ],
}
let guide = 'client'
let batch = 0

function glassTag(project, symbol, title) {
  return `<a class="satellite" href="#/project/${project.id}" data-glass aria-label="${t('sample')} · ${esc(project.title)}" title="${esc(project.title)}">${icon(symbol, 20)}${title}</a>`
}
function artwork() {
  const [agents, video, , automation] = data.projects
  return `<div class="constellation">
    <div class="halo" aria-hidden="true"></div>
    <div class="star-trails" aria-hidden="true">
      <i></i><i></i><i></i>
    </div>
    <div class="star-core" aria-hidden="true"><img src="/crystal.webp" width="1152" height="1152" fetchpriority="high" alt=""></div>
    <div class="front-trail" aria-hidden="true"><i></i></div>
    <span class="gem" aria-hidden="true"></span><span class="gem" aria-hidden="true"></span><span class="gem" aria-hidden="true"></span>
    ${glassTag(agents, 'robot', dir('agents'))}
    ${glassTag(video, 'video', t('aiVideo'))}
    ${glassTag(automation, 'bolt', t('autoWork'))}
    <button type="button" class="motion-toggle" aria-label="${t('motionOff')}">${icon('player-pause', 15)}</button>
  </div>`
}

function examples() {
  return data.projects
    .slice(batch * 3, batch * 3 + 3)
    .map(
      (p) => `<a class="idea" href="#/project/${p.id}">
    <div class="idea-top">${categoryIcon(p.category)}<span>${dir(p.category)}</span>${icon('arrow-up-right', 19)}</div>
    <h3>${esc(p.title)}</h3>
    <div class="idea-bottom">${money(p.budget, p.currency)} <span>${icon('clock', 16)}${days(p.days)}</span></div>
  </a>`,
    )
    .join('')
}
function steps() {
  return `<ol>${tour[guide]
    .map(
      ([title, description, symbol]) => `<li>
  <span>${icon(symbol, 21)}</span><h3>${t(title)}</h3><p>${t(description)}</p></li>`,
    )
    .join('')}</ol>
  ${guide === 'client' ? link('post', t('publish'), 'primary', 'plus') : link('profile', t('show'), 'primary', 'user-plus')}`
}

export function landing() {
  return `<section class="wrap home-hero">
    <div class="hero-copy">
      <a href="https://github.com/norewsin-web/starmint-marketplace" target="_blank" rel="noopener noreferrer" class="home-label">${icon('brand-github', 18)}${t('marketTag')}${icon('arrow-up-right', 15)}</a>
      <h1>${t('heroHire')}<br><span>${t('heroFind')}</span></h1>
      <p>${t('heroIntro')}</p>
      <div class="hero-actions">
        ${link('talents', t('wantTalent') + icon('arrow-right', 19), 'primary', 'users')}
        ${link('projects', t('wantWork') + icon('arrow-right', 19), 'secondary', 'briefcase-2')}
      </div>
    </div>
    ${artwork()}
  </section>
  <section class="wrap ideas" aria-labelledby="ideas-title">
    <div class="ideas-head">
      <h2 id="ideas-title">${t('ideas')}</h2>
      <span class="examples-label">${t('examples')}</span>
      <div class="idea-buttons">
        <button type="button" aria-label="${t('previousIdeas')}" data-batch="-1">${icon('chevron-left', 19)}</button>
        <button type="button" aria-label="${t('nextIdeas')}" data-batch="1">${icon('chevron-right', 19)}</button>
      </div>
    </div>
    <div class="idea-row" aria-live="polite" aria-atomic="true">${examples()}</div>
  </section>
  <section class="wrap tour" aria-labelledby="tour-title">
    <h2 id="tour-title">${t('howItWorks')}</h2>
    <div class="tour-choice">${Object.keys(tour)
      .map(
        (k) =>
          `<button type="button" data-guide="${k}" aria-pressed="${k === guide}">${t(k === 'client' ? 'asClient' : 'asTalent')}</button>`,
      )
      .join('')}</div>
    <div class="walkthrough" aria-live="polite">${steps()}</div>
  </section>`
}
export function mountLanding() {
  const cleanup = mountGlass($('main'))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = $('.constellation')
  const toggle = $('.motion-toggle', scene)
  let paused
  function setPaused(value) {
    paused = value
    scene.classList.toggle('still', value)
    if (value) {
      scene.style.removeProperty('--yaw')
      scene.style.removeProperty('--pitch')
    }
    toggle.setAttribute('aria-label', t(value ? 'motionOn' : 'motionOff'))
    toggle.innerHTML = icon(value ? 'player-play' : 'player-pause', 15)
  }
  const preference = () => setPaused(reduced.matches || read('motion') === 'off')
  preference()
  reduced.addEventListener('change', preference)
  toggle.onclick = () => {
    setPaused(!paused)
    write('motion', paused ? 'off' : 'on')
  }
  const observer = new IntersectionObserver(([entry]) =>
    scene.classList.toggle('out-of-view', !entry.isIntersecting),
  )
  observer.observe(scene)
  const tilt = (x, y) => {
    scene.style.setProperty('--yaw', x + 'deg')
    scene.style.setProperty('--pitch', y + 'deg')
  }
  scene.onpointermove = (e) => {
    if (paused || e.pointerType !== 'mouse') return
    const { left, top, width, height } = scene.getBoundingClientRect()
    tilt(((e.clientX - left) / width - 0.5) * 21, (0.5 - (e.clientY - top) / height) * 19)
  }
  scene.onpointerleave = () => tilt(0, 0)
  for (const control of all('[data-batch]')) {
    control.onclick = () => {
      const groups = Math.ceil(data.projects.length / 3)
      const delta = Number(control.dataset.batch)
      batch = (batch + delta + groups) % groups
      $('.idea-row').innerHTML = examples()
      if (!reduced.matches)
        all('.idea').forEach((el, i) =>
          el.animate(
            [
              { opacity: 0.2, transform: `translateX(${delta * 15}px)` },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 245, fill: 'backwards', delay: i * 40 },
          ),
        )
    }
  }
  const actions = all('[data-guide]')
  for (const control of actions)
    control.onclick = () => {
      guide = control.dataset.guide
      for (const btn of actions) btn.setAttribute('aria-pressed', String(btn === control))
      $('.walkthrough').innerHTML = steps()
    }
  return () => {
    reduced.removeEventListener('change', preference)
    observer.disconnect()
    cleanup()
  }
}
