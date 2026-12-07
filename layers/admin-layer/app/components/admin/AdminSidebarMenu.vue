<template>
  <UNavigationMenu
    v-if="menuResolved"
    :collapsed="collapsed"
    :items="menuItems"
    orientation="vertical"
    popover
    highlight
    :ui="{ link: 'text-sm py-2.5', list: 'gap-0.5' }"
  />
  <div v-else class="space-y-2 px-2 py-1" aria-label="菜单加载中">
    <USkeleton v-for="index in 4" :key="index" class="h-8 w-full" />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  collapsed: boolean
}>()

const { menuItems, dynamicMenuResolved } = useAdminMenu()

// 首帧（含 SSR）统一渲染骨架，挂载后再根据真实菜单渲染，避免 hydration 不一致
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const menuResolved = computed(() => mounted.value && dynamicMenuResolved.value)
</script>
