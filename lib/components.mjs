// Reusable pieces of the pages.
import { readFileSync } from 'node:fs'
import { esc, arrow, longDate } from './layout.mjs'
import { sketch, scene } from './sketches.mjs'
import { publicState } from './content.mjs'

const signature = JSON.parse(readFileSync('src/signature.json', 'utf8'))

export const beat = '<svg class="beat" viewBox="0 0 96 40" aria-hidden="true"><path pathLength="1" d="M0 24h22l7 -5 7 5h7l4 7 8 -29 9 35 6 -13h26"/></svg>'

export const longBeat = '<svg class="long-beat" viewBox="0 0 1200 120" preserveAspectRatio="xMinYMid slice" aria-hidden="true"><path pathLength="1" d="M0 74h120l14 -10 14 10h14l8 14 16 -58 18 72 12 -28h330l14 -10 14 10h14l8 14 16 -58 18 72 12 -28h544"/></svg>'

export const link = (href, text) => `<a class="link" href="${href}">${text}${arrow}</a>`

export function picture(media, u, id, { sizes, eager = false, cls = '' }) {
  const m = media[id]
  const set = [480, 760].map((w) => `${u(`images/${id}-${w}.webp`)} ${w}w`).concat(`${u(`images/${id}.webp`)} ${m.width}w`).join(', ')
  return `<img${cls ? ` class="${cls}"` : ''} src="${u(`images/${id}-760.webp`)}" srcset="${set}" sizes="${sizes}" alt="${esc(m.alt)}" width="${m.width}" height="${m.height}" ${eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`
}

// The heartbeat that runs in from the left, writes her name, and carries on across the page.
export function heartbeat() {
  const pulse = (x) => `H${x}l7 -5 7 5h9l5 8 9 -52 10 62 7 -18h9l8 -8 9 8`
  const before = `M-1500 -36${pulse(-150)}H-28C-8 -36 0 -58 15 -78.8`
  const after = `M324 -51.5C334 -42 342 -36 356 -36${pulse(400)}H2600`
  let t = 0.35
  const strokes = signature.map((s) => {
    const dur = Math.max(0.05, s.len / 760)
    const p = `<path class="ink" pathLength="1" style="--t:${t.toFixed(2)}s;--d:${dur.toFixed(2)}s" d="${s.d}"/>`
    t += dur
    return p
  }).join('')
  return `<svg class="heartbeat" viewBox="0 -110 340 90" aria-hidden="true"><path class="ink line" pathLength="1" style="--t:0s;--d:.38s" d="${before}"/>${strokes}<path class="ink line" pathLength="1" style="--t:${t.toFixed(2)}s;--d:1.1s" d="${after}"/></svg>`
}

export const head = (title, text = '', extra = '') => `<div class="page-head"><div class="wrap">${extra}<h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div></div>`

export const crumbs = (u, items) => `<nav class="crumbs" aria-label="Breadcrumb"><ol>${items.map(([to, label]) => `<li><a href="${u(to)}">${esc(label)}</a></li>`).join('')}</ol></nav>`

const searchText = (a, category) => esc([a.title, a.summary, category.name, ...a.tags].join(' ').toLowerCase())

export function articleCard(u, a, category, level = 'h3') {
  return `<li class="card" data-item data-topic="${a.category}" data-text="${searchText(a, category)}" style="view-transition-name:item-${a.lang}-${a.slug}"><a href="${u(a.path)}"${a.lang !== 'en' ? ` lang="${a.lang}"` : ''}>${sketch(a.sketch || category.sketch)}<p class="topic">${esc(category.name)}${a.status === 'published' ? '' : ` <span class="state">${a.status}</span>`}</p><${level}>${esc(a.title)}</${level}><p>${esc(a.summary)}</p><p class="more"><span>${a.minutes} min read</span>${arrow}</p></a></li>`
}

// Topics that are not published. They are never links on the public site.
export function plannedRow(u, a, category, preview) {
  const title = preview ? `<a href="${u(a.path)}">${esc(a.title)}</a>` : esc(a.title)
  return `<li class="planned" data-item data-topic="${a.category}" data-text="${searchText(a, category)}" style="view-transition-name:item-${a.lang}-${a.slug}"><div><h3>${title}</h3><p>${esc(a.summary)}</p></div><p class="planned-meta"><span>${esc(category.short || category.name)}</span><span class="state">${preview ? a.status : publicState(a)}</span></p></li>`
}

const more = (m) => m.more ? `<details class="more-box"><summary>${esc(m.more.label)}</summary><div>${m.more.items ? `<ul>${m.more.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${m.more.text ? `<p>${esc(m.more.text)}</p>` : ''}</div></details>` : ''

export const timeline = (media, u, milestones) => `<ol class="timeline">${milestones.map((m) => `<li class="stop${m.open ? ' open' : ''}" id="${m.id}"><div class="stop-text"><p class="when">${esc(m.when)}</p><h2>${esc(m.title)}</h2><p>${esc(m.text)}</p>${more(m)}</div>${m.image ? `<figure>${picture(media, u, m.image, { sizes: '(max-width:760px) 82vw, 380px' })}</figure>` : ''}</li>`).join('')}</ol>`

export const shortJourney = (milestones) => `<ol class="short-journey">${milestones.map((m, i) => `<li style="--n:${i}" data-reveal><div class="pulse-rule">${beat}</div><p class="when">${esc(m.when)}</p><h3>${esc(m.title)}</h3></li>`).join('')}</ol>`

// Homepage: every topic as a tile. The wide ones carry a scene and a sentence, the small ones a sketch.
const wide = { 'fmge-journey': 'route', 'health-literacy': 'anatomy' }
const described = [...Object.keys(wide), 'research-explained']
export const bento = (u, categories, articles) => `<ul class="bento">${categories.map((c, i) => {
  const mine = articles.filter((a) => a.category === c.slug && a.status !== 'archived')
  const live = mine.filter((a) => a.status === 'published').length
  const note = live ? `${live} ${live === 1 ? 'article' : 'articles'}` : mine.length ? `${mine.length} planned` : ''
  return `<li class="tile t-${c.slug}" data-reveal style="--n:${i % 4}"><a href="${u(`knowledge/${c.slug}/`)}">${wide[c.slug] ? scene(wide[c.slug]) : sketch(c.sketch)}<div class="tile-text"><h3>${esc(c.name)}</h3>${described.includes(c.slug) ? `<p>${esc(c.text)}</p>` : ''}</div><p class="tile-foot"><span>${note}</span>${arrow}</p></a></li>`
}).join('')}</ul>`

// Homepage: topics still to be written, shown as blank notebook pages. Never links on the public site.
export const upcoming = (u, list, cat, preview) => `<ul class="pages">${list.map((a, i) => `<li class="page" data-reveal style="--n:${i}"><p class="state">${publicState(a)}</p><h3>${preview ? `<a href="${u(a.path)}">${esc(a.title)}</a>` : esc(a.title)}</h3><p>${esc(cat(a.category).name)}</p></li>`).join('')}</ul>`

// Every group is optional: it appears on the site as soon as its list has an entry.
const groups = [
  ['registration', 'Registration'], ['internship', 'Internship'], ['employment', 'Hospital employment'],
  ['clinicalExposure', 'Supervised clinical exposure'], ['examinations', 'Examinations'], ['education', 'Education'],
  ['postgraduate', 'Postgraduate training'], ['certifications', 'Certifications'], ['research', 'Research'],
  ['publications', 'Publications'], ['achievements', 'Achievements']
]
export const records = (list) => `<div class="records">${groups.filter(([k]) => list[k]?.length).map(([k, label]) => `<section aria-labelledby="r-${k}"><h3 id="r-${k}">${label}</h3><ul>${list[k].map((r) => `<li><div><p class="record-title">${r.url ? `<a href="${esc(r.url)}" rel="noopener">${esc(r.title)}</a>` : esc(r.title)}</p><p>${esc(r.org)}</p>${r.text ? `<p>${esc(r.text)}</p>` : ''}</div><p class="when">${esc(r.when)}</p></li>`).join('')}</ul></section>`).join('')}</div>`

export const byline = (a, profile, reviewers) => {
  const reviewer = reviewers.find((r) => r.id === a.reviewer)
  const time = (label, d) => `<div><dt>${label}</dt><dd><time datetime="${d}">${longDate(d, a.lang)}</time></dd></div>`
  return `<dl class="byline"><div><dt>Written by</dt><dd>${esc(profile.name)}</dd></div>${a.published ? time('Published', a.published) : `<div><dt>Status</dt><dd>${a.status}, not published</dd></div>`}${a.updated && a.updated !== a.published ? time('Updated', a.updated) : ''}${reviewer ? `<div><dt>Reviewed by</dt><dd>${esc(reviewer.name)}, ${esc(reviewer.qualification)}</dd></div>` : ''}${a.reviewed ? time('Last reviewed', a.reviewed) : ''}<div><dt>Reading time</dt><dd>${a.minutes} min</dd></div></dl>`
}
