// The shared page frame, plus small helpers every page uses.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
export const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
export const longDate = (d, lang = 'en') => new Date(d).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const arrow = '<svg class="arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h21M17 1l5 5-5 5"/></svg>'

const nav = [['about/', 'About'], ['journey/', 'Journey'], ['knowledge/', 'Knowledge']]

// Relative links keep the site working at any address. "fileLinks" adds index.html so a
// preview folder can also be opened directly from disk.
export function linker(path, fileLinks) {
  const depth = path.split('/').length - 1
  const root = depth ? '../'.repeat(depth) : './'
  return (to = '') => {
    const [, page, rest] = to.match(/^([^?#]*)(.*)$/)
    const folder = page === '' || page.endsWith('/')
    return root + page + (fileLinks && folder ? 'index.html' : '') + rest
  }
}

// Changes with the file, so a returning visitor never gets a new page with an old stylesheet.
const version = (file) => createHash('sha256').update(readFileSync(`src/${file}`)).digest('hex').slice(0, 8)

export function layout({ site, preview }, { path, title, description, body, type = 'website', data = [], index = true, lang = 'en', alternates = [], extraHead = '' }) {
  const base = site.url
  const is404 = path === '404.html'
  // GitHub serves the 404 page at any depth, so that one page needs full addresses.
  const u = is404 && !preview ? (to = '') => `${base}/${to}` : linker(path, preview)
  const url = `${base}/${path}`
  const full = title ? `${title} | ${site.name}` : `${site.name} | ${site.tagline}`
  const about = description || site.description
  const hidden = preview || !index
  const ld = hidden ? [] : [data].flat()
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(about)}">
${hidden ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
${alternates.map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${base}/${a.path}">`).join('')}
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="${lang === 'hi' ? 'hi_IN' : 'en_IN'}">
<meta property="og:title" content="${esc(title || full)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${base}/images/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(site.name)}, ${esc(site.tagline)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f7f4ee">
${site.searchConsoleVerification ? `<meta name="google-site-verification" content="${esc(site.searchConsoleVerification)}">` : ''}
<link rel="icon" href="${u('favicon.svg')}" type="image/svg+xml">
${preview ? '' : ['PlayfairDisplay', 'DMSans'].map((f) => `<link rel="preload" href="${u(`fonts/${f}_400Regular.woff2`)}" as="font" type="font/woff2" crossorigin>`).join('')}
${extraHead}
<link rel="stylesheet" href="${u('site.css')}?v=${version('site.css')}">
<script>document.documentElement.classList.add('js');try{if(sessionStorage.seen)document.documentElement.classList.add('seen')}catch(e){}</script>
<script src="${u('site.js')}?v=${version('site.js')}" defer onerror="document.documentElement.classList.remove('js')"></script>
${!preview && site.analytics.script ? `<script defer src="${esc(site.analytics.script)}"${Object.entries(site.analytics.attributes).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}></script>` : ''}
${ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${preview ? '<p class="draft-bar">Review copy. It includes drafts and outlines that visitors will not see.</p>' : ''}
<header class="header"><div class="wrap">
<a class="brand" href="${u()}">${esc(site.name)}</a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" class="nav" aria-label="Main">
${nav.map(([p, l]) => `<a href="${u(p)}"${path === p ? ' aria-current="page"' : path.startsWith(p) ? ' aria-current="true"' : ''}>${l}</a>`).join('\n')}
<a class="btn small" href="${u('contact/')}"${path === 'contact/' ? ' aria-current="page"' : ''}>Contact</a>
</nav>
</div></header>
<main id="main" tabindex="-1">
${body(u)}
</main>
<footer class="footer"><div class="wrap">
<div><p class="footer-name">${esc(site.name)}</p><p>For learning and general information. This site does not offer medical advice or consultations.</p></div>
<nav aria-label="Footer"><a href="${u('knowledge/')}">Knowledge</a><a href="${u('standards/')}">How I write</a><a href="${u('privacy/')}">Privacy</a><a href="${u('contact/')}">Contact</a></nav>
</div></footer>
<p class="toast" role="status" aria-live="polite"></p>
</body>
</html>`.replace(/\n{2,}/g, '\n')
}
