<script setup lang="ts">
/**
 * AdminDualSidebar — 双列菜单布局
 *
 * 左列为一级菜单图标，右列为当前一级菜单下的二级菜单（对齐 Art Design Pro 双列布局）。
 * 一级菜单没有二级菜单时，点击图标直接跳转到该菜单自身路由，避免“无法选中”。
 */
import { useAdminMenu } from '../../composables/useAdminMenu'

defineProps<{ light?: boolean }>()

const { menuItems, dynamicMenuResolved } = useAdminMenu()
const route = useRoute()
const router = useRouter()

// 首帧（含 SSR）统一渲染骨架，挂载后再渲染真实菜单
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const menuResolved = computed(() => mounted.value && dynamicMenuResolved.value)

const activeTopIndex = ref(0)

const topItems = computed(() => (menuItems.value || []).map((item) => {
  const children = (item.children ?? []).filter(child => child.to || child.children?.length)
  return {
    label: item.label,
    icon: item.icon,
    to: item.to,
    external: item.external === true,
    children,
    hasChildren: children.length > 0,
  }
}))

const subItems = computed(() => {
  const active = topItems.value[activeTopIndex.value]
  return active?.children ?? []
})

/** 点击一级菜单：有二级菜单则切换右列，没有则直接跳转 */
function handleTopClick(index: number) {
  const item = topItems.value[index]
  if (!item) return
  activeTopIndex.value = index
  if (!item.hasChildren && item.to) {
    if (item.external) {
      window.open(item.to, '_blank', 'noopener')
      return
    }
    router.push(item.to)
  }
}

watch(() => route.path, (path) => {
  const index = menuItems.value.findIndex((item) => {
    if (item.to && (path === item.to || path.startsWith(item.to + '/'))) return true
    return (item.children || []).some(child => child.to && (path === child.to || path.startsWith(child.to + '/')))
  })
  if (index >= 0) activeTopIndex.value = index
}, { immediate: true })
</script>

<template>
  <div class="flex h-full min-h-0">
    <!-- 一级菜单图标列 -->
    <nav
      class="flex w-16 shrink-0 flex-col items-center gap-1 border-e py-3"
      :class="light ? 'border-default bg-elevated/25' : 'border-neutral-800 bg-neutral-900'"
      aria-label="一级菜单"
    >
      <template v-if="menuResolved">
        <button
          v-for="(item, index) in topItems"
          :key="index"
          type="button"
          class="flex size-11 flex-col items-center justify-center gap-0.5 rounded-md text-[10px] transition-colors"
          :class="[
            index === activeTopIndex ? 'bg-primary/15 text-primary' : (light ? 'text-muted hover:bg-elevated hover:text-highlighted' : 'text-neutral-400 hover:bg-white/5 hover:text-highlighted'),
          ]"
          :aria-label="item.label"
          :aria-current="index === activeTopIndex ? 'page' : undefined"
          :title="item.label"
          @click="handleTopClick(index)"
        >
          <UIcon :name="item.icon || 'i-lucide-circle'" class="size-5" />
        </button>
      </template>
      <template v-else>
        <USkeleton v-for="index in 4" :key="index" class="size-11 rounded-md" />
      </template>
    </nav>

    <!-- 二级菜单列 -->
    <div class="min-w-0 flex-1 overflow-y-auto no-scrollbar px-2 py-3" :class="light ? 'bg-elevated/25' : 'bg-neutral-900'">
      <UNavigationMenu
        v-if="menuResolved && subItems.length"
        :items="subItems"
        orientation="vertical"
        highlight
        :class="light ? 'text-default' : 'text-neutral-300'"
        :ui="{ link: 'text-sm py-2.5' }"
      />
      <div v-else-if="!menuResolved" class="space-y-2 px-1" aria-label="菜单加载中">
        <USkeleton v-for="index in 4" :key="index" class="h-8 w-full" />
      </div>
      <p v-else class="px-2 text-xs" :class="light ? 'text-muted' : 'text-neutral-500'">暂无二级菜单</p>
    </div>
  </div>
</template>
