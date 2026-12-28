import { rmSync, mkdirSync, writeFileSync, cpSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { loadContent, day } from './lib/content.mjs'
import { layout, linker } from './lib/layout.mjs'
import { buildPages } from './lib/pages.mjs'

const args = process.argv.slice(2)
const value = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const preview = args.includes('--preview')
const out = value('--out', preview ? 'preview' : 'dist')

let content
try { content = loadContent(value('--content', 'content')) } catch (e) { console.error(e.message); process.exit(1) }
const ctx = { ...content, preview }
const base = content.site.url

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync('public', out, { recursive: true })
for (const f of ['site.css', 'site.js']) cpSync(join('src', f), join(out, f))

const pages = buildPages(ctx)
for (const page of pages) {
  const u = linker(page.path, preview)
  const file = join(out, page.path, page.path.endsWith('.html') ? '' : 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, layout(ctx, { ...page, extraHead: page.extraHead?.(u) }))
}

const listed = pages.filter((p) => p.index !== false)
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map((p) => `<url><loc>${base}/${p.path}</loc>${p.updated ? `<lastmod>${p.updated}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(out, 'robots.txt'), preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`)

const today = new Date().toISOString().slice(0, 10)
for (const a of content.articles) if (a.status === 'published' && a.review_due && day(a.review_due) < today) console.warn(`Review overdue: ${a.file} (due ${day(a.review_due)})`)
console.log(`Built ${pages.length} pages into ${out}/, ${content.articles.filter((a) => a.status === 'published').length} published articles${preview ? ', drafts included' : ''}.`)
