<script setup lang="ts">
import { MapPin, NotebookText, Package, Percent, Phone, Ticket, User } from '@lucide/vue'
import { reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { post } from '../api'
import AppBar from '../components/AppBar.vue'
import Chosen from '../components/Chosen.vue'
import Sums from '../components/Sums.vue'
import Field from '../components/Field.vue'
import { L, t } from '../i18n'
import { localDateTime, num, STATUSES, usd } from '../models'
import { goBack } from '../router'
import { selectedLines, selectedSum, selection } from '../selection'
import { toast } from '../ui'

const route = useRoute()
selection.clear()
const form = reactive({ date: localDateTime().slice(0, 10), status: '1', gaplama: '', coupon: '', discount: '', note: '', phone: '', client: '', address: '' })
const tried = ref(false)
const saving = ref(false)
const missing = (v: string) => (tried.value && !v.trim() ? L('Hökman dolduryň', 'Обязательное поле') : '')

async function save() {
  if (saving.value) return
  tried.value = true
  if (!form.phone.trim() || !form.client.trim() || !form.date) return toast(t('loginErrorFillBlanks'), 'error')
  saving.value = true
  const products = selectedLines()
  try {
    await post('order/', {
      status: form.status,
      gaplama: form.gaplama,
      date: form.date,
      datetime: form.date,
      name: `${form.client.trim()} - ${form.phone.trim()}`,
      clientName: form.client.trim(),
      clientAddress: form.address,
      // Sent without +993, the way the API has always received new orders.
      clientPhone: form.phone.trim(),
      discount: num(form.discount),
      coupon: form.coupon,
      description: form.note,
      count: products.length,
      products,
    })
    toast(L('Sargyt goşuldy', 'Заказ добавлен'))
    selection.clear()
    goBack('/sales')
  } catch {
    // Shown by api.ts; the form stays filled in.
  }
  saving.value = false
}
</script>

<template>
  <form class="sheet" novalidate :inert="route.name !== 'sales-new'" @submit.prevent="save">
    <AppBar :title="t('createOrder')" @back="goBack('/sales')" />
    <div class="body">
      <div class="narrow stack">
        <div class="panel">
          <h2>{{ L('Sargyt maglumatlary', 'Данные заказа') }}</h2>
          <p>{{ L('Sargydyň esasy maglumatlaryny dolduryň.', 'Заполните основные данные заказа.') }}</p>
          <div class="fields">
            <Field v-model="form.date" :label="L('Sene', 'Дата')" type="date" :error="missing(form.date)" />
            <label class="select"><span>{{ t('status') }}</span><select v-model="form.status"><option v-for="s in STATUSES" :key="s.code" :value="s.code">{{ t(s.key) }}</option></select></label>
            <Field v-model="form.gaplama" :label="t('package')" :icon="Package" />
            <Field v-model="form.coupon" :label="t('coupon')" :icon="Ticket" />
            <Field v-model="form.discount" :label="t('discount')" :icon="Percent" numeric="decimal" />
            <Field v-model="form.note" :label="t('note')" :icon="NotebookText" :rows="2" />
          </div>
        </div>
        <div class="panel">
          <h2>{{ L('Müşderi maglumatlary', 'Данные клиента') }}</h2>
          <p>{{ L('Eltip bermek üçin müşderiniň maglumatlaryny goşuň.', 'Добавьте данные клиента для доставки.') }}</p>
          <div class="fields">
            <Field v-model="form.phone" :label="t('phone')" :icon="Phone" prefix="+993" numeric="int" :error="missing(form.phone)" />
            <Field v-model="form.client" :label="t('clientName')" :icon="User" :error="missing(form.client)" />
            <Field v-model="form.address" class="wide" :label="t('clientAddress')" :icon="MapPin" />
          </div>
        </div>
        <div class="panel">
          <h2>{{ t('products') }}</h2>
          <p>{{ L('Sargyda goşuljak harytlary saýlaň.', 'Выберите товары для заказа.') }}</p>
          <Chosen to="/sales/new/products" limited />
        </div>
      </div>
    </div>
    <div class="foot">
      <Sums :items="[[L('Saýlanan haryt', 'Выбрано товаров'), String(selection.size)], [L('Harytlaryň bahasy', 'Сумма товаров'), usd(selectedSum('price'))]]" />
      <div class="acts-end"><button type="button" class="btn plain" @click="goBack('/sales')">{{ t('cancel') }}</button><button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : 'save') }}</button></div>
    </div>
  </form>
  <RouterView />
</template>

<style scoped>
.select { position: relative; display: block; }
.select span { position: absolute; top: -8px; left: 11px; padding: 0 4px; font-size: 11.5px; color: var(--muted); background: linear-gradient(transparent 5px, var(--surface) 5px); }
select { width: 100%; height: 48px; padding: 0 14px; border: 1px solid var(--field); border-radius: 10px; background: var(--surface); }
</style>
