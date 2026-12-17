<script setup lang="ts">
import { FileText, Plus, SquarePen, Trash2 } from '@lucide/vue'
import { computed, useTemplateRef, watch } from 'vue'
import ListState from '../components/ListState.vue'
import Pager from '../components/Pager.vue'
import { L, t } from '../i18n'
import { usePaged } from '../list'
import { actionOf, clock, dayName, sentence } from '../log'
import { orDash, text } from '../models'

const { items, state, load } = usePaged('getlog/', (j: any) => ({
  operation: text(j.operation).toLowerCase(),
  method: text(j.method).toLowerCase(),
  name: text(j.name),
  // The server sends UTC; a Date shows the reader's own time.
  at: j.datetime ? new Date(j.datetime) : null,
  user: text(j.user?.username),
  admin: j.user?.is_superuser === true,
}))
const LOOK = {
  create: { color: '#16a34a', icon: Plus },
  edit: { color: '#2563eb', icon: SquarePen },
  delete: { color: '#dc2626', icon: Trash2 },
  '': { color: '#64748b', icon: FileText },
}
const days = computed(() => {
  const list: { day: string; logs: typeof items.value }[] = []
  for (const log of items.value) {
    const day = log.at ? dayName(log.at) : '—'
    if (list.at(-1)?.day !== day) list.push({ day, logs: [] })
    list.at(-1)!.logs.push(log)
  }
  return list
})
const scroll = useTemplateRef('scroll')
watch(() => state.page, () => scroll.value?.scrollTo(0, 0))
</script>

<template>
  <div class="page">
    <div class="bar"><h1>{{ t('logs') }}</h1><span v-if="state.count" class="muted">{{ L(`Jemi ${state.count} ýazgy`, `Всего записей: ${state.count}`) }}</span></div>
    <div ref="scroll" class="scroll" :aria-busy="state.loading">
      <ListState v-if="!items.length || state.failed" :loading="state.loading" :failed="state.failed" @retry="load()" />
      <div v-else class="days">
        <section v-for="{ day, logs } in days" :key="day">
          <h2>{{ day }}</h2>
          <ul>
            <li v-for="(log, i) in logs" :key="i">
              <i class="no" :style="{ '--no': LOOK[actionOf(log.method)].color }"><component :is="LOOK[actionOf(log.method)].icon" /></i>
              <div class="what"><b>{{ orDash(log.name) }}</b><span>{{ sentence(log.operation, log.method) }}</span></div>
              <div class="who"><i class="avatar" :class="{ boss: log.admin }">{{ log.user.slice(0, 1) || '?' }}</i><span class="cut">{{ orDash(log.user) }}</span></div>
              <time v-if="log.at" :datetime="log.at.toISOString()">{{ clock(log.at) }}</time>
            </li>
          </ul>
        </section>
      </div>
    </div>
    <div class="foot pages"><Pager :page="state.page" :pages="state.pages" @go="load" /></div>
  </div>
</template>

<style scoped>
.scroll { padding: 0 20px 24px; background: var(--surface); }
.pages { justify-content: center; }
.days { max-width: 1000px; margin: 0 auto; }
h2 { position: sticky; top: 0; z-index: 1; padding: 18px 4px 10px; background: var(--surface); font-size: 14px; font-weight: 700; }
ul { margin: 0; padding: 0; list-style: none; border: 1px solid var(--line); border-radius: 14px; background: var(--card); overflow: hidden; }
li { display: grid; grid-template-columns: 36px minmax(0, 1fr) 180px 48px; align-items: center; gap: 14px; padding: 11px 16px; }
li + li { border-top: 1px solid var(--line); }
.no svg { width: 17px; height: 17px; }
.what { display: grid; gap: 2px; }
.what b { font-weight: 600; overflow-wrap: anywhere; }
.what span { font-size: 12.5px; color: var(--muted); }
.who { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 13px; color: var(--soft-ink); }
.avatar { --size: 26px; font-size: 12px; }
time { text-align: right; font-size: 13px; font-variant-numeric: tabular-nums; color: var(--muted); }
@media (max-width: 700px) {
  .scroll { padding-inline: 10px; }
  li { grid-template-columns: 36px minmax(0, 1fr) auto; gap: 4px 12px; padding: 11px 12px; }
  .no { grid-row: span 2; }
  .who { grid-area: 2 / 2 / auto / span 2; }
  .avatar { --size: 20px; font-size: 10px; }
  time { grid-area: 1 / 3; align-self: start; }
}
</style>
