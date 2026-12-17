<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { post } from '../api'
import AppBar from '../components/AppBar.vue'
import Chosen from '../components/Chosen.vue'
import Sums from '../components/Sums.vue'
import Field from '../components/Field.vue'
import { L, t } from '../i18n'
import { localDateTime, usd } from '../models'
import { goBack } from '../router'
import { selectedLines, selectedSum, selection } from '../selection'
import { toast } from '../ui'

const route = useRoute()
selection.clear()
const form = reactive({ date: localDateTime().slice(0, 10), title: '', source: '', description: '' })
const saving = ref(false)
const tried = ref(false)
const missing = (v: string) => (tried.value && !v.trim() ? L('Hökman dolduryň', 'Обязательное поле') : '')

async function save() {
  if (saving.value) return
  tried.value = true
  if (!form.title.trim() || !form.date) return toast(t('loginErrorFillBlanks'), 'error')
  saving.value = true
  const products = selectedLines()
  try {
    await post('purshaces/', {
      title: form.title.trim(),
      date: form.date,
      source: form.source,
      cost: selectedSum('cost'),
      description: form.description,
      count: products.length,
      products,
    })
    toast(L('Satyn alma goşuldy', 'Закупка добавлена'))
    selection.clear()
    goBack('/purchases')
  } catch {
    // Shown by api.ts; the form stays filled in.
  }
  saving.value = false
}
</script>

<template>
  <form class="sheet" novalidate :inert="route.name !== 'purchases-new'" @submit.prevent="save">
    <AppBar :title="L('Satyn alma goş', 'Добавить закупку')" @back="goBack('/purchases')" />
    <div class="body">
      <div class="narrow stack">
        <div class="panel">
          <h2>{{ L('Satyn alma maglumatlary', 'Данные закупки') }}</h2>
          <p>{{ L('Esasy maglumatlary dolduryň.', 'Заполните основные данные.') }}</p>
          <div class="fields">
            <Field v-model="form.title" :label="t('name')" :error="missing(form.title)" />
            <Field v-model="form.date" :label="L('Sene', 'Дата')" type="date" :error="missing(form.date)" />
            <Field v-model="form.source" class="wide" :label="L('Çeşme', 'Источник')" />
            <Field v-model="form.description" class="wide" :label="t('description')" :rows="3" />
          </div>
        </div>
        <div class="panel">
          <h2>{{ t('products') }}</h2>
          <p>{{ L('Satyn alnan harytlary saýlaň.', 'Выберите закупленные товары.') }}</p>
          <Chosen to="/purchases/new/products" :limited="false" />
        </div>
      </div>
    </div>
    <div class="foot">
      <Sums :items="[[L('Saýlanan haryt', 'Выбрано товаров'), String(selection.size)], [t('cost'), usd(selectedSum('cost'))]]" />
      <div class="acts-end"><button type="button" class="btn plain" @click="goBack('/purchases')">{{ t('cancel') }}</button><button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : 'save') }}</button></div>
    </div>
  </form>
  <RouterView />
</template>
