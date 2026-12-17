<script setup lang="ts">
import { Trash2 } from '@lucide/vue'
import { nextTick, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import Modal from './components/Modal.vue'
import { L, lang, t } from './i18n'
import { session } from './session'
import { confirmation, toasts } from './ui'

const router = useRouter()
watch(() => session.token, (token) => !token && router.replace('/login'))
watch(lang, (now) => (document.documentElement.lang = now === 'ru' ? 'ru' : 'tk'), { immediate: true })

// As a popover the messages sit above open dialogs; reopening moves them to the front.
const box = useTemplateRef('box')
watch(() => toasts.length, async (now, before) => {
  await nextTick()
  if (now > before || !now) box.value?.hidePopover()
  if (now > before) box.value?.showPopover()
})
</script>

<template>
  <RouterView />
  <Modal v-if="confirmation" :title="confirmation.title" :subtitle="t('deleteWarning')" :icon="Trash2" color="#dc2626" @close="confirmation.resolve(false)">
    <p>{{ confirmation.message }}</p>
    <div class="form-end">
      <button type="button" class="btn plain" autofocus @click="confirmation.resolve(false)">{{ t('cancel') }}</button>
      <button type="button" class="btn danger" @click="confirmation.resolve(true)"><Trash2 />{{ L('Poz', 'Удалить') }}</button>
    </div>
  </Modal>
  <div ref="box" class="toasts" popover="manual" role="status" aria-live="polite">
    <p v-for="item in toasts" :key="item.id" :class="item.kind">{{ item.text }}</p>
  </div>
</template>

<style scoped>
.toasts { position: fixed; inset: 14px 16px auto auto; width: min(400px, calc(100vw - 32px)); margin: 0; padding: 0; border: 0; background: none; overflow: visible; pointer-events: none; }
.toasts p { margin-top: 8px; padding: 14px 16px; border-radius: 10px; color: #fff; font-weight: 600; overflow-wrap: anywhere; box-shadow: 0 8px 24px rgb(15 23 42 / .2); background: #2e7d32; }
.toasts .error { background: #d32f2f; }
.toasts .warn { background: #c2570c; }
</style>
