import { readFileSync, readdirSync, rmSync, mkdirSync, writeFileSync, cpSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { parse } from 'yaml'
import { marked } from 'marked'
import { sketch } from './src/sketches.mjs'

const args = process.argv.slice(2)
const drafts = args.includes('--drafts')
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'dist'
const json = (f) => JSON.parse(readFileSync(f, 'utf8'))
const site = json('content/site.json')
const journey = json('content/journey.json')
const upcoming = json('content/upcoming.json')
const signature = json('src/signature.json')
const topics = { fmge: 'FMGE', learning: 'Study skills', health: 'Health, explained', journal: 'My journal' }
const base = site.url.replace(/\/$/, '')
const year = new Date().getFullYear()

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const articles = readdirSync('content/articles').filter((f) => f.endsWith('.md')).map((file) => {
  const m = readFileSync(join('content/articles', file), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/)
  if (!m) throw new Error(`${file}: the settings block between --- lines is missing`)
  const a = { ...parse(m[1]), body: m[2] }
  for (const k of ['title', 'slug', 'topic', 'status', 'date', 'summary']) if (!a[k]) throw new Error(`${file}: "${k}" is missing`)
  if (!topics[a.topic]) throw new Error(`${file}: topic must be one of ${Object.keys(topics).join(', ')}`)
  if (!['draft', 'published'].includes(a.status)) throw new Error(`${file}: status must be draft or published`)
  if (!/^[a-z0-9-]+$/.test(a.slug)) throw new Error(`${file}: slug may only use lowercase letters, numbers and dashes`)
  if (a.status === 'published' && a.topic === 'health' && (!a.reviewer || !a.sources?.length)) throw new Error(`${file}: a health article needs a reviewer and sources before it is published`)
  a.minutes = Math.max(1, Math.round(a.body.split(/\s+/).length / 200))
  return a
}).filter((a) => drafts || a.status === 'published').sort((a, b) => new Date(b.date) - new Date(a.date))

// "r" is the relative path back to the site root, so the site works at any address.
const nav = [['about', 'About'], ['journey', 'Journey'], ['knowledge', 'Knowledge']]
const hasContact = Boolean(site.email || site.linkedin)

function page({ path, title, description, body, type = 'website', data, index = true }) {
  const depth = path.split('/').filter(Boolean).length
  // GitHub serves the 404 page at any depth, so that one page needs full addresses.
  const r = path === '404.html' ? base + '/' : depth ? '../'.repeat(depth) : './'
  const url = `${base}/${path}`
  const full = title ? `${title} | ${site.name}` : `${site.name} | Medical journey and knowledge`
  const section = path.split('/')[0]
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description || site.description)}">
${drafts || !index ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description || site.description)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base}/images/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f7f4ee">
<link rel="icon" href="${r}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${r}fonts/PlayfairDisplay_400Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}site.css">
<script>document.documentElement.classList.add('js')</script>
<script src="${r}site.js" defer></script>
${data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${drafts ? '<p class="draft-bar">Preview with drafts. Visitors do not see this version.</p>' : ''}
<header class="header"><div class="wrap">
<a class="brand" href="${r}index.html">${esc(site.name)}</a>
<button class="menu" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" class="nav" aria-label="Main">
${nav.map(([p, l]) => `<a href="${r}${p}/index.html"${section === p ? ' aria-current="page"' : ''}>${l}</a>`).join('\n')}
<a class="btn small" href="${r}contact/index.html"${section === 'contact' ? ' aria-current="page"' : ''}>Contact</a>
</nav>
</div></header>
<main id="main">
${body(r)}
</main>
<footer class="footer"><div class="wrap">
<p><strong>${esc(site.name)}</strong><br>For learning and general information. This site does not offer medical advice or consultations.</p>
<nav aria-label="Footer"><a href="${r}standards/index.html">How I write</a><a href="${r}privacy/index.html">Privacy</a><a href="${r}contact/index.html">Contact</a></nav>
<p class="copy">© ${year} ${esc(site.name)}</p>
</div></footer>
</body>
</html>`
  const file = join(out, path, path.endsWith('.html') ? '' : 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

// The heartbeat that runs in from the left, writes her name, and carries on across the page.
function heartbeat() {
  const beat = (x) => `H${x}l7 -5 7 5h9l5 8 9 -52 10 62 7 -18h9l8 -8 9 8`
  const inn = `M-1500 -36${beat(-150)}H-28C-8 -36 0 -58 15 -78.8`
  const tail = `M324 -51.5C334 -42 342 -36 356 -36${beat(400)}H2600`
  let t = 0.75
  const strokes = signature.map((s) => {
    const dur = Math.max(0.06, s.len / 520)
    const p = `<path class="ink" pathLength="1" style="--t:${t.toFixed(2)}s;--d:${dur.toFixed(2)}s" d="${s.d}"/>`
    t += dur
    return p
  }).join('')
  return `<svg class="heartbeat" viewBox="0 -110 340 90" role="img" aria-label="Muskan, handwritten by a heartbeat line"><path class="ink line" pathLength="1" style="--t:.1s;--d:.7s" d="${inn}"/>${strokes}<path class="ink line" pathLength="1" style="--t:${t.toFixed(2)}s;--d:1.6s" d="${tail}"/></svg>`
}

const img = (r, src, alt, w, h, extra = 'loading="lazy"') => `<img src="${r}images/${src}" alt="${esc(alt)}" width="${w}" height="${h}" ${extra}>`

const timeline = (r) => `<ol class="timeline">${journey.map((m) => `<li class="stop${m.open ? ' open' : ''}${m.image ? '' : ' plain'}"><div class="stop-text"><p class="when">${esc(m.when)}</p><h3>${esc(m.title)}</h3><p>${esc(m.text)}</p></div>${m.image ? `<figure>${img(r, m.image, m.alt, 900, 1100)}</figure>` : ''}</li>`).join('')}</ol>`

const card = (r, a) => {
  const label = `${topics[a.topic]}${a.status === 'draft' ? ' (draft)' : ''}`
  return a.slug
    ? `<li class="card" data-topic="${a.topic}"><a href="${r}articles/${a.slug}/index.html">${sketch(a.sketch)}<p class="topic">${label}</p><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><p class="more">${a.minutes} min read</p></a></li>`
    : `<li class="card soon" data-topic="${a.topic}"><div>${sketch(a.sketch)}<p class="topic">${label}</p><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p><p class="more">Coming soon</p></div></li>`
}
// Until an article is approved, its topic still appears as "Coming soon", without a link.
const waiting = drafts ? [] : readdirSync('content/articles').filter((f) => f.endsWith('.md')).map((f) => parse(readFileSync(join('content/articles', f), 'utf8').split(/^---\s*$/m)[1])).filter((a) => a.status === 'draft').map(({ title, topic, summary, sketch }) => ({ title, topic, summary, sketch }))
const cards = [...articles, ...waiting, ...upcoming]

const contactBand = (r) => `<section class="band"><div class="wrap"><h2>Hiring for a hospital team, or working on something in health education?</h2><a class="btn light" href="${r}contact/index.html">Get in touch</a></div></section>`
const head = (title, text = '') => `<div class="page-head"><div class="wrap"><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div></div>`

const person = { '@type': 'Person', name: site.name, description: site.headline, url: base + '/', image: base + '/images/share.jpg', alumniOf: 'Asian International University', knowsLanguage: ['Hindi', 'English'], ...(site.linkedin ? { sameAs: [site.linkedin] } : {}) }

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync('public', out, { recursive: true })
for (const f of ['site.css', 'site.js']) cpSync(join('src', f), join(out, f))

page({
  path: '', data: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: person },
  body: (r) => `<section class="hero"><div class="wrap">
<div class="intro">${heartbeat()}
<h1>Medicine, with a <em>human perspective.</em></h1>
<p class="lead">${esc(site.intro)}</p>
<div class="actions"><a class="btn" href="${r}journey/index.html">See my journey</a><a class="btn outline" href="${r}knowledge/index.html">Read and learn</a></div>
<p class="proof"><b>MBBS graduate.</b> Cleared the FMGE on the first attempt.</p></div>
<figure class="portrait">${img(r, 'hero.webp', 'Dr. Muskan Goyal in a white coat with a stethoscope, smiling with her arms folded', 1200, 1298, 'fetchpriority="high"')}</figure>
</div></section>
<section class="facts"><div class="wrap"><dl>${site.facts.map((f) => `<div><dt>${esc(f.key)}</dt><dd><b>${esc(f.title)}</b>${esc(f.text)}</dd></div>`).join('')}</dl></div></section>
<section class="journey"><div class="wrap"><h2 class="center">From Bharatpur to a doctor's white coat</h2>${timeline(r)}</div></section>
<section class="library"><div class="wrap"><div class="split"><h2>Things worth passing on</h2><p>Notes for students walking the same path, and clear explanations for everyone else.</p></div>
<ul class="cards">${cards.slice(0, 3).map((a) => card(r, a)).join('')}</ul>
<a class="link" href="${r}knowledge/index.html">See all topics</a></div></section>
${contactBand(r)}`
})

page({
  path: 'about/', title: 'About', description: `${site.name}: ${site.headline}, based in ${site.region}.`,
  body: (r) => `${head('About Muskan')}
<section><div class="wrap about"><figure>${img(r, 'about.webp', 'Muskan seated, wearing a cream suit and her nameplate', 1000, 1334, '')}</figure>
<div>${site.about.map((p) => `<p class="lead">${esc(p)}</p>`).join('')}
<h2>What I bring to a team</h2><ul class="ticks">${site.skills.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
<dl class="mini"><div><dt>Based in</dt><dd>${esc(site.region)}</dd></div><div><dt>Languages</dt><dd>${esc(site.languages)}</dd></div></dl>
<a class="link" href="${r}journey/index.html">See my journey</a></div></div></section>
${contactBand(r)}`
})

page({
  path: 'journey/', title: 'Journey', description: 'School in Rajasthan, medical college in Kyrgyzstan, the FMGE, and first days in a hospital.',
  body: (r) => `${head('My journey so far', 'Scroll down and the line follows along, one beat for each milestone.')}
<section class="journey"><div class="wrap">${timeline(r)}</div></section>
${contactBand(r)}`
})

page({
  path: 'knowledge/', title: 'Knowledge', description: 'FMGE guidance, study skills and plain-language health information.',
  body: (r) => `${head('Knowledge', 'Pick a topic. Health articles are checked by a qualified reviewer before they appear here.')}
<section class="library"><div class="wrap"><div class="filters" role="group" aria-label="Filter by topic"><button aria-pressed="true" data-filter="all">Everything</button>${Object.entries(topics).filter(([k]) => cards.some((c) => c.topic === k)).map(([k, l]) => `<button aria-pressed="false" data-filter="${k}">${l}</button>`).join('')}</div>
<ul class="cards">${cards.map((a) => card(r, a)).join('')}</ul></div></section>`
})

for (const a of articles) page({
  path: `articles/${a.slug}/`, title: a.title, description: a.summary, type: 'article',
  data: { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.summary, datePublished: new Date(a.date).toISOString().slice(0, 10), author: person },
  body: (r) => `<article class="article"><header><a class="link back" href="${r}knowledge/index.html">All topics</a><h1>${esc(a.title)}</h1><p class="lead">${esc(a.summary)}</p>
<p class="byline">${esc(site.name)}, ${day(a.date)}. ${a.minutes} min read.${a.reviewer ? ` Reviewed by ${esc(a.reviewer)}.` : ''}</p></header>
${marked.parse(a.body)}
${a.sources?.length ? `<h2>Sources</h2><ul>${a.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>, ${esc(s.publisher)}</li>`).join('')}</ul>` : ''}
<p class="note">This is general information for learning. It does not replace advice from a doctor who knows you.</p></article>`
})

page({
  path: 'contact/', title: 'Contact', description: 'Hospital roles, academic collaboration and health education projects.',
  body: () => `${head('Get in touch', 'For hospital roles, academic work and health education projects.')}
<section><div class="wrap contact-page"><figure>${img('../', 'portrait.webp', 'Dr. Muskan Goyal in a white coat', 900, 1039, '')}</figure><div>
${hasContact ? `<ul class="channels">${site.email ? `<li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>` : ''}${site.linkedin ? `<li><a href="${esc(site.linkedin)}" rel="noopener">LinkedIn</a></li>` : ''}${site.instagram ? `<li><a href="${esc(site.instagram)}" rel="noopener">Instagram</a></li>` : ''}</ul>` : '<p class="lead">A contact address will be added here shortly.</p>'}
<h2>Please note</h2><p>I can't give medical advice, a diagnosis or appointments through this website. Please don't send medical reports or patient details. In an emergency, call 112 or go to the nearest hospital.</p></div></div></section>`
})

const text = (path, title, paras) => page({ path, title, body: () => `${head(title)}<div class="article">${paras.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}</div>` })
text('standards/', 'How I write', [
  ['Personal stories', 'Journal posts are my own experience. They never include patient names, photos or details that could identify someone.'],
  ['Health articles', 'These list their sources and are checked by a qualified reviewer before they are published.'],
  ['Corrections', 'If something is wrong or out of date, please tell me through the contact page and it will be fixed.'],
  ['What this site is not', 'It is not a clinic. Nothing here is a diagnosis, a prescription or a substitute for seeing a doctor. In an emergency in India, call 112.']
])
text('privacy/', 'Privacy', [
  ['What this site collects', 'Nothing. There are no forms, accounts, advertising or analytics on this site, and it does not set cookies.'],
  ['Hosting', 'The site is hosted on GitHub Pages. GitHub may log technical details such as IP addresses for security.'],
  ['If you write to me', 'Your message is used only to reply to you. Please do not include medical information.']
])

page({ path: '404.html', title: 'Page not found', index: false, body: () => `${head('This page has no pulse', 'The link may be old or mistyped.')}<section><div class="wrap"><a class="btn" href="${base}/">Go to the home page</a></div></section>` })

const urls = ['', 'about/', 'journey/', 'knowledge/', 'contact/', 'standards/', 'privacy/', ...articles.map((a) => `articles/${a.slug}/`)]
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${base}/${u}</loc></url>`).join('')}</urlset>\n`)
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`)
console.log(`Built ${urls.length} pages into ${out}/ (${articles.length} articles${drafts ? ', including drafts' : ''}).`)
