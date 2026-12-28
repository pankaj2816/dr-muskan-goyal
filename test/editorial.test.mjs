import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkArticle } from '../lib/content.mjs'

const rules = {
  categories: [{ slug: 'journal', review: 'owner' }, { slug: 'health-literacy', review: 'medical' }],
  reviewers: [{ id: 'dr-test', name: 'Dr Test', qualification: 'MD' }], authors: ['muskan-goyal']
}
const source = { title: 'S', publisher: 'P', url: 'https://example.org', checked: '2026-12-01' }
const base = { title: 'T', slug: 't', lang: 'en', author: 'muskan-goyal', summary: 'S', tags: [], sources: [], published: '2026-12-01', approved_by: 'muskan-goyal', approved_on: '2026-12-01' }
const errors = (a) => checkArticle({ ...base, ...a }, rules)

test('a draft needs no approval', () => assert.deepEqual(errors({ category: 'health-literacy', status: 'draft', approved_by: null, published: null }), []))
test('a personal article needs the author\'s own approval', () => {
  assert.deepEqual(errors({ category: 'journal', status: 'published' }), [])
  assert.match(errors({ category: 'journal', status: 'published', approved_by: 'someone-else' }).join(), /author herself/)
  assert.match(errors({ category: 'journal', status: 'published', approved_by: null }).join(), /approved_by/)
})
test('a health article needs a known reviewer, review dates and checked sources', () => {
  const a = { category: 'health-literacy', status: 'published', reviewer: 'dr-test', reviewed: '2026-12-01', review_due: '2027-12-01', sources: [source] }
  assert.deepEqual(errors(a), [])
  assert.match(errors({ ...a, reviewer: 'unknown' }).join(), /reviewers\.json/)
  assert.match(errors({ ...a, review_due: null }).join(), /review_due/)
  assert.match(errors({ ...a, sources: [] }).join(), /at least one source/)
  assert.match(errors({ ...a, sources: [{ ...source, checked: null }] }).join(), /checked/)
})
test('an AI-assisted article needs checked sources even in a personal category', () => {
  assert.match(errors({ category: 'journal', status: 'published', ai_assisted: true }).join(), /at least one source/)
})

const article = (front, body) => `---\n${Object.entries({ author: 'muskan-goyal', status: 'published', published: '2026-12-01', approved_by: 'muskan-goyal', approved_on: '2026-12-01', ...front }).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}\n`

test('published articles, translations and drafts end up in the right places', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-')), content = join(dir, 'content'), out = join(dir, 'out')
  try {
    cpSync('content', content, { recursive: true })
    const words = Array(450).fill('word').join(' ')
    writeFileSync(join(content, 'articles', 'x.md'), article({ title: 'Test story', slug: 'test-story', category: 'journal', summary: 'A test.', tags: ['fmge'] }, `## One\n\n${words}\n\n## Two\n\nText\n\n## Three\n\nText`))
    writeFileSync(join(content, 'articles', 'x.hi.md'), article({ title: 'परीक्षण', slug: 'test-story', lang: 'hi', translation_of: 'test-story', category: 'journal', summary: 'एक परीक्षण।' }, '## एक\n\nपाठ'))
    execFileSync('node', ['build.mjs', '--content', content, '--out', out])
    const page = readFileSync(join(out, 'articles/test-story/index.html'), 'utf8')
    assert.match(page, /3 min/)
    assert.match(page, /"@type":"Article"/)
    assert.match(page, /hreflang="hi" href="[^"]+\/hi\/articles\/test-story\/"/)
    assert.match(page, /In this article/)
    assert.match(readFileSync(join(out, 'hi/articles/test-story/index.html'), 'utf8'), /<html lang="hi">/)
    assert.match(readFileSync(join(out, 'index.html'), 'utf8'), /Latest articles/)
    const map = readFileSync(join(out, 'sitemap.xml'), 'utf8')
    assert.match(map, /articles\/test-story\/<\/loc><lastmod>2026-12-01/)
    assert.match(map, /knowledge\/journal\//)
    assert.doesNotMatch(map, /knowledge\/research-explained\//)
    assert.ok(!existsSync(join(out, 'articles/study-notes')), 'a draft must not be built for visitors')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
