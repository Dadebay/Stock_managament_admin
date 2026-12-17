<script setup lang="ts">
/** The totals in the footer of a list. */
defineProps<{ items: string[][] }>()
</script>

<template>
  <dl class="sums"><div v-for="[name, value] in items" :key="name"><dt>{{ name }}</dt><dd>{{ value }}</dd></div></dl>
</template>
