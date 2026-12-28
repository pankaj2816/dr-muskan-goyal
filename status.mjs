// The editorial calendar: every article, where it stands and what it needs next.
import { loadContent } from './lib/content.mjs'
const { articles, categories } = loadContent()
const next = {
  idea: 'author writes it', draft: 'author edits it, then fact-check', 'fact-check': 'check every source and claim',
  'medical-review': 'qualified reviewer signs off', approved: 'set published and its date', published: 'live', archived: 'hidden'
}
for (const a of [...articles].sort((x, y) => String(x.planned).localeCompare(String(y.planned)))) {
  const medical = categories.find((c) => c.slug === a.category).review === 'medical'
  console.log([String(a.planned || '').padEnd(8), a.status.padEnd(15), a.title, `(${next[a.status]}${medical && a.status !== 'published' ? '; needs a medical reviewer' : ''})`].join(' '))
}
