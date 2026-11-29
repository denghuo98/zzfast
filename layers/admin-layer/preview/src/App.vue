<template>
  <UApp>
    <PreviewCanvas :component="componentName" />
  </UApp>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PreviewCanvas from './components/PreviewCanvas.vue'

const route = useRoute()
const componentName = computed(() => {
  const name = String(route.params.component || route.query.component || 'm-table')
  return name.replace(/\.vue$/, '')
})
</script>
