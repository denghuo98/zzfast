<template>
  <div class="hidden items-center gap-2 text-sm md:flex">
    <template v-for="(crumb, index) in crumbs" :key="index">
      <span v-if="index > 0" class="text-muted-foreground">/</span>
      <ULink
        v-if="crumb.to && index < crumbs.length - 1"
        :to="crumb.to"
        class="text-muted-foreground hover:text-foreground transition-colors"
      >
        {{ crumb.label }}
      </ULink>
      <span v-else class="font-medium">
        {{ crumb.label }}
      </span>
    </template>
  </div>
</template>

<script setup lang="ts">
const { breadcrumbs } = useAdminMenu()

// 首帧（含 SSR）只渲染首页，挂载后再渲染完整面包屑，避免菜单数据导致的 hydration 不一致
const mounted = ref(false)
onMounted(() => { mounted.value = true })

const crumbs = computed(() => {
  if (!mounted.value) return [{ label: '首页' }]
  if (breadcrumbs.value.length > 0) {
    return [{ label: '首页', to: '/' }, ...breadcrumbs.value]
  }
  return [{ label: '首页' }]
})
</script>
