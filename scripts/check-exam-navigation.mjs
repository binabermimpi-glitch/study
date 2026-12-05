import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sidebar from '../docs/.vitepress/sidebar.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = fs.readdirSync(path.join(root, '20 위키/04 자격증'))
  .filter(name => /^\d{4}년 \d+회 정보처리기사 실기\.md$/.test(name))
function find(items, title) {
  for (const item of items) {
    if (item.text === title) return item
    const nested = find(item.items || [], title)
    if (nested) return nested
  }
}
const menu = find(sidebar['/wiki/'], '정보처리기사 기출문제')
assert.ok(menu?.link, '기출문제 본문 링크 유지')
assert.equal(menu.items?.length, files.length, '모든 회차별 파일이 하위 메뉴에 있어야 함')
const expected = files.map(name => {
  const [, year, session] = name.match(/^(\d{4})년 (\d+)회/)
  return { year: Number(year), session: Number(session), file: name.slice(0, -3) }
}).sort((a, b) => a.year - b.year || a.session - b.session)
assert.deepEqual(menu.items.map(item => item.link), expected.map(item => `/wiki/04 자격증/${item.file}`))
assert.equal(new Set(menu.items.map(item => item.link)).size, files.length, '중복 회차 없음')
const exam = fs.readFileSync(path.join(root, '20 위키/04 자격증/정보처리기사 기출문제.md'), 'utf8')
assert.ok(exam.includes('- [2025년 3회](#exam-2025-3)'), '2025년 3회 바로가기 존재')
console.log(`PASS: ${files.length}개 회차 메뉴의 누락·중복·정렬 및 2025년 3회 바로가기 확인`)
