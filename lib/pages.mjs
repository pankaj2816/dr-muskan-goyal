// One function per page (or family of pages). Each returns the options that layout() needs.
import { Marked } from 'marked'
import { esc, longDate, arrow } from './layout.mjs'
import { sketch } from './sketches.mjs'
import { day } from './content.mjs'
import { beat, link, picture, heartbeat, head, crumbs, articleCard, plannedRow, timeline, shortJourney, records, byline, bento, upcoming, longBeat } from './components.mjs'

const byDate = (a, b) => (b.published || '').localeCompare(a.published || '')
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>|&[^;]+;/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

export function buildPages(ctx) {
  const { site, profile, categories, reviewers, media, preview } = ctx
  const base = site.url
  const cat = (slug) => categories.find((c) => c.slug === slug)
  const all = ctx.articles.map((a) => ({ ...a, published: day(a.published), updated: day(a.updated), reviewed: day(a.reviewed) }))
  const live = all.filter((a) => a.status === 'published').sort(byDate)
  const readable = preview ? [...live, ...all.filter((a) => a.status !== 'published' && a.status !== 'archived')] : live
  const planned = all.filter((a) => !['published', 'archived'].includes(a.status)).sort((a, b) => String(a.planned).localeCompare(String(b.planned)))
  const hasContact = Boolean(site.contact.email || site.contact.linkedin)

  const person = {
    '@type': 'Person', '@id': `${base}/#muskan`, name: profile.name, description: profile.headline, url: `${base}/`,
    image: `${base}/images/portrait.webp`, knowsLanguage: profile.languages,
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'Asian International University' },
    ...(site.contact.linkedin || site.contact.instagram ? { sameAs: [site.contact.linkedin, site.contact.instagram].filter(Boolean) } : {})
  }
  const website = { '@type': 'WebSite', '@id': `${base}/#site`, name: site.name, url: `${base}/`, description: site.description, inLanguage: 'en-IN', publisher: { '@id': `${base}/#muskan` } }
  const trail = (...items) => ({ '@type': 'BreadcrumbList', itemListElement: [['', 'Home'], ...items].map(([p, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}/${p}` })) })

  const contactBand = (u) => `<section class="band"><div class="wrap"><h2>${hasContact ? 'Working on something where I could help?' : 'Hiring for a hospital team, or planning a health education project?'}</h2><a class="btn" href="${u('contact/')}">${hasContact ? 'Get in touch' : 'What you can contact me about'}</a></div></section>`

  const pages = []

  // Home
  pages.push({
    path: '', data: [website, { '@type': 'ProfilePage', '@id': `${base}/`, url: `${base}/`, name: site.name, isPartOf: { '@id': `${base}/#site` }, mainEntity: person }],
    body: (u) => `<section class="hero"><div class="wrap">
<div class="intro">${heartbeat()}
<p class="identity rise" style="--n:0"><b>${esc(profile.name)}</b><span>${esc(profile.headline)}</span></p>
<h1><span class="rise" style="--n:1">Medicine, with a</span> <em class="rise" style="--n:2">human perspective.</em></h1>
<p class="lead rise" style="--n:3">${esc(profile.intro)}</p>
<div class="actions rise" style="--n:4"><a class="btn" href="${u('knowledge/')}">Read and learn</a><a class="btn outline" href="${u('journey/')}">See my journey</a></div></div>
<figure class="portrait">${picture(media, u, 'hero', { sizes: '(max-width:760px) 88vw, 530px', eager: true })}</figure>
</div></section>
<section class="facts" aria-label="Qualifications"><dl>${profile.highlights.map((f, i) => `<div class="fact" data-reveal style="--n:${i}">${sketch(f.sketch)}<dt>${esc(f.key)}</dt><dd><b>${esc(f.title)}</b>${esc(f.text)}</dd></div>`).join('')}</dl></section>
<section class="meet"><div class="meet-photos"><figure class="mask" data-reveal>${picture(media, u, 'suit', { sizes: '(max-width:760px) 100vw, 52vw' })}</figure><figure class="mask inset" data-reveal style="--n:2">${picture(media, u, 'scrubs', { sizes: '(max-width:760px) 34vw, 240px' })}</figure></div>
<div class="meet-text"><h2>About Muskan</h2><p class="statement">${esc(profile.lines.about)}</p><p>${esc(profile.aboutShort)}</p>${link(u('about/'), 'More about me')}</div></section>
<section class="topics"><div class="wrap"><div class="split"><h2>Find your way in</h2>${link(u('knowledge/'), 'Search all')}</div>${bento(u, categories, all)}</div></section>
<section class="line" data-reveal><div class="line-text"><p>${esc(profile.lines.main)}</p>${longBeat}</div><figure>${picture(media, u, 'coat', { sizes: '(max-width:760px) 100vw, 760px' })}</figure></section>
${live.length ? `<section class="library latest"><div class="wrap"><div class="split"><h2>Latest articles</h2>${link(u('knowledge/'), 'All articles')}</div><ul class="cards">${live.slice(0, 3).map((a) => articleCard(u, a, cat(a.category))).join('')}</ul></div></section>` : ''}
${planned.length ? `<section class="soon"><div class="wrap"><div><h2>Still being written</h2><p>Not published yet.</p></div>${upcoming(u, planned.slice(0, 3), cat, preview)}</div></section>` : ''}
<section class="career"><div class="wrap"><div class="career-photos"><figure class="mask" data-reveal>${picture(media, u, 'campus', { sizes: '(max-width:760px) 60vw, 400px' })}</figure><figure class="mask" data-reveal style="--n:2">${picture(media, u, 'nameplate', { sizes: '(max-width:760px) 38vw, 250px' })}</figure></div>
<div class="career-text"><h2>From Bharatpur to a doctor's white coat</h2>${shortJourney(profile.milestones.filter((m) => m.featured).slice(0, 3))}${link(u('journey/'), 'The full journey')}</div></div></section>
<section class="next"><div class="wrap"><h2>What I'd like to work on</h2><ul class="wants">${profile.interests.map((i, n) => `<li class="want" data-reveal style="--n:${n}">${sketch(i.sketch)}<div><h3>${esc(i.title)}</h3><p>${esc(i.short)}</p></div></li>`).join('')}</ul></div></section>
<section class="invite"><div class="wrap"><div><h2>Building a team, or planning a health project?</h2><a class="btn" href="${u('contact/')}">${hasContact ? 'Get in touch' : 'What you can contact me about'}</a></div><figure data-reveal>${picture(media, u, 'stethoscope', { sizes: '(max-width:760px) 60vw, 400px' })}</figure></div></section>`,
    extraHead: (u) => `<link rel="preload" as="image" href="${u('images/hero-760.webp')}" imagesrcset="${u('images/hero-480.webp')} 480w, ${u('images/hero-760.webp')} 760w, ${u('images/hero.webp')} 1200w" imagesizes="(max-width:760px) 88vw, 530px" fetchpriority="high">`
  })

  // About
  pages.push({
    path: 'about/', title: 'About', description: `${profile.name} is an ${profile.headline.replace(',', ' who is')}, based in ${profile.region}. Education, clinical exposure, skills and interests.`,
    data: [person, trail(['about/', 'About'])],
    body: (u) => `${head('About Muskan')}
<section><div class="wrap about"><figure class="depth">${picture(media, u, 'about', { sizes: '(max-width:760px) 88vw, 500px', eager: true })}</figure>
<div>${profile.about.map((p) => `<p class="lead">${esc(p)}</p>`).join('')}
<dl class="mini"><div><dt>Based in</dt><dd>${esc(profile.region)}</dd></div><div><dt>Languages</dt><dd>${profile.languages.map(esc).join(' and ')}</dd></div></dl>
${link(u('journey/'), 'See my journey')}</div></div></section>
<section class="tint"><div class="wrap two"><h2>Qualifications and experience</h2>${records(profile.records)}</div></section>
<section><div class="wrap two"><h2>What I bring to a team</h2><div>${profile.skills.map((s, i) => `<details class="fold"${i ? '' : ' open'}><summary>${esc(s.group)}</summary><ul class="ticks">${s.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div></div></section>
<section class="interests"><div class="wrap two"><h2>Career interests</h2><dl>${profile.interests.map((i) => `<div><dt>${esc(i.title)}</dt><dd>${esc(i.text)}</dd></div>`).join('')}</dl></div></section>
${contactBand(u)}`
  })

  // Journey
  pages.push({
    path: 'journey/', title: 'Journey', description: 'School in Rajasthan, medical college in Kyrgyzstan, the FMGE on the first attempt, and first days in a hospital.',
    data: [trail(['journey/', 'Journey'])],
    body: (u) => `${head('My journey so far', 'One line, with a beat for every milestone.')}
<section class="journey"><div class="wrap">${timeline(media, u, profile.milestones)}</div></section>
<section class="tint"><div class="wrap two"><h2>The record in detail</h2>${records(profile.records)}</div></section>
${contactBand(u)}`
  })

  // Knowledge: the hub and one page per category
  const listing = (u, active) => {
    const pick = (list) => (active ? list.filter((a) => a.category === active.slug) : list)
    const shown = pick(live); const next = pick(planned)
    return `<section class="library hub" data-hub><div class="wrap">
<form class="search" role="search" action="${u('knowledge/')}"><label for="q">Search articles and topics</label><input id="q" name="q" type="search" autocomplete="off" placeholder="Try FMGE or notes"></form>
<nav class="filters" aria-label="Topics"><a href="${u('knowledge/')}" data-filter=""${active ? '' : ' aria-current="true"'}>Everything</a>${categories.map((c) => `<a href="${u(`knowledge/${c.slug}/`)}" data-filter="${c.slug}"${active?.slug === c.slug ? ' aria-current="true"' : ''}>${esc(c.short || c.name)}</a>`).join('')}</nav>
<p class="count" role="status" data-count></p>
${shown.length ? `<div data-group><h2 class="sub">Published</h2><ul class="cards">${shown.map((a) => articleCard(u, a, cat(a.category))).join('')}</ul></div>` : ''}
${next.length ? `<div data-group><h2 class="sub">In preparation</h2><p class="sub-note">Planned topics. They become articles once they are written, checked and approved.</p><ul class="planned-list">${next.map((a) => plannedRow(u, a, cat(a.category), preview)).join('')}</ul></div>` : ''}
<div class="empty" data-empty${shown.length + next.length ? ' hidden' : ''}>${sketch('flat')}<h2 class="sub">Nothing here yet</h2><p data-empty-text>${active ? `No ${esc(active.name)} articles are published or planned so far.` : 'No articles match.'}</p><a class="btn outline" href="${u('knowledge/')}" data-reset>Show everything</a></div>
</div></section>`
  }
  pages.push({
    path: 'knowledge/', title: 'Knowledge', description: 'FMGE guidance, study skills, plain-language health information and reflections from Dr. Muskan Goyal.',
    data: [{ '@type': 'CollectionPage', name: 'Knowledge', url: `${base}/knowledge/`, isPartOf: { '@id': `${base}/#site` } }, trail(['knowledge/', 'Knowledge'])],
    body: (u) => `${head('Knowledge', 'Notes for people studying medicine, and clear explanations for everyone else. Health articles are checked by a qualified reviewer before they appear.')}${listing(u)}`
  })
  for (const c of categories) pages.push({
    path: `knowledge/${c.slug}/`, title: c.name, description: `${c.text} Articles by ${profile.name}.`,
    // An empty category is useful to a visitor but not to a search engine.
    index: live.some((a) => a.category === c.slug),
    data: [{ '@type': 'CollectionPage', name: c.name, url: `${base}/knowledge/${c.slug}/`, isPartOf: { '@id': `${base}/#site` } }, trail(['knowledge/', 'Knowledge'], [`knowledge/${c.slug}/`, c.name])],
    body: (u) => `${head(esc(c.name), esc(c.text), crumbs(u, [['knowledge/', 'Knowledge']]))}${listing(u, c)}`
  })

  // Articles
  for (const a of readable) {
    const c = cat(a.category)
    const toc = []
    const md = new Marked({ renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens)
        let id = slugify(html) || `part-${toc.length + 1}`
        while (toc.some((t) => t.id === id)) id += '-2'
        if (depth === 2) toc.push({ id, html })
        return `<h${depth} id="${id}">${html}</h${depth}>\n`
      }
    } })
    const html = md.parse(a.body).replace(/<table>/g, '<div class="table" role="region" aria-label="Table" tabindex="0"><table>').replace(/<\/table>/g, '</table></div>')
    if (a.sources.length) toc.push({ id: 'sources', html: 'Sources' })
    const other = readable.filter((b) => b !== a && b.lang === a.lang)
    const score = (b) => (b.category === a.category ? 3 : 0) + b.tags.filter((t) => a.tags.includes(t)).length * 2 + (cat(b.category).for === c.for ? 1 : 0)
    const related = other.map((b) => [score(b), b]).filter(([s]) => s > 0).sort((x, y) => y[0] - x[0]).slice(0, 2).map(([, b]) => b)
    const twin = readable.find((b) => b.lang !== a.lang && (b.translation_of === a.slug || a.translation_of === b.slug))
    const reviewer = reviewers.find((r) => r.id === a.reviewer)
    pages.push({
      path: a.path, title: a.title, description: a.summary, type: 'article', lang: a.lang, updated: a.updated || a.published,
      alternates: twin ? [a, twin] : [],
      data: [{
        '@type': 'Article', headline: a.title, description: a.summary, url: `${base}/${a.path}`, mainEntityOfPage: `${base}/${a.path}`, inLanguage: a.lang === 'hi' ? 'hi-IN' : 'en-IN',
        datePublished: a.published, dateModified: a.updated || a.published, author: person, publisher: { '@id': `${base}/#muskan` }, image: `${base}/images/share.jpg`,
        articleSection: c.name, keywords: a.tags.join(', '), timeRequired: `PT${a.minutes}M`,
        ...(a.sources.length ? { citation: a.sources.map((s) => s.url) } : {}),
        ...(reviewer ? { contributor: { '@type': 'Person', name: reviewer.name, description: `Medical reviewer, ${reviewer.qualification}` } } : {})
      }, trail(['knowledge/', 'Knowledge'], [`knowledge/${c.slug}/`, c.name], [a.path, a.title])],
      extraHead: () => a.published ? `<meta property="article:published_time" content="${a.published}"><meta property="article:modified_time" content="${a.updated || a.published}"><meta property="article:section" content="${esc(c.name)}">` : '',
      body: (u) => `<div class="progress" aria-hidden="true"><span></span>${beat}</div>
<article class="article">
<header class="article-head"><div>${crumbs(u, [['knowledge/', 'Knowledge'], [`knowledge/${c.slug}/`, c.name]])}<h1>${esc(a.title)}</h1><p class="lead">${esc(a.summary)}</p>${twin ? `<p><a href="${u(twin.path)}" hreflang="${twin.lang}" lang="${twin.lang}">${twin.lang === 'hi' ? 'हिन्दी में पढ़ें' : 'Read in English'}</a></p>` : ''}</div><div class="article-art">${sketch(a.sketch || c.sketch)}</div></header>
${byline(a, profile, reviewers)}
<div class="article-grid${toc.length > 2 ? '' : ' no-toc'}">${toc.length > 2 ? `<details class="toc"><summary>In this article</summary><nav aria-label="In this article"><ol>${toc.map((t) => `<li><a href="#${t.id}">${t.html}</a></li>`).join('')}</ol></nav></details>` : ''}
<div class="prose">${html}
${a.sources.length ? `<h2 id="sources">Sources</h2><ul class="sources">${a.sources.map((s) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a><br>${esc(s.publisher)}${s.checked ? `, checked ${longDate(s.checked)}` : ''}</li>`).join('')}</ul>` : ''}
<p class="note">This is general information for learning. It does not replace advice from a doctor who knows you.</p>
<div class="article-tools"><button class="btn outline small" type="button" data-share hidden>Share this article</button><a href="${u('contact/#corrections')}">Report a correction</a></div>
<aside class="author" aria-label="About the author">${picture(media, u, 'portrait', { sizes: '88px' })}<div><p class="record-title">${esc(profile.name)}</p><p>${esc(profile.authorNote)}</p>${link(u('about/'), 'About Muskan')}</div></aside></div></div>
${related.length ? `<section class="related" aria-labelledby="related"><h2 id="related" class="sub">Read next</h2><ul class="cards two-up">${related.map((b) => articleCard(u, b, cat(b.category))).join('')}</ul></section>` : ''}
</article>`
    })
  }

  // Contact
  const purposes = [
    ['Hospital employment', 'The hospital, the role, the location and who I would report to.'],
    ['Academic collaboration', 'The project, your institution and the part you would like me to play.'],
    ['Health education', 'The audience, the language and the format you have in mind.'],
    ['Professional networking', 'Who you are and what you are working on.'],
    ['Content correction', 'The page, what is wrong, and a source if you have one.', 'corrections']
  ]
  const { email, linkedin, instagram } = site.contact
  pages.push({
    path: 'contact/', title: 'Contact', description: 'Contact Dr. Muskan Goyal about hospital roles, academic collaboration, health education projects and corrections.',
    data: [{ '@type': 'ContactPage', name: 'Contact', url: `${base}/contact/`, about: { '@id': `${base}/#muskan` } }, trail(['contact/', 'Contact'])],
    body: (u) => `${head('Get in touch', email ? 'Choose what it is about, and your email app will open with a subject line ready.' : 'What I can help with, and what to include when you write.')}
<section><div class="wrap contact-page"><figure>${picture(media, u, 'portrait', { sizes: '(max-width:760px) 88vw, 480px', eager: true })}</figure><div>
${email ? '' : '<p class="note first">A public contact address has not been added yet. It will appear here.</p>'}
<ul class="purposes">${purposes.map(([title, text, id]) => `<li${id ? ` id="${id}"` : ''}><h2>${email ? `<a href="mailto:${esc(email)}?subject=${encodeURIComponent(title)}">${title}${arrow}</a>` : title}</h2><p>${text}</p></li>`).join('')}</ul>
${linkedin || instagram ? `<p class="channels">${linkedin ? `<a href="${esc(linkedin)}" rel="me noopener">LinkedIn</a>` : ''}${instagram ? `<a href="${esc(instagram)}" rel="me noopener">Instagram</a>` : ''}</p>` : ''}
<h2 class="sub">Please don't send medical details</h2><p>I can't give medical advice, a diagnosis or appointments through this website, so please leave out reports and patient information. In an emergency, call 112 or go to the nearest hospital.</p></div></div></section>`
  })

  const text = (path, title, description, paras) => pages.push({ path, title, description, data: [trail([path, title])], body: () => `${head(title)}<div class="prose plain">${paras.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('')}</div>` })
  text('standards/', 'How I write', 'How articles on this site are written, checked, corrected and kept up to date.', [
    ['Personal stories', 'Journal and FMGE posts are my own experience. They never include patient names, photos or details that could identify someone.'],
    ['Health and medical articles', 'These list their sources and are checked by a qualified reviewer, who is named on the page. Each one has a date for its next review.'],
    ['Use of AI', 'AI tools may help with outlines and drafts. Nothing is published until a person has checked and approved it.'],
    ['Corrections', 'If something is wrong or out of date, please report it through the contact page. The article will be corrected and its date updated.'],
    ['What this site is not', 'It is not a clinic. Nothing here is a diagnosis, a prescription or a substitute for seeing a doctor. In an emergency in India, call 112.']
  ])
  text('privacy/', 'Privacy', 'What this website collects, which is close to nothing, and who hosts it.', [
    ['What this site collects', site.analytics.script ? esc(site.analytics.privacyNote) : 'Nothing about you. There are no forms that send data, no accounts, no advertising and no analytics on this site, and it does not set cookies. Your browser remembers, until you close the tab, that the opening animation has already played.'],
    ['Hosting', 'The site is hosted on GitHub Pages. GitHub may log technical details such as IP addresses for security.'],
    ['If you write to me', 'Your message is used only to reply to you. Please do not include medical information.']
  ])
  pages.push({ path: '404.html', title: 'Page not found', index: false, body: (u) => `${head('This page has no pulse', 'The link may be old or mistyped.')}<section><div class="wrap lost">${sketch('flat')}<div class="actions"><a class="btn" href="${u()}">Go to the home page</a><a class="btn outline" href="${u('knowledge/')}">Browse articles</a></div></div></section>` })
  return pages
}
