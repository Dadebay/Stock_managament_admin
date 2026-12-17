<script setup lang="ts">
import { X } from '@lucide/vue'
import { onMounted, useTemplateRef } from 'vue'
import { imageUrl } from '../api'
import { L } from '../i18n'

defineProps<{ src: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef('dialog')
onMounted(() => dialog.value!.showModal())
</script>

<template>
  <dialog ref="dialog" :aria-label="L('Surat', 'Фото')" @cancel.prevent="emit('close')" @click="emit('close')">
    <img :src="src.startsWith('blob:') ? src : imageUrl(src)" alt="" />
    <button type="button" :aria-label="L('Ýap', 'Закрыть')"><X /></button>
  </dialog>
</template>

<style scoped>
dialog { padding: 0; border: 0; background: none; max-width: none; max-height: none; }
dialog::backdrop { background: rgb(15 23 42 / .7); }
img { max-width: min(820px, calc(100vw - 48px)); max-height: calc(100vh - 64px); min-width: 200px; min-height: 160px; border-radius: 12px; object-fit: contain; background: #fff; }
button { position: absolute; top: 8px; right: 8px; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: rgb(0 0 0 / .55); color: #fff; }
</style>
