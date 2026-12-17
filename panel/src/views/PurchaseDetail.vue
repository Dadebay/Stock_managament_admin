<script setup lang="ts">
import { computed } from 'vue'
import { put } from '../api'
import AppBar from '../components/AppBar.vue'
import InfoCards, { type Info } from '../components/InfoCards.vue'
import Lines from '../components/Lines.vue'
import { L, t } from '../i18n'
import { num, parsePurchase, type Purchase } from '../models'
import { opened, useRecord } from '../record'
import { goBack } from '../router'
import { session } from '../session'
import { toast } from '../ui'

const purchase = useRecord('purshaces/', parsePurchase, '/purchases')
const cards = computed((): Info[] => {
  const p = purchase.value!
  return [
    { key: 'title', label: t('name'), value: p.title },
    { key: 'date', label: L('Sene', 'Дата'), value: p.date, kind: 'date' },
    { key: 'source', label: L('Çeşme', 'Источник'), value: p.source },
    { key: 'cost', label: t('cost'), value: p.cost, kind: 'decimal', suffix: ' $' },
    { key: 'count', label: t('count'), value: String(p.count), locked: true },
    { key: 'description', label: t('description'), value: p.description, kind: 'notes' },
  ]
})

async function save(key: string, value: string) {
  const next: Purchase = { ...purchase.value!, [key]: key === 'cost' ? String(num(value)) : value }
  try {
    const data = await put(`purshaces/${next.id}/`, {
      title: next.title,
      date: next.date,
      source: next.source,
      cost: num(next.cost),
      description: next.description,
      products: next.products,
    })
    // The reply to an edit leaves out the count and the products.
    opened.value = purchase.value = data?.id ? parsePurchase({ count: next.count, product_detail: next.products, ...data }) : next
    toast(t('changesUpdated'))
    return true
  } catch {
    return false
  }
}
</script>

<template>
  <div class="sheet">
    <AppBar :title="purchase?.title ?? ''" @back="goBack('/purchases')" />
    <div v-if="!purchase" class="state"><div class="spin" /></div>
    <div v-else class="body">
      <div class="inner">
        <InfoCards :cards="cards" :editable="session.isAdmin" :save="save" />
        <Lines :path="`getPurchase/${purchase.id}/`" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.inner { max-width: 1480px; margin: 0 auto; }
</style>
