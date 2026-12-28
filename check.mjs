// Checks a built site: links, images, page details, and that no private or unfinished text slipped in.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { loadContent } from './lib/content.mjs'

const root = process.argv[2] || 'dist'
const { site, articles } = loadContent()
const problems = [], titles = new Map(), descriptions = new Map()
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => f.replaceAll('\\', '/'))
const read = (f) => readFileSync(join(root, f), 'utf8')
const target = (f, link) => {
  let path = link.startsWith(site.url) ? join(root, link.slice(site.url.length)) : join(root, dirname(f), link)
  path = path.replace(/[?#].*$/, '')
  return existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path
}
const once = (map, key, f, what) => { if (map.has(key)) problems.push(`${f}: same ${what} as ${map.get(key)}`); map.set(key, f) }

for (const f of files) {
  const html = read(f), say = (m) => problems.push(`${f}: ${m}`)
  const links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1])
  for (const m of html.matchAll(/(?:image)?srcset="([^"]+)"/g)) links.push(...m[1].split(',').map((s) => s.trim().split(' ')[0]))
  for (const link of links) {
    if (/^(mailto:|data:)/.test(link) || (/^https?:/.test(link) && !link.startsWith(site.url + '/'))) continue
    if (link.startsWith('#')) { if (!html.includes(`id="${link.slice(1)}"`)) say(`no element for ${link}`); continue }
    const t = target(f, link)
    if (!existsSync(t)) say(`broken link ${link}`)
    else if (link.includes('#') && !readFileSync(t, 'utf8').includes(`id="${link.split('#')[1]}"`)) say(`broken anchor ${link}`)
  }
  if ((html.match(/<h1[ >]/g) || []).length !== 1) say('needs exactly one main heading')
  const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => +m[1])
  levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) say(`heading level jumps from ${levels[i - 1]} to ${l}`) })
  for (const [tag] of html.matchAll(/<img[^>]*>/g)) if (!/ alt="[^"]+"/.test(tag) || !/ width="\d+" height="\d+"/.test(tag)) say(`image needs alt text and dimensions: ${tag.slice(0, 80)}`)
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  for (const id of ids.filter((x, i) => ids.indexOf(x) !== i)) say(`id "${id}" is used twice`)
  once(titles, html.match(/<title>(.*?)<\/title>/)[1], f, 'title')
  if (f !== '404.html') once(descriptions, html.match(/name="description" content="(.*?)"/)[1], f, 'description')
  for (const [, data] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) try { JSON.parse(data) } catch { say('structured data is not valid') }
  const canonical = html.match(/rel="canonical" href="(.*?)"/)?.[1]
  if (canonical && canonical !== `${site.url}/${f.replace(/index\.html$/, '')}`) say(`canonical points to ${canonical}`)
  if (/\+91[\s-]?\d{5}|\b[6-9]\d{9}\b/.test(html)) say('contains a phone number')
  for (const [mail] of html.matchAll(/[\w.+-]+@[\w-]+\.[\w.]+/g)) if (mail !== site.contact.email) say(`contains an email address that is not in site.json: ${mail}`)
  if (/lorem ipsum|\bTODO\b|undefined|\[object|NaN/i.test(html)) say('contains placeholder text')
}
if (root === 'dist') {
  for (const a of articles) if (a.status !== 'published' && existsSync(join(root, a.path))) problems.push(`${a.file}: an unpublished article was built`)
  for (const [, loc] of read('../' + root + '/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    const t = target('index.html', loc)
    if (!existsSync(t)) problems.push(`sitemap: ${loc} does not exist`)
    else if (/name="robots" content="noindex"/.test(readFileSync(t, 'utf8'))) problems.push(`sitemap: ${loc} is hidden from search`)
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log(`Checked ${files.length} pages in ${root}/. No problems.`)
