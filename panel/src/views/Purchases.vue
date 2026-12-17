<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { del } from '../api'
import ListState from '../components/ListState.vue'
import Pager from '../components/Pager.vue'
import RowActions from '../components/RowActions.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import Sums from '../components/Sums.vue'
import YearBar from '../components/YearBar.vue'
import { L, t } from '../i18n'
import { onChildClosed, useTable } from '../list'
import { day, num, orDash, parsePurchase, sum, usd, type Purchase } from '../models'
import { opened } from '../record'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const route = useRoute()
const router = useRouter()
const { state, search, year, years, ofYear, list, total, rows, page, pages, sort, toggle, numberOf, load } = useTable('purshaces/', parsePurchase, {
  value: (p: Purchase, key) => p[key as 'title' | 'date' | 'source' | 'count' | 'cost'],
  text: (p) => `${p.title} ${p.source} ${p.description}`,
  date: (p) => p.date,
  start: { key: 'date', asc: false },
  firstAsc: (key) => key === 'title' || key === 'source',
})
onChildClosed('purchases', load)

const columns = computed(() => [
  { key: 'title', label: t('name') },
  { key: 'date', label: L('Sene', 'Дата') },
  { key: 'source', label: L('Çeşme', 'Источник') },
  { key: 'count', label: t('count') },
  { key: 'cost', label: t('cost') },
])
function open(purchase: Purchase) {
  opened.value = purchase
  router.push(`/purchases/${purchase.id}`)
}
async function remove(purchase: Purchase) {
  const ok = await confirmDelete(
    L(`«${purchase.title}» pozulsynmy?`, `Удалить «${purchase.title}»?`),
    L('Bu satyn almadaky harytlar ammardan aýrylar.', 'Товары этой закупки будут списаны со склада.'),
  )
  if (!ok) return
  try {
    await del(`purshaces/${purchase.id}/`)
    toast(t('deleted'))
    load()
  } catch {
    // Shown by api.ts.
  }
}
</script>

<template>
  <div class="page" :inert="route.name !== 'purchases'" style="--cols: 44px minmax(0, 2.4fr) minmax(0, 1.2fr) minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1.2fr) 76px">
    <div class="bar">
      <h1>{{ t('purchases') }}</h1>
      <SearchBox v-model="search" />
      <button v-if="session.isAdmin" type="button" class="btn" :aria-label="L('Satyn alma goş', 'Добавить закупку')" @click="router.push('/purchases/new')"><Plus /><span>{{ L('Satyn alma goş', 'Добавить закупку') }}</span></button>
    </div>
    <div v-if="years.length > 1" class="filters"><YearBar v-model="year" :years="years" :total="(y) => sum(ofYear(y), (p) => num(p.cost))" /></div>
    <SortHead :columns="columns" :sort="sort" :trail="1" @sort="toggle" />
    <div :key="page" class="scroll cards" :aria-busy="state.loading">
      <ListState v-if="state.failed || !rows.length" :loading="state.loading" :failed="state.failed" :search="search" @retry="load" />
      <template v-else>
        <div v-for="(p, i) in rows" :key="p.id" class="row link" role="link" tabindex="0" @click="open(p)" @keydown.enter.self="open(p)">
          <span class="no">{{ numberOf(i) }}</span>
          <div class="cut strong name" :title="p.title">{{ orDash(p.title) }}</div>
          <div :data-l="L('Sene', 'Дата')">{{ day(p.date) }}</div>
          <div class="cut" :data-l="L('Çeşme', 'Источник')" :title="p.source">{{ orDash(p.source) }}</div>
          <div :data-l="t('count')">{{ p.count }}</div>
          <div class="money strong" :data-l="t('cost')">{{ usd(p.cost) }}</div>
          <RowActions v-if="session.isAdmin" @edit="open(p)" @remove="remove(p)" />
        </div>
      </template>
    </div>
    <div class="foot">
      <Pager :page="page" :pages="pages" @go="page = $event" />
      <Sums :items="[[t('purchases'), String(total)], [t('count'), String(sum(list, (p) => p.count))], [t('cost'), usd(sum(list, (p) => num(p.cost)))]]" />
    </div>
  </div>
  <RouterView />
</template>
