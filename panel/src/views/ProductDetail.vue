<script setup lang="ts">
import { ImagePlus, Trash2 } from '@lucide/vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { del, put } from '../api'
import AppBar from '../components/AppBar.vue'
import Photo from '../components/Photo.vue'
import PhotoPreview from '../components/PhotoPreview.vue'
import ProductForm from '../components/ProductForm.vue'
import Sums from '../components/Sums.vue'
import { L, t } from '../i18n'
import { compressImage } from '../image'
import { day, num, orDash, parseProduct, sum, usd } from '../models'
import { draftOf, productFormData } from '../product-form'
import { opened, useRecord } from '../record'
import { goBack } from '../router'
import { session } from '../session'
import { confirmDelete, toast } from '../ui'

const route = useRoute()
const list = route.path.replace(/\/\d+$/, '')
const product = useRecord('product/', parseProduct, list)
const draft = ref(draftOf())
watch(product, (p) => p && (draft.value = draftOf(p)), { immediate: true })

const image = ref<File | null>(null)
const preview = ref('')
const showing = ref(false)
const saving = ref(false)
const history = computed(() => [...(product.value?.purchases ?? [])].reverse())

async function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  image.value = await compressImage(file)
  URL.revokeObjectURL(preview.value)
  preview.value = URL.createObjectURL(image.value)
}
onBeforeUnmount(() => URL.revokeObjectURL(preview.value))

async function save() {
  if (saving.value || !product.value) return
  if (!draft.value.name.trim()) return
  saving.value = true
  try {
    const data = await put(`product/${product.value.id}/`, productFormData(draft.value, image.value, false))
    toast(t('changesUpdated'))
    if (data?.id) opened.value = product.value = parseProduct(data)
    image.value = null
    preview.value = ''
  } catch {
    // Shown by api.ts; the typed values stay in the form.
  }
  saving.value = false
}

async function remove() {
  const ok = await confirmDelete(
    L(`«${product.value?.name}» pozulsynmy?`, `Удалить «${product.value?.name}»?`),
    L('Haryt sanawdan aýrylar.', 'Товар исчезнет из списка.'),
  )
  if (!ok || !product.value) return
  try {
    await del(`product/${product.value.id}/`)
    toast(L('Haryt pozuldy', 'Товар удалён'))
    goBack(list)
  } catch {
    // Shown by api.ts.
  }
}
</script>

<template>
  <div class="sheet">
    <AppBar :title="product?.name ?? ''" @back="goBack(list)">
      <button v-if="session.isAdmin && product" type="button" class="btn plain trash" @click="remove"><Trash2 />{{ L('Poz', 'Удалить') }}</button>
    </AppBar>
    <div v-if="!product" class="state"><div class="spin" /></div>
    <div v-else class="body split">
      <form class="panel" novalidate @submit.prevent="save">
        <div class="top">
          <button type="button" class="big" :aria-label="L('Suraty ulalt', 'Увеличить фото')" :disabled="!preview && !product.img" @click="showing = true"><Photo :src="preview || product.img" /></button>
          <div>
            <h2>{{ product.name }}</h2>
            <p>ID #{{ product.id }}</p>
            <span class="pill" :class="{ out: product.count < 1 }">{{ t('quantity') }}: {{ product.count }}</span>
            <label v-if="session.isAdmin" class="change"><input type="file" accept="image/*" @change="choose" /><ImagePlus />{{ L('Suraty üýtget', 'Изменить фото') }}</label>
          </div>
        </div>
        <ProductForm v-model="draft" :readonly="!session.isAdmin" :name-error="draft.name.trim() ? '' : L('Haryt adyny ýazyň', 'Введите название товара')" />
        <div v-if="session.isAdmin" class="form-end"><button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : 'save') }}</button></div>
      </form>

      <section class="panel history" style="--cols: 36px minmax(0, 2fr) minmax(0, 1.2fr) minmax(0, 1fr) 70px">
        <div class="title">
          <div><h2>{{ L('Satyn alma taryhy', 'История закупок') }}</h2><p>{{ L('Soňky hereketler', 'Последние операции') }}</p></div>
          <span class="pill">{{ history.length }} {{ L('ýazgy', 'записей') }}</span>
        </div>
        <div v-if="!history.length" class="state">{{ L('Satyn alma ýok', 'Закупок нет') }}</div>
        <template v-else>
          <div class="head plain"><span>№</span><span>{{ t('purchases') }}</span><span>{{ L('Sene', 'Дата') }}</span><span>{{ L('Bahasy', 'Цена') }}</span><span>{{ t('quantity') }}</span></div>
          <div v-for="(p, i) in history" :key="i" class="row">
            <span class="no">{{ i + 1 }}</span><span class="cut strong">{{ orDash(p.name) }}</span><span class="cut">{{ day(p.date) }}</span><span>{{ usd(p.price) }}</span><span>{{ p.count || 0 }}</span>
          </div>
          <Sums :items="[[L('Jemi sany', 'Всего'), String(sum(history, (p) => num(p.count)))], [L('Jemi bahasy', 'Общая сумма'), usd(sum(history, (p) => num(p.count) * num(p.price)))]]" />
        </template>
      </section>
    </div>
    <PhotoPreview v-if="showing" :src="preview || product!.img" @close="showing = false" />
  </div>
</template>

<style scoped>
.split { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; align-items: start; }
.top { display: flex; gap: 18px; margin-bottom: 24px; }
.top h2 { font-size: 20px; overflow-wrap: anywhere; }
.top p { margin: 4px 0 8px; }
.big :deep(.thumb) { width: 132px; height: 132px; border-radius: 12px; }
.big:disabled { opacity: 1; }
.change { display: flex; align-items: center; gap: 7px; width: fit-content; margin-top: 10px; color: var(--accent); font-size: 13px; font-weight: 600; cursor: pointer; }
.change:focus-within { outline: 2px solid var(--accent); outline-offset: 3px; }
.change input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.change svg { width: 16px; height: 16px; }
.title { display: flex; justify-content: space-between; align-items: flex-start; }
.plain { padding: 0 16px; border: 0; color: var(--muted); font-size: 12px; font-weight: 700; }
.row { min-height: 54px; }
.sums { margin-top: 14px; justify-content: flex-end; }
.trash { color: var(--red); }
@media (max-width: 1100px) { .split { grid-template-columns: minmax(0, 1fr); } }
</style>
