<script setup lang="ts">
import { ImageOff } from '@lucide/vue'
import { ref, watch } from 'vue'
import { imageUrl } from '../api'

const props = defineProps<{ src: string }>()
const broken = ref(false)
watch(() => props.src, () => (broken.value = false))
</script>

<template>
  <span class="thumb">
    <ImageOff v-if="!src || broken" />
    <img v-else :src="src.startsWith('blob:') ? src : imageUrl(src)" alt="" loading="lazy" decoding="async" @error="broken = true" />
  </span>
</template>
