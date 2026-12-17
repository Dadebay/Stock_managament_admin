<script setup lang="ts">
import { ImagePlus } from '@lucide/vue'
import { onBeforeUnmount, ref } from 'vue'
import { useRoute } from 'vue-router'
import { post } from '../api'
import AppBar from '../components/AppBar.vue'
import ProductForm from '../components/ProductForm.vue'
import { L, t } from '../i18n'
import { compressImage } from '../image'
import { draftOf, productFormData } from '../product-form'
import { goBack } from '../router'
import { toast } from '../ui'

const route = useRoute()
const list = route.path.replace(/\/new$/, '')
const draft = ref(draftOf())
const image = ref<File | null>(null)
const preview = ref('')
const saving = ref(false)
const tried = ref(false)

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
  if (saving.value) return
  tried.value = true
  if (!draft.value.name.trim()) return
  saving.value = true
  try {
    await post('product/', productFormData(draft.value, image.value, true))
    toast(L('Haryt goşuldy', 'Товар добавлен'))
    goBack(list)
  } catch {
    // api.ts already showed the reason; the form keeps what was typed.
  }
  saving.value = false
}
</script>

<template>
  <form class="sheet" novalidate @submit.prevent="save">
    <AppBar :title="L('Haryt goş', 'Добавить товар')" @back="goBack(list)" />
    <div class="body">
      <div class="narrow columns">
        <div class="panel">
          <h2>{{ L('Haryt suraty', 'Фото товара') }}</h2>
          <p>{{ L('Surat saýlamak üçin meýdana basyň.', 'Нажмите на поле, чтобы выбрать фото.') }}</p>
          <label class="photo">
            <input type="file" accept="image/*" :aria-label="L('Surat saýla', 'Выбрать фото')" @change="choose" />
            <img v-if="preview" :src="preview" alt="" />
            <span v-else><ImagePlus />{{ L('Surat saýla', 'Выбрать фото') }}</span>
          </label>
        </div>
        <div class="panel">
          <h2>{{ L('Haryt maglumatlary', 'Данные товара') }}</h2>
          <p>{{ L('Esasy maglumatlary dolduryň.', 'Заполните основные данные.') }}</p>
          <ProductForm v-model="draft" :name-error="tried && !draft.name.trim() ? L('Haryt adyny ýazyň', 'Введите название товара') : ''" />
        </div>
      </div>
    </div>
    <div class="foot">
      <div class="acts-end"><button type="button" class="btn plain" @click="goBack(list)">{{ t('cancel') }}</button><button type="submit" class="btn" :disabled="saving">{{ t(saving ? 'saving' : 'save') }}</button></div>
    </div>
  </form>
</template>

<style scoped>
.columns { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
.photo { position: relative; display: grid; place-items: center; height: 230px; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; background: var(--surface); cursor: pointer; }
.photo:focus-within { outline: 2px solid var(--accent); }
.photo input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.photo img { width: 100%; height: 230px; object-fit: cover; }
.photo span { display: grid; justify-items: center; gap: 10px; color: var(--soft-ink); font-weight: 600; }
.photo svg { width: 34px; height: 34px; color: var(--muted); }
@media (max-width: 880px) { .columns { grid-template-columns: minmax(0, 1fr); } }
</style>
