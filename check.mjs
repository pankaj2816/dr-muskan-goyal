// Checks the built site: every local link and image exists, and no private details slipped in.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
const root = process.argv[2] || 'dist'
const problems = []
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))
for (const f of files) {
  const html = readFileSync(join(root, f), 'utf8')
  for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#)/.test(link)) continue
    if (!existsSync(join(root, dirname(f), link))) problems.push(`${f}: broken link ${link}`)
  }
  if (/\+91[\s-]?\d{5}/.test(html)) problems.push(`${f}: contains a phone number`)
  if ((html.match(/<h1/g) || []).length !== 1) problems.push(`${f}: needs exactly one main heading`)
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
console.log(`Checked ${files.length} pages. No problems.`)
