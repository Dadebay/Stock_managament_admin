<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import { del, put } from '../api'
import AppBar from '../components/AppBar.vue'
import InfoCards, { type Info } from '../components/InfoCards.vue'
import Lines from '../components/Lines.vue'
import { L, t } from '../i18n'
import { num, orderBody, parseOrder, type Order } from '../models'
import { opened, useRecord } from '../record'
import { goBack } from '../router'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const order = useRecord('order/', parseOrder, '/sales')

const cards = computed((): Info[] => {
  const o = order.value!
  return [
    { key: 'status', label: t('status'), value: o.status, kind: 'status' },
    { key: 'date', label: L('Sene', 'Дата'), value: o.date, kind: 'datetime' },
    { key: 'clientName', label: t('clientName'), value: o.clientName },
    { key: 'clientPhone', label: t('phone'), value: o.clientPhone, kind: 'phone' },
    { key: 'clientAddress', label: t('address'), value: o.clientAddress },
    { key: 'gaplama', label: t('gaplama'), value: o.gaplama },
    { key: 'discount', label: t('discount'), value: o.discount, kind: 'decimal' },
    { key: 'coupon', label: t('coupon'), value: o.coupon },
    { key: 'description', label: t('description'), value: o.description, kind: 'notes' },
    { key: 'count', label: t('count'), value: String(o.count), kind: 'int' },
    { key: 'cost', label: t('cost'), value: o.cost, kind: 'decimal', suffix: ' $' },
    { key: 'income', label: t('totalIncome'), value: o.income, kind: 'decimal', suffix: ' $' },
  ]
})

async function save(key: string, value: string) {
  const next: Order = { ...order.value!, [key]: key === 'count' ? Math.trunc(num(value)) : ['discount', 'cost', 'income'].includes(key) ? String(num(value)) : value }
  try {
    const data = await put(`order/${next.id}/`, orderBody(next))
    const saved = data?.id ? parseOrder(data) : next
    // Some replies leave the client out; keep what is already known.
    if (!saved.clientName && !saved.clientPhone) Object.assign(saved, { clientId: next.clientId, clientName: next.clientName, clientPhone: next.clientPhone, clientAddress: next.clientAddress })
    opened.value = order.value = saved
    toast(t('changesUpdated'))
    return true
  } catch {
    return false
  }
}

async function remove() {
  if (!(await confirmDelete(L(`«${order.value!.clientName || order.value!.name}» sargydy pozulsynmy?`, `Удалить заказ «${order.value!.clientName || order.value!.name}»?`), L('Harytlar ammara gaýtarylýar.', 'Товары вернутся на склад.')))) return
  try {
    await del(`order/${order.value!.id}/`)
    toast(t('deleted'))
    goBack('/sales')
  } catch {
    // Shown by api.ts.
  }
}
</script>

<template>
  <div class="sheet">
    <AppBar :title="order ? order.clientName || order.name || `#${order.id}` : ''" @back="goBack('/sales')">
      <button v-if="session.isAdmin && order" type="button" class="btn plain trash" @click="remove"><Trash2 />{{ L('Poz', 'Удалить') }}</button>
    </AppBar>
    <div v-if="!order" class="state"><div class="spin" /></div>
    <div v-else class="body">
      <div class="inner">
        <h2>{{ L('Sargyt maglumatlary', 'Данные заказа') }}</h2>
        <p class="muted">{{ L('Kartlara basyp maglumatlary üýtgedip bilersiňiz.', 'Нажмите на карточку, чтобы изменить данные.') }}</p>
        <InfoCards :cards="cards" :editable="session.isAdmin" :save="save" />
        <Lines :path="`getOrder/${order.id}/`" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.inner { max-width: 1480px; margin: 0 auto; }
h2 { font-size: 20px; }
p { margin: 4px 0 18px; font-size: 13px; }
.trash { color: var(--red); }
</style>
