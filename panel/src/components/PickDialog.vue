<script setup lang="ts">
import { Check, ChevronRight, SlidersHorizontal } from '@lucide/vue'
import { computed, ref } from 'vue'
import { request } from '../api'
import { L } from '../i18n'
import { matches } from '../list'
import { parseNamed, type Definition, type Named } from '../models'
import ListState from './ListState.vue'
import Modal from './Modal.vue'
import SearchBox from './SearchBox.vue'

const props = defineProps<{ definition: Definition; current?: number }>()
defineEmits<{ close: []; pick: [item: Named] }>()
const items = ref<Named[]>([])
const loading = ref(true)
const failed = ref(false)
const search = ref('')
const shown = computed(() => items.value.filter((i) => !search.value.trim() || matches(i.name, search.value.trim())))

async function load() {
  loading.value = true
  failed.value = false
  try {
    const data = await request(props.definition.path)
    items.value = (Array.isArray(data) ? data : (data?.results ?? [])).map(parseNamed)
  } catch {
    failed.value = true
  }
  loading.value = false
}
load()
</script>

<template>
  <Modal
    :title="L(`${definition.one()} saýlaň`, `Выберите: ${definition.one()}`)" :subtitle="L('Saýlamak üçin birini basyň', 'Выберите один вариант')"
    :icon="SlidersHorizontal" :width="460" @close="$emit('close')"
  >
    <SearchBox v-if="items.length > 7" v-model="search" />
    <ListState v-if="loading || failed || !shown.length" :loading="loading" :failed="failed" :search="search" @retry="load" />
    <div v-else class="options">
      <button v-for="item in shown" :key="item.id" type="button" class="option" :class="{ on: item.id === current }" :aria-pressed="item.id === current" @click="$emit('pick', item)">
        <span class="cut">{{ item.name }}</span><Check v-if="item.id === current" /><ChevronRight v-else />
      </button>
    </div>
  </Modal>
</template>

<style scoped>
.search { width: 100%; margin-bottom: 12px; }
</style>
