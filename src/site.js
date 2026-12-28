const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

const menu = document.querySelector('.menu')
const nav = document.querySelector('.nav')
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open')
  menu.setAttribute('aria-expanded', open)
  menu.textContent = open ? 'Close' : 'Menu'
})

document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b === button))
  document.querySelectorAll('.card').forEach((c) => { c.hidden = button.dataset.filter !== 'all' && c.dataset.topic !== button.dataset.filter })
}))

// Sketches draw themselves when a card scrolls into view, and again on hover or focus.
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('drawn'); seen.unobserve(e.target) }
}), { threshold: 0.35 })
document.querySelectorAll('.card').forEach((card) => {
  seen.observe(card)
  if (calm) return
  card.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return
    card.classList.remove('drawn')
    void card.offsetWidth
    card.classList.add('drawn')
  })
})

// The journey line: one long ECG trace that beats at each milestone and follows the scroll.
const line = document.querySelector('.timeline')
if (line) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('class', 'trace')
  svg.setAttribute('aria-hidden', 'true')
  const ghost = document.createElementNS(ns, 'path')
  const ink = document.createElementNS(ns, 'path')
  const dot = document.createElementNS(ns, 'circle')
  ghost.setAttribute('class', 'ghost'); ink.setAttribute('class', 'live'); dot.setAttribute('class', 'dot'); dot.setAttribute('r', 6)
  svg.append(ghost, ink, dot)
  line.prepend(svg)
  const stops = [...line.querySelectorAll('.stop')]
  let total = 0, table = [], beats = [], shown = 0, frame = 0

  function measure() {
    const wide = innerWidth > 760
    const h = line.offsetHeight, w = line.offsetWidth
    const x = wide ? w / 2 : 13
    const a = wide ? 1 : 0.26
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    svg.style.height = h + 'px'
    beats = stops.map((s) => s.offsetTop + (wide ? s.offsetHeight / 2 : 16))
    let d = `M${x} 0`
    beats.forEach((y, i) => {
      const s = (wide && i % 2 ? -1 : 1) * a
      d += `V${y - 34}l${6 * s} 7 ${-6 * s} 7v6l${-9 * s} 5 ${58 * s} 8 ${-70 * s} 9 ${21 * s} 6v6l${9 * s} 7 ${-9 * s} 7`
    })
    d += `V${h}`
    ghost.setAttribute('d', d); ink.setAttribute('d', d)
    total = ink.getTotalLength()
    // Map page height to distance along the line, since the beats make the path longer than the page.
    table = []
    for (let l = 0; l <= total; l += 5) table.push([l, ink.getPointAtLength(l).y])
    ink.style.strokeDasharray = total
    draw(calm ? total : shown)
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
    const next = shown + (goal - shown) * 0.16
    if (Math.abs(goal - shown) < 0.8) return draw(goal)
    draw(next)
    frame = requestAnimationFrame(step)
  }
  const wake = () => { if (!calm && !frame) frame = requestAnimationFrame(step) }
  measure()
  if (calm) stops.forEach((s) => s.classList.add('lit'))
  new ResizeObserver(() => { measure(); wake() }).observe(line)
  addEventListener('scroll', wake, { passive: true })
  wake()
}
