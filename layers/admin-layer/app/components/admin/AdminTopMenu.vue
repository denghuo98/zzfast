<template>
  <UNavigationMenu
    v-if="menuResolved"
    :items="menuItems"
    orientation="horizontal"
    content-orientation="vertical"
    highlight
    class="w-full min-w-0"
    :ui="{ viewportWrapper: 'justify-start' }"
  />
  <div v-else class="flex gap-3" aria-label="菜单加载中">
    <USkeleton v-for="index in 4" :key="index" class="h-6 w-24" />
  </div>
</template>

<script setup lang="ts">
const { menuItems, dynamicMenuResolved } = useAdminMenu()

const mounted = ref(false)
onMounted(() => { mounted.value = true })
const menuResolved = computed(() => mounted.value && dynamicMenuResolved.value)
</script>
