import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const updates = JSON.parse(fs.readFileSync(path.join(root, 'docs/.vitepress/recent-updates.json'), 'utf8'))
assert.equal(updates.length, 5, '최근 학습 문서 5개 표시')
assert.equal(new Set(updates.map(item => item.link)).size, 5, '중복 문서 없음')
assert.deepEqual(updates.map(item => item.date), updates.map(item => item.date).sort().reverse(), '최신순 정렬')
for (const item of updates) {
  assert.match(item.link, /^\/wiki\/(01 개념|04 자격증|05 문제 풀이|06 나만의 요약)\//)
  assert.ok(!/\/(?:index|README|정보처리기사 기출문제)$/.test(item.link), '목차 제외')
  assert.ok(fs.existsSync(path.join(root, 'docs', item.link.slice(1) + '.md')), '이동할 문서 존재')
}
for (const page of ['docs/index.md', 'docs/wiki/index.md']) {
  assert.match(fs.readFileSync(path.join(root, page), 'utf8'), /<RecentUpdates(?: home)? \/>/)
}
assert.ok(!fs.readFileSync(path.join(root, 'docs/index.md'), 'utf8').includes('text: 자격증 공부'))
console.log('PASS: 최근 문서 5개·최신순·중복 없음·문서 링크·홈/위키 배치 확인')
