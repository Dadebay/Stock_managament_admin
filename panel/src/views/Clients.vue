<script setup lang="ts">
import { Download, MapPin, Phone, Plus, SquarePen, User, UserPlus } from '@lucide/vue'
import { computed, reactive, ref, shallowRef } from 'vue'
import { del, getAll, post, put } from '../api'
import Field from '../components/Field.vue'
import ListState from '../components/ListState.vue'
import Modal from '../components/Modal.vue'
import Sums from '../components/Sums.vue'
import Pager from '../components/Pager.vue'
import RowActions from '../components/RowActions.vue'
import SearchBox from '../components/SearchBox.vue'
import SortHead from '../components/SortHead.vue'
import { L, t } from '../i18n'
import { useTable } from '../list'
import { fullPhone, num, orDash, parseClient, sum, usd, type Client } from '../models'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const { state, search, list, total, rows, page, pages, sort, toggle, numberOf, load } = useTable('client/', parseClient, {
  value: (c: Client, key) => c[key as keyof Client],
  text: (c) => `${c.name} ${c.address} ${c.phone}`,
  start: { key: 'name', asc: true },
  firstAsc: (key) => key === 'name' || key === 'address',
})
const columns = computed(() => [
  { key: 'name', label: t('clientName') },
  { key: 'address', label: t('address') },
  { key: 'phone', label: t('phone') },
  { key: 'orders', label: t('orderCount') },
  { key: 'total', label: t('sumPrice') },
])

const editing = shallowRef<{ id: number } | null>(null)
const form = reactive({ name: '', address: '', phone: '' })
const saving = ref(false)
const tried = ref(false)
function edit(client?: Client) {
  Object.assign(form, { name: client?.name ?? '', address: client?.address ?? '', phone: client?.phone ?? '' })
  tried.value = false
  editing.value = { id: client?.id ?? 0 }
}
async function save() {
  if (saving.value) return
  tried.value = true
  if (!form.name.trim()) return
  saving.value = true
  const { id } = editing.value!
  const body = { name: form.name.trim(), address: form.address, phone: fullPhone(form.phone) }
  try {
    await (id ? put(`client/${id}/`, body) : post('client/', body))
    toast(id ? t('changesUpdated') : L('Müşderi goşuldy', 'Клиент добавлен'))
    editing.value = null
    load()
  } catch {
    // Shown by api.ts.
  }
  saving.value = false
}
async function remove(client: Client) {
  if (!(await confirmDelete(L(`«${client.name}» pozulsynmy?`, `Удалить «${client.name}»?`), L('Sargydy bar bolan müşderi pozulmaýar.', 'Клиента, у которого есть заказы, удалить нельзя.')))) return
  try {
    await del(`client/${client.id}/`)
    toast(t('deleted'))
    load()
  } catch {
    // Shown by api.ts.
  }
}

const exporting = ref(false)
async function exportAll() {
  exporting.value = true
  try {
    const [all, { downloadXlsx, stamp }] = await Promise.all([getAll('client/', parseClient), import('../xlsx')])
    downloadXlsx(`${stamp()}_clients.xlsx`, [
      { name: 'Clients', rows: [['Name', 'Number', 'Address', 'Order Count', 'Sum Price'], ...all.map((c) => [c.name, c.phone, c.address, String(c.orders), c.total])] },
    ])
  } catch {
    // Shown by api.ts.
  }
  exporting.value = false
}
</script>

<template>
  <div class="page" style="--cols: 44px minmax(0, 3fr) minmax(0, 3fr) minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1.5fr) 76px">
    <div class="bar">
      <h1>{{ t('clients') }}</h1>
      <SearchBox v-model="search" />
      <template v-if="session.isAdmin">
        <button type="button" class="square" :disabled="exporting" aria-label="Export Excel" title="Export Excel" @click="exportAll"><Download /></button>
        <button type="button" class="btn" :aria-label="L('Müşderi goş', 'Добавить клиента')" @click="edit()"><Plus /><span>{{ L('Müşderi goş', 'Добавить клиента') }}</span></button>
      </template>
    </div>
    <SortHead :columns="columns" :sort="sort" :trail="1" @sort="toggle" />
    <div :key="page" class="scroll cards" :aria-busy="state.loading">
      <ListState v-if="state.failed || !rows.length" :loading="state.loading" :failed="state.failed" :search="search" @retry="load" />
      <template v-else>
        <div v-for="(c, i) in rows" :key="c.id" class="row">
          <span class="no">{{ numberOf(i) }}</span>
          <div class="cut strong name" :title="c.name">{{ orDash(c.name) }}</div>
          <div class="cut" :data-l="t('address')" :title="c.address">{{ orDash(c.address) }}</div>
          <div class="money" :data-l="t('phone')">{{ c.phone ? `+993 ${c.phone}` : '—' }}</div>
          <div :data-l="t('orderCount')">{{ c.orders }}</div>
          <div class="money strong" :data-l="t('sumPrice')">{{ usd(c.total) }}</div>
          <RowActions v-if="session.isAdmin" @edit="edit(c)" @remove="remove(c)" />
        </div>
      </template>
    </div>
    <div class="foot">
      <Pager :page="page" :pages="pages" @go="page = $event" />
      <Sums :items="[[t('clients'), String(total)], [t('orderCount'), String(sum(list, (c) => c.orders))], [t('sumPrice'), usd(sum(list, (c) => num(c.total)))]]" />
    </div>

    <Modal
      v-if="editing" :title="editing.id ? L('Müşderini üýtget', 'Изменить клиента') : L('Müşderi goş', 'Добавить клиента')"
      :subtitle="L('Müşderiniň maglumatlaryny dolduryň.', 'Заполните данные клиента.')" :icon="editing.id ? SquarePen : UserPlus" :width="480" @close="editing = null"
    >
      <form novalidate @submit.prevent="save">
        <div class="stack">
          <Field v-model="form.name" :label="t('clientName')" :icon="User" :error="tried && !form.name.trim() ? L('Müşderiniň adyny ýazyň', 'Введите имя клиента') : ''" />
          <Field v-model="form.address" :label="t('address')" :icon="MapPin" />
          <Field v-model="form.phone" :label="t('phone')" :icon="Phone" prefix="+993" numeric="int" />
        </div>
        <div class="form-end">
          <button type="button" class="btn plain" @click="editing = null">{{ t('cancel') }}</button>
          <button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : editing.id ? 'save' : 'add') }}</button>
        </div>
      </form>
    </Modal>
  </div>
</template>
