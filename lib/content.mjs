// Loads everything in content/ and refuses to build if a record breaks the editorial rules.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { sketchNames } from './sketches.mjs'

const json = (root, name) => JSON.parse(readFileSync(join(root, name), 'utf8'))

// Idea > Draft > Fact-check > Medical review > Approved > Published > (review due) > Archived
export const states = ['idea', 'draft', 'fact-check', 'medical-review', 'approved', 'published', 'archived']
export const publicState = (a) => (a.coming_soon ? 'Coming soon' : ['idea', 'draft'].includes(a.status) ? 'Planned' : 'Being checked')

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(day(v))
export const day = (v) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ''))
const words = (md) => md.replace(/```[\s\S]*?```|[#>*_|`\-[\]]|\(https?:[^)]*\)/g, ' ').split(/\s+/).filter(Boolean).length

export function checkArticle(a, { categories, reviewers, authors }) {
  const errors = []
  const need = (ok, message) => { if (!ok) errors.push(message) }
  for (const k of ['title', 'slug', 'category', 'status', 'author', 'summary']) need(a[k], `"${k}" is missing`)
  need(/^[a-z0-9-]+$/.test(a.slug || ''), 'slug may only use lowercase letters, numbers and dashes')
  need(states.includes(a.status), `status must be one of: ${states.join(', ')}`)
  need(['en', 'hi'].includes(a.lang), 'lang must be en or hi')
  need(authors.includes(a.author), `author "${a.author}" is not known`)
  need(!a.sketch || sketchNames.includes(a.sketch), `sketch must be one of: ${sketchNames.join(', ')}`)
  const category = categories.find((c) => c.slug === a.category)
  need(category, `category "${a.category}" is not in categories.json`)
  if (a.status !== 'published' || !category) return errors

  need(isDate(a.published), 'a published article needs "published: YYYY-MM-DD"')
  need(a.approved_by && isDate(a.approved_on), 'a published article needs "approved_by" and "approved_on"')
  if (category.review === 'owner') need(a.approved_by === a.author, 'this category must be approved by the author herself')
  if (category.review === 'medical') {
    need(reviewers.some((r) => r.id === a.reviewer && r.name && r.qualification), 'a health or medical article needs a "reviewer" listed in reviewers.json')
    need(isDate(a.reviewed), 'a health or medical article needs "reviewed: YYYY-MM-DD"')
    need(isDate(a.review_due), 'a health or medical article needs "review_due: YYYY-MM-DD"')
  }
  if (category.review === 'medical' || a.ai_assisted) {
    need(a.sources.length, 'this article needs at least one source')
    for (const s of a.sources) need(s.title && s.publisher && /^https:\/\//.test(s.url || '') && isDate(s.checked), `source "${s.title || s.url}" needs a title, publisher, https link and "checked" date`)
  }
  return errors
}

export function loadContent(root = 'content') {
  const site = json(root, 'site.json')
  const profile = json(root, 'profile.json')
  const categories = json(root, 'categories.json')
  const reviewers = json(root, 'reviewers.json')
  const media = json(root, 'media.json')
  const errors = []
  const authors = [profile.id]

  const articles = readdirSync(join(root, 'articles')).filter((f) => f.endsWith('.md')).map((file) => {
    const m = readFileSync(join(root, 'articles', file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
    if (!m) { errors.push(`${file}: the settings block between --- lines is missing`); return null }
    const a = { lang: 'en', tags: [], sources: [], ...parse(m[1]), body: m[2].trim(), file }
    a.tags ||= []; a.sources ||= []
    a.minutes = Math.max(1, Math.ceil(words(a.body) / 200))
    a.path = `${a.lang === 'hi' ? 'hi/' : ''}articles/${a.slug}/`
    errors.push(...checkArticle(a, { categories, reviewers, authors }).map((e) => `${file}: ${e}`))
    return a
  }).filter(Boolean)

  const paths = articles.map((a) => a.path)
  for (const p of paths.filter((p, i) => paths.indexOf(p) !== i)) errors.push(`two articles share the address ${p}`)
  for (const a of articles) if (a.translation_of && !articles.some((b) => b.slug === a.translation_of && b.lang !== a.lang)) errors.push(`${a.file}: translation_of "${a.translation_of}" does not match an article`)
  for (const id of ['hero', 'portrait', 'about', ...profile.milestones.map((m) => m.image).filter(Boolean)]) {
    if (!media[id]?.alt || !existsSync(`public/images/${id}.webp`)) errors.push(`media.json: image "${id}" needs an entry, alt text and a file`)
  }
  if (site.analytics.script && !site.analytics.privacyNote) errors.push('site.json: analytics needs a "privacyNote", which is shown on the Privacy page')
  if (errors.length) throw new Error('Content problems:\n- ' + errors.join('\n- '))
  return { site, profile, categories, reviewers, media, articles }
}
