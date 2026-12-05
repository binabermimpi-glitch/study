<script setup>
import { withBase } from 'vitepress'
import updates from '../recent-updates.json'

defineProps({ home: Boolean })
</script>

<template>
  <section v-if="updates.length" class="recent-updates" :class="{ 'on-home': home }" aria-labelledby="recent-updates-title">
    <h2 id="recent-updates-title">최근 업데이트</h2>
    <p class="description">새로 등록하거나 수정한 학습 자료를 확인하세요.</p>
    <ul>
      <li v-for="entry in updates" :key="entry.link">
        <a :href="withBase(entry.link)">
          <time :datetime="entry.date">{{ entry.date }}</time>
          <span class="entry-title">{{ entry.title }}</span>
          <span class="area">{{ entry.area }}</span>
          <span class="arrow" aria-hidden="true">→</span>
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.recent-updates { margin: 32px 0; }
.on-home { max-width: 1152px; margin: 48px auto 0; }
.recent-updates h2 { margin: 0; padding: 0; border: 0; font-size: 24px; font-weight: 600; line-height: 1.5; }
.description { margin: 8px 0 20px; color: var(--vp-c-text-2); font-size: 14px; }
.recent-updates ul { margin: 0; padding: 0; list-style: none; border: 1px solid var(--vp-c-divider); border-radius: 12px; overflow: hidden; }
.recent-updates li { margin: 0; }
.recent-updates li + li { border-top: 1px solid var(--vp-c-divider); }
.recent-updates a { display: flex; align-items: center; gap: 16px; padding: 18px 20px; color: var(--vp-c-text-1); text-decoration: none; transition: background 0.2s; }
.recent-updates a:hover { background: var(--vp-c-bg-soft); }
.recent-updates a:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: -3px; }
time { flex-shrink: 0; font-size: 13px; color: var(--vp-c-text-2); font-variant-numeric: tabular-nums; }
.entry-title { flex: 1; min-width: 0; font-size: 15px; line-height: 1.6; font-weight: 500; overflow-wrap: anywhere; }
.area { flex-shrink: 0; font-size: 12px; color: var(--vp-c-text-2); }
.arrow { color: var(--vp-c-brand-1); }
@media (max-width: 639px) {
  .recent-updates a { flex-wrap: wrap; gap: 6px 12px; padding: 16px; }
  .entry-title { flex-basis: calc(100% - 28px); order: 3; }
  .area { margin-left: auto; }
  .arrow { order: 4; }
}
</style>
