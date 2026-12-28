// Everything here is an enhancement. Without it, every page can still be read and used.
const root = document.documentElement
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]

// The opening animation plays once per visit.
if ($('.hero')) try { sessionStorage.seen = '1' } catch {}

/* Menu */
const menu = $('.menu'), nav = $('.nav')
const setMenu = (open) => {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  menu.textContent = open ? 'Close' : 'Menu'
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus() }
})
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.header')) setMenu(false) })
nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.header')) setMenu(false) })

/* Short messages */
let toastTimer
function toast(message) {
  const el = $('.toast')
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { el.classList.remove('show'); setTimeout(() => { el.textContent = '' }, 300) }, 2600)
}

/* Lines and sketches draw when they come into view. The text beside them is always visible. */
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) }
}), { threshold: 0.06 })
$$('[data-reveal], .card, .empty, .article-art, .lost').forEach((el) => seen.observe(el))

/* Knowledge hub: search and topic filters, kept in the address so a view can be shared */
const hub = $('[data-hub]')
if (hub) {
  const items = $$('[data-item]', hub), groups = $$('[data-group]', hub)
  const chips = $$('[data-filter]', hub), field = $('#q', hub), form = $('.search', hub)
  const empty = $('[data-empty]', hub), count = $('[data-count]', hub)
  const complete = !chips.some((c) => c.dataset.filter && c.hasAttribute('aria-current'))
  form.hidden = false

  const matches = (el, topic, words) => (!topic || el.dataset.topic === topic) && words.every((w) => el.dataset.text.includes(w))
  function apply(topic, query, animate = true) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    const update = () => {
      let n = 0
      items.forEach((el) => { el.hidden = !matches(el, topic, words); if (!el.hidden) n++ })
      groups.forEach((g) => { g.hidden = !$$('[data-item]', g).some((el) => !el.hidden) })
      chips.forEach((c) => { if (c.dataset.filter === topic) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current') })
      empty.hidden = n > 0
      const chip = chips.find((c) => c.dataset.filter === topic)
      count.textContent = topic || words.length ? `${n} ${n === 1 ? 'result' : 'results'}${topic ? ` in ${chip.textContent}` : ''}${words.length ? ` for "${query.trim()}"` : ''}` : ''
      $('[data-empty-text]', empty).textContent = words.length ? `Nothing matches "${query.trim()}"${topic ? ` in ${chip.textContent}` : ''}. Try a shorter word or another topic.` : `No ${chip.textContent} articles are published or planned so far.`
    }
    if (animate && !calm.matches && document.startViewTransition) document.startViewTransition(update)
    else update()
    const params = new URLSearchParams()
    if (topic) params.set('topic', topic)
    if (query.trim()) params.set('q', query.trim())
    try { history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '')) } catch {}
  }

  if (complete) {
    let topic = ''
    chips.forEach((c) => c.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault(); topic = c.dataset.filter; apply(topic, field.value)
    }))
    $('[data-reset]', hub).addEventListener('click', (e) => { e.preventDefault(); topic = ''; field.value = ''; apply('', ''); field.focus() })
    let wait
    field.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => apply(topic, field.value, false), 120) })
    form.addEventListener('submit', (e) => { e.preventDefault(); apply(topic, field.value, false) })
    const start = new URLSearchParams(location.search)
    topic = chips.some((c) => c.dataset.filter === start.get('topic')) ? start.get('topic') : ''
    field.value = start.get('q') || ''
    if (topic || field.value) apply(topic, field.value, false)
  }
}

/* Article: progress line, current section, sharing */
const article = $('.article')
if (article) {
  const bar = $('.progress'), prose = $('.prose')
  const links = $$('.toc a'), targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))))
  let queued = false
  const read = () => {
    queued = false
    const box = prose.getBoundingClientRect()
    const done = Math.min(1, Math.max(0, (innerHeight * 0.5 - box.top) / box.height))
    bar.style.setProperty('--done', done.toFixed(4))
    let current = 0
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.35) current = i })
    links.forEach((a, i) => { if (i === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') })
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(read) } }
  addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', queue)
  read()

  const share = $('[data-share]')
  share.hidden = false
  share.addEventListener('click', async () => {
    const url = $('link[rel=canonical]')?.href || location.href.split(/[?#]/)[0]
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: $('h1').textContent, url })
      else { await navigator.clipboard.writeText(url); toast('Link copied') }
    } catch (e) { if (e.name !== 'AbortError') toast('Could not copy. Please copy the address from your browser.') }
  })
}

/* Journey: one long ECG trace that follows the scroll and beats at each milestone */
const line = $('.timeline')
if (line) {
  const make = (tag, cls) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); el.setAttribute('class', cls); return el }
  const svg = make('svg', 'trace'), ghost = make('path', 'ghost'), ink = make('path', 'live'), dot = make('circle', 'dot')
  svg.setAttribute('aria-hidden', 'true'); dot.setAttribute('r', 6)
  svg.append(ghost, ink, dot)
  // Outside the list, so the list holds only list items.
  line.parentElement.classList.add('traced')
  line.before(svg)
  const stops = $$('.stop', line)
  let total = 0, table = [], beats = [], shown = 0, frame = 0

  function measure() {
    const wide = innerWidth > 760
    const h = line.offsetHeight, w = line.offsetWidth
    const x = wide ? w / 2 : 13
    const size = wide ? 1 : 0.26
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    svg.style.height = h + 'px'; svg.style.width = w + 'px'
    svg.style.top = line.offsetTop + 'px'; svg.style.left = line.offsetLeft + 'px'
    beats = stops.map((s) => s.offsetTop - line.offsetTop + (wide ? s.offsetHeight / 2 : 16))
    let d = `M${x} 0`
    beats.forEach((y, i) => {
      const s = (wide && i % 2 ? -1 : 1) * size
      d += `V${y - 34}l${6 * s} 7 ${-6 * s} 7v6l${-9 * s} 5 ${58 * s} 8 ${-70 * s} 9 ${21 * s} 6v6l${9 * s} 7 ${-9 * s} 7`
    })
    d += `V${h}`
    ghost.setAttribute('d', d); ink.setAttribute('d', d)
    total = ink.getTotalLength()
    // Page height to distance along the line, since the beats make the path longer than the page.
    table = []
    for (let l = 0; l <= total; l += 6) table.push([l, ink.getPointAtLength(l).y])
    ink.style.strokeDasharray = total
    draw(calm.matches ? total : Math.min(shown, total))
  }
  function lengthAt(y) {
    let lo = 0, hi = table.length - 1
    while (lo < hi) { const m = (lo + hi) >> 1; if (table[m][1] < y) lo = m + 1; else hi = m }
    return y >= table.at(-1)[1] ? total : table[lo][0]
  }
  function draw(l) {
    shown = l
    ink.style.strokeDashoffset = total - l
    const p = ink.getPointAtLength(l)
    dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y)
    stops.forEach((s, i) => { if (p.y >= beats[i] - 20) s.classList.add('lit') })
  }
  function step() {
    frame = 0
    const goal = lengthAt(Math.max(0, innerHeight * 0.66 - line.getBoundingClientRect().top))
    if (Math.abs(goal - shown) < 1) return draw(goal)
    draw(shown + (goal - shown) * 0.16)
    frame = requestAnimationFrame(step)
  }
  const wake = () => { if (!calm.matches && !frame) frame = requestAnimationFrame(step) }
  measure()
  new ResizeObserver(() => { measure(); wake() }).observe(line)
  addEventListener('scroll', wake, { passive: true })
  wake()
}
