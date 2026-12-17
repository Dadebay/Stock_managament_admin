<script setup lang="ts">
import { SquarePen, Trash2 } from '@lucide/vue'
import { L } from '../i18n'

defineEmits<{ edit: []; remove: [] }>()
</script>

<template>
  <div class="acts">
    <button type="button" class="act" :aria-label="L('Üýtget', 'Изменить')" :title="L('Üýtget', 'Изменить')" @click.stop="$emit('edit')"><SquarePen /></button>
    <button type="button" class="act danger" :aria-label="L('Poz', 'Удалить')" :title="L('Poz', 'Удалить')" @click.stop="$emit('remove')"><Trash2 /></button>
  </div>
</template>
