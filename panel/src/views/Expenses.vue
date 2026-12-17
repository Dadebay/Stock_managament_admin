<script setup lang="ts">
import { CalendarDays, Download, NotebookText, Plus, SquarePen, Wallet } from '@lucide/vue'
import { computed, reactive, ref, shallowRef } from 'vue'
import { del, post, put } from '../api'
import Field from '../components/Field.vue'
import ListState from '../components/ListState.vue'
import Modal from '../components/Modal.vue'
import Pager from '../components/Pager.vue'
import RowActions from '../components/RowActions.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import Sums from '../components/Sums.vue'
import YearBar from '../components/YearBar.vue'
import { L, t } from '../i18n'
import { useTable } from '../list'
import { day, localDateTime, num, orDash, parseExpense, sum, usd, type Expense } from '../models'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const { items, state, search, year, years, ofYear, list, total, rows, page, pages, sort, toggle, numberOf, load } = useTable('expences/', parseExpense, {
  value: (e: Expense, key) => e[key as keyof Expense],
  text: (e) => `${e.name} ${e.notes} ${e.cost}`,
  date: (e) => e.date,
  start: { key: 'date', asc: false },
  firstAsc: (key) => key === 'name' || key === 'notes',
})
const columns = computed(() => [
  { key: 'name', label: t('expences_name') },
  { key: 'date', label: L('Sene', 'Дата') },
  { key: 'cost', label: L('Bahasy', 'Сумма') },
  { key: 'notes', label: t('note') },
])

const editing = shallowRef<{ id: number } | null>(null)
const form = reactive({ name: '', cost: '', date: '', notes: '' })
const saving = ref(false)
const tried = ref(false)
const missing = (v: string, text: string) => (tried.value && !v.trim() ? text : '')
function edit(e?: Expense) {
  Object.assign(form, { name: e?.name ?? '', cost: e?.cost ?? '', date: e?.date.slice(0, 10) ?? localDateTime().slice(0, 10), notes: e?.notes ?? '' })
  tried.value = false
  editing.value = { id: e?.id ?? 0 }
}
async function save() {
  if (saving.value) return
  tried.value = true
  if (!form.name.trim() || !form.cost || !form.date) return
  saving.value = true
  const { id } = editing.value!
  const body = { name: form.name.trim(), cost: form.cost.replace(',', '.'), date: form.date, notes: form.notes }
  try {
    await (id ? put(`expences/${id}/`, body) : post('expences/', body))
    toast(t(id ? 'changesUpdated' : 'added'))
    editing.value = null
    load()
  } catch {
    // Shown by api.ts.
  }
  saving.value = false
}
async function remove(e: Expense) {
  if (!(await confirmDelete(L(`«${e.name}» pozulsynmy?`, `Удалить «${e.name}»?`), `${day(e.date)} · ${usd(e.cost)}`))) return
  try {
    await del(`expences/${e.id}/`)
    toast(t('deleted'))
    load()
  } catch {
    // Shown by api.ts.
  }
}
async function exportAll() {
  const { downloadXlsx, stamp } = await import('../xlsx')
  downloadXlsx(`${stamp()}_expences.xlsx`, [{ name: 'Expences', rows: [['Expences Name', 'Date', 'Cost', 'Note'], ...items.value.map((e) => [e.name, e.date, e.cost, e.notes])] }])
}
</script>

<template>
  <div class="page" style="--cols: 44px minmax(0, 3fr) minmax(0, 1.5fr) minmax(0, 1.5fr) minmax(0, 4fr) 76px">
    <div class="bar">
      <h1>{{ t('expences') }}</h1>
      <SearchBox v-model="search" />
      <template v-if="session.isAdmin">
        <button type="button" class="square" :disabled="!state.whole" aria-label="Export Excel" title="Export Excel" @click="exportAll"><Download /></button>
        <button type="button" class="btn" :aria-label="t('addExpence')" @click="edit()"><Plus /><span>{{ t('addExpence') }}</span></button>
      </template>
    </div>
    <div v-if="years.length > 1" class="filters"><YearBar v-model="year" :years="years" :total="(y) => sum(ofYear(y), (e) => num(e.cost))" /></div>
    <SortHead :columns="columns" :sort="sort" :trail="1" @sort="toggle" />
    <div :key="page" class="scroll cards" :aria-busy="state.loading">
      <ListState v-if="state.failed || !rows.length" :loading="state.loading" :failed="state.failed" :search="search" @retry="load" />
      <template v-else>
        <div v-for="(e, i) in rows" :key="e.id" class="row">
          <span class="no">{{ numberOf(i) }}</span>
          <div class="cut strong name" :title="e.name">{{ orDash(e.name) }}</div>
          <div :data-l="L('Sene', 'Дата')">{{ day(e.date) }}</div>
          <div class="money strong" :data-l="L('Bahasy', 'Сумма')">{{ usd(e.cost) }}</div>
          <div class="cut muted" :data-l="t('note')" :title="e.notes">{{ orDash(e.notes) }}</div>
          <RowActions v-if="session.isAdmin" @edit="edit(e)" @remove="remove(e)" />
        </div>
      </template>
    </div>
    <div class="foot">
      <Pager :page="page" :pages="pages" @go="page = $event" />
      <Sums :items="[[t('expences'), String(total)], [t('cost'), usd(sum(list, (e) => num(e.cost)))]]" />
    </div>

    <Modal v-if="editing" :title="t(editing.id ? 'editExpence' : 'addExpence')" :subtitle="L('Çykdaýjy maglumatlaryny dolduryň.', 'Заполните данные расхода.')" :icon="editing.id ? SquarePen : Wallet" :width="480" @close="editing = null">
      <form novalidate @submit.prevent="save">
        <div class="stack">
          <Field v-model="form.name" :label="t('expences_name')" :icon="Wallet" :error="missing(form.name, L('Çykdaýjynyň adyny ýazyň', 'Введите название расхода'))" />
          <Field v-model="form.cost" :label="L('Bahasy', 'Сумма')" numeric="decimal" prefix="$" :error="missing(form.cost, L('Bahasyny ýazyň', 'Введите сумму'))" />
          <Field v-model="form.date" :label="L('Sene', 'Дата')" type="date" :icon="CalendarDays" :error="missing(form.date, L('Senäni saýlaň', 'Выберите дату'))" />
          <Field v-model="form.notes" :label="t('note')" :icon="NotebookText" :rows="3" />
        </div>
        <div class="form-end">
          <button type="button" class="btn plain" @click="editing = null">{{ t('cancel') }}</button>
          <button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : editing.id ? 'save' : 'add') }}</button>
        </div>
      </form>
    </Modal>
  </div>
</template>
