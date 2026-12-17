<script setup lang="ts">
import { ChevronRight, Plus } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ListState from '../components/ListState.vue'
import Pager from '../components/Pager.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import Sums from '../components/Sums.vue'
import YearBar from '../components/YearBar.vue'
import { L, t } from '../i18n'
import { onChildClosed, useTable } from '../list'
import { day, num, parseOrder, STATUSES, statusOf, sum, usd, type Order } from '../models'
import { opened } from '../record'
import { session } from '../session'

const route = useRoute()
const router = useRouter()
const status = ref('')
const { items, state, search, year, years, ofYear, list, total, rows, page, pages, sort, toggle, numberOf, load } = useTable('order/', parseOrder, {
  value: (o: Order, key) => (key === 'status' ? t(statusOf(o.status).key) : key === 'name' ? o.clientName || o.name : o[key as 'date' | 'count' | 'cost' | 'income']),
  text: (o) => `${o.name} ${o.clientName} ${o.clientPhone}`,
  date: (o) => o.date,
  filter: computed(() => (o: Order) => !status.value || statusOf(o.status).code === status.value),
  start: { key: '', asc: true },
  firstAsc: (key) => key === 'name' || key === 'status',
  quick: true,
})
onChildClosed('sales', load)

const columns = computed(() => [
  { key: 'name', label: t('clientName') },
  { key: 'date', label: L('Sene', 'Дата') },
  { key: 'count', label: t('count') },
  { key: 'cost', label: t('cost') },
  { key: 'income', label: t('totalIncome') },
  { key: 'status', label: t('status') },
])
const inStatus = (code: string) => items.value.filter((o) => statusOf(o.status).code === code).length
/** Money counts once an order is delivered, unless another status is being looked at. */
const counted = (orders: Order[]) => (status.value ? orders : orders.filter((o) => statusOf(o.status).code === '2'))
const totals = computed(() => {
  const done = counted(list.value)
  const name = (label: string) => (status.value ? label : `${label} (${L('eltilen', 'доставл.')})`)
  return [
    [t('sales'), String(total.value)],
    [name(t('cost')), state.whole ? usd(sum(done, (o) => num(o.cost))) : '…'],
    [name(t('totalIncome')), state.whole ? usd(sum(done, (o) => num(o.income))) : '…'],
  ]
})
function open(order: Order) {
  if (!session.isAdmin) return
  opened.value = order
  router.push(`/sales/${order.id}`)
}
</script>

<template>
  <div class="page" :inert="route.name !== 'sales'" style="--cols: 44px minmax(0, 3fr) repeat(4, minmax(0, 1.4fr)) minmax(138px, 1.5fr) 18px">
    <div class="bar">
      <h1>{{ t('sales') }}</h1>
      <SearchBox v-model="search" />
      <button v-if="session.isAdmin" type="button" class="btn" :aria-label="t('createOrder')" @click="router.push('/sales/new')"><Plus /><span>{{ t('createOrder') }}</span></button>
    </div>
    <div v-if="state.whole" class="filters">
      <YearBar v-model="year" :years="years" :total="(y) => sum(counted(ofYear(y)), (o) => num(o.income))" />
      <hr v-if="years.length > 1" />
      <button v-for="s in STATUSES" :key="s.code" type="button" class="chip" :class="{ on: status === s.code }" :aria-pressed="status === s.code" @click="status = status === s.code ? '' : s.code">
        <i class="dot" :style="{ background: s.color }" />{{ t(s.key) }}<small>{{ inStatus(s.code) }}</small>
      </button>
    </div>
    <SortHead :columns="columns" :sort="sort" :trail="1" @sort="toggle" />
    <div :key="page" class="scroll cards" :aria-busy="state.loading">
      <ListState v-if="state.failed || !rows.length" :loading="state.loading" :failed="state.failed" :search="search" @retry="load" />
      <template v-else>
        <div
          v-for="(o, i) in rows" :key="o.id" class="row" :class="{ link: session.isAdmin }" :role="session.isAdmin ? 'link' : undefined" :tabindex="session.isAdmin ? 0 : undefined"
          @click="open(o)" @keydown.enter="open(o)"
        >
          <span class="no">{{ numberOf(i) }}</span>
          <div class="cut name"><div class="cut strong">{{ o.clientName || o.name || L('Atsyz', 'Без имени') }}</div><div class="cut sub">{{ o.clientPhone ? `+993 ${o.clientPhone}` : L('Belgi ýok', 'Нет номера') }}</div></div>
          <div :data-l="L('Sene', 'Дата')">{{ day(o.date) }}</div>
          <div :data-l="t('count')">{{ o.count }}</div>
          <div class="money" :data-l="t('cost')">{{ usd(o.cost) }}</div>
          <div class="money strong" :data-l="t('totalIncome')">{{ usd(o.income) }}</div>
          <div class="cut"><span class="status cut" :style="{ '--c': statusOf(o.status).color }">{{ t(statusOf(o.status).key) }}</span></div>
          <ChevronRight v-if="session.isAdmin" class="go" />
        </div>
      </template>
    </div>
    <div class="foot"><Pager :page="page" :pages="pages" @go="page = $event" /><Sums :items="totals" /></div>
  </div>
  <RouterView />
</template>

<style scoped>
.no { width: 44px; }
.status { display: block; width: fit-content; max-width: 100%; padding: 5px 11px; border-radius: 8px; color: color-mix(in srgb, var(--c) var(--lift), white); background: color-mix(in srgb, var(--c) 13%, var(--card)); font-size: 12.5px; font-weight: 600; }
</style>
