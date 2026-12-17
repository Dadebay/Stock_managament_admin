<script setup lang="ts">
import { ArrowDown, ArrowUp, ChevronsUpDown } from '@lucide/vue'
import type { Sort } from '../list'

/** `lead` and `trail` are the empty cells before and after the titles. */
defineProps<{ columns: { key: string; label: string; align?: 'right' | 'center' }[]; sort: Sort; lead?: number; trail?: number }>()
defineEmits<{ sort: [key: string] }>()
</script>

<template>
  <div class="head">
    <i v-for="n in lead ?? 1" :key="`l${n}`" />
    <div v-for="c in columns" :key="c.key" class="cut" :class="c.align">
      <button type="button" :class="{ on: sort.key === c.key }" @click="$emit('sort', c.key)">
        <span>{{ c.label }}</span>
        <component :is="sort.key !== c.key ? ChevronsUpDown : sort.asc ? ArrowUp : ArrowDown" />
      </button>
    </div>
    <i v-for="n in trail ?? 0" :key="`t${n}`" />
  </div>
</template>
