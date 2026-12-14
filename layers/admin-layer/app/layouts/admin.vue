<template>
  <UDashboardGroup storage="cookie" storage-key="admin-layout">
    <!-- 侧边栏：top 布局隐藏，mixed 布局折叠为图标列 -->
    <UDashboardSidebar
      v-if="layoutStore.effectiveLayout !== 'top'"
      :key="layoutStore.effectiveLayout"
      :id="`layout-${layoutStore.effectiveLayout}`"
      :class="[sidebarClass, sidebarWidthClass]"
      :collapsible="layoutStore.effectiveLayout === 'sidebar'"
      :resizable="layoutStore.effectiveLayout === 'sidebar'"
      v-model:collapsed="sidebarCollapsed"
      :default-size="15"
      :min-size="10"
      :max-size="25"
      :collapsed-size="4"
      :ui="{ body: 'no-scrollbar' }"
    >
      <template #header>
        <AdminSidebarHeader :collapsed="sidebarCompact" />
      </template>

      <template #default>
        <AdminDualSidebar v-if="layoutStore.effectiveLayout === 'dual-column'" :light="!sidebarClass.includes('dark')" />
        <AdminSidebarMenu v-else :collapsed="sidebarCompact" />
      </template>

      <template #footer>
        <ClientOnly>
          <AdminUserDropdown
            :collapsed="sidebarCompact"
            :user-info="adminAuth.userInfo.value"
            @logout="handleLogout"
          />
          <template #fallback>
            <div class="h-10" />
          </template>
        </ClientOnly>
      </template>
    </UDashboardSidebar>

    <!-- 主内容区 -->
    <UDashboardPanel id="admin-main" :ui="{ body: 'bg-muted' }">
      <template #header>
        <div class="admin-header" :style="{ '--admin-header-height': `${headerHeight}px` }">
          <UDashboardNavbar :ui="{ root: 'border-b border-default', left: 'flex items-center gap-1.5 min-w-0 flex-1' }">
            <template #leading>
              <!-- 水平布局：Logo 与一级菜单同处 Header 一行（对齐 Art Design Pro） -->
              <NuxtLink
                v-if="layoutStore.effectiveLayout === 'top'"
                to="/"
                class="flex shrink-0 items-center gap-2"
              >
                <ZLogo class="size-8 text-highlighted" />
                <span class="hidden truncate text-lg font-semibold text-highlighted min-[1400px]:inline">{{ brandTitle }}</span>
              </NuxtLink>
              <AdminHeaderCollapseButton v-if="layoutStore.effectiveLayout === 'sidebar'" />
              <AdminHeaderRefreshButton />
              <!-- 面包屑仅在左侧 / 双列布局显示（Art Design Pro 水平与混合布局不显示） -->
              <AdminHeaderBreadcrumb
                v-if="layoutStore.effectiveLayout === 'sidebar' || layoutStore.effectiveLayout === 'dual-column'"
              />
              <!-- 水平 / 混合布局：一级菜单嵌入 Header，不再单独占一行 -->
              <div
                v-if="layoutStore.effectiveLayout === 'top' || layoutStore.effectiveLayout === 'mixed'"
                class="ml-2 min-w-0 flex-1"
              >
                <AdminTopMenu class="no-scrollbar" />
              </div>
            </template>

            <template #right>
              <div class="flex items-center gap-2">
                <UDashboardSearchButton class="text-muted min-w-48" />
                <!-- 快速入口：移动端隐藏；可由 app.config.admin.header.fastEnter 关闭 -->
                <div v-if="showFastEnter" class="hidden sm:block">
                  <MFastEnter />
                </div>
                <AdminHeaderChat />
                <AdminNoticePanel />
                <ClientOnly>
                  <AdminUserDropdown
                    v-if="layoutStore.effectiveLayout === 'top'"
                    collapsed
                    :user-info="adminAuth.userInfo.value"
                    @logout="handleLogout"
                  />
                </ClientOnly>
                <AdminThemeCustomizer v-if="showThemePanel" class="text-muted" />
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  class="text-muted"
                  icon="i-lucide-settings-2"
                  aria-label="布局设置"
                  title="布局设置"
                  square
                  @click="settingsOpen = true"
                />
                <MFullscreenToggle />
                <AdminColorToggle class="text-muted" />
              </div>
            </template>
          </UDashboardNavbar>
          <AdminTagsView v-if="stickyTab" :height="tabHeight" :style-type="tabStyle" />
        </div>
      </template>

      <template #body>
        <AdminTagsView v-if="!stickyTab" :height="tabHeight" :style-type="tabStyle" />
        <div class="admin-page-container transition-all" :class="pageContainerClass">
          <NuxtPage
            v-if="alive"
            :keepalive="keepaliveConfig"
            :page-key="pageKey"
            :transition="pageTransition"
          />
        </div>
      </template>
    </UDashboardPanel>

    <!-- 命令面板（搜索弹窗） -->
    <UDashboardSearch :groups="searchGroups" />

    <!-- 布局设置抽屉 -->
    <AdminSettingsDrawer v-model="settingsOpen" />

    <!-- 全局水印：开启时以 pointer-events-none 覆盖在内容之上（z-index 低于弹窗） -->
    <MWatermark
      v-if="settingsStore.watermark"
      fullscreen
      :content="settingsStore.watermarkText || brandTitle"
      :z-index="20"
    />
  </UDashboardGroup>

  <!-- 锁屏遮罩：锁定态全局覆盖，独立于主布局 -->
  <MScreenLock />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useColorMode } from '#imports'
import { useAuthStore } from '../stores/auth'
import { useKeepAliveStore } from '../stores/useKeepAlive'
import { useAdminLayoutStore } from '../stores/useAdminLayout'
import { useAdminSettingsStore } from '../stores/useAdminSettings'

// Admin layout — 所有管理后台页面使用 definePageMeta({ layout: 'admin' })
// 认证数据（token / userInfo / logout）从内置 auth store 读取。
const adminAuth = useAdminAuth()
const colorMode = useColorMode()
const authStore = useAuthStore()
const route = useRoute()
const keepAliveStore = useKeepAliveStore()
const layoutStore = useAdminLayoutStore()
const settingsStore = useAdminSettingsStore()
import { useAdminThemeStore } from '../stores/useAdminTheme'

const themeStore = useAdminThemeStore()
const sidebarCollapsed = ref(false)
const settingsOpen = ref(false)
// 首帧（含 SSR）先按浅色渲染侧栏，挂载后再应用系统深色，避免 color-mode 导致的 hydration class mismatch
const colorModeReady = ref(false)
onMounted(() => { colorModeReady.value = true })

// 菜单风格：design 跟随系统主题，light 强制浅色菜单，dark 强制深色菜单
const sidebarClass = computed(() => {
  const isDark = colorModeReady.value && colorMode.value === 'dark'
  const useDark = layoutStore.menuStyle === 'dark' || (layoutStore.menuStyle === 'design' && isDark)
  if (useDark) return 'dark bg-neutral-900'
  if (layoutStore.menuStyle === 'light') return 'bg-default text-default'
  return isDark ? 'dark bg-elevated/25' : 'bg-elevated/25 text-default'
})

layoutStore.restoreLayout()
themeStore.restoreTheme()

// mixed：固定 64px 图标列；dual-column：固定双列宽度；sidebar：使用可拖拽宽度
const sidebarWidthClass = computed(() => {
  if (layoutStore.effectiveLayout === 'mixed') return 'admin-sidebar-mixed'
  if (layoutStore.effectiveLayout === 'dual-column') return 'admin-sidebar-dual'
  return ''
})

// 传给菜单/头部/页脚的折叠态：mixed 始终紧凑；sidebar 跟随用户折叠；双列始终展开
const sidebarCompact = computed(
  () => layoutStore.effectiveLayout === 'mixed'
    || (layoutStore.effectiveLayout === 'sidebar' && sidebarCollapsed.value),
)

// 切换布局时重置折叠态，避免上个布局的状态带入（UDashboardSidebar 以 key 重新挂载）
watch(() => layoutStore.effectiveLayout, () => {
  sidebarCollapsed.value = false
}, { immediate: true })

async function handleLogout() {
  await adminAuth.logout()
  await navigateTo({ path: '/login' }, { replace: true })
}

// 刷新页面后 userInfo 会丢失（仅 token 持久化在 cookie），客户端重新拉取并校验会话
onMounted(async () => {
  if (authStore.isAuthenticated && !authStore.userInfo) {
    const valid = await authStore.validateSession()
    if (!valid) {
      await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
    }
  }
})

const { flatMenu } = useAdminMenu()

// 软刷新：控制页面内容组件卸载/重挂
const { alive } = usePageRefresh()

const keepaliveConfig = computed(() => ({
  include: keepAliveStore.include,
  max: keepAliveStore.max,
}))

function pageKey(currentRoute: { fullPath?: string, path?: string }) {
  return currentRoute.fullPath || currentRoute.path || ''
}

const appConfig = useAppConfig()
// 主题面板默认隐藏，仅当 admin.themePanel 显式为 true 时在顶栏显示
const showThemePanel = computed(() => (appConfig.admin as Record<string, unknown> | undefined)?.themePanel === true)

// 快速入口：admin.header.fastEnter === false 时隐藏；没有可用入口时也自动隐藏
const { entries: fastEnterEntries } = useFastEnter()
const showFastEnter = computed(() => {
  const header = (appConfig.admin as Record<string, unknown> | undefined)?.header as { fastEnter?: boolean } | undefined
  return header?.fastEnter !== false && fastEnterEntries.value.length > 0
})

// 布局配置：标签页样式与位置（对齐 Art Design Pro 布局）
const layoutConfig = computed(() => ((appConfig.admin as Record<string, unknown> | undefined)?.layout || {}) as {
  tabStyle?: 'line' | 'card' | 'google'
  stickyTab?: boolean
  pageTransition?: 'fade' | 'slide-left' | 'none'
})
// 顶栏 / 标签栏高度跟随界面密度缩放（基础值仍由 admin.layout 配置）
const headerHeight = computed(() => settingsStore.headerHeight)
const tabHeight = computed(() => settingsStore.tabHeight)
const stickyTab = computed(() => layoutConfig.value.stickyTab !== false)
// 标签页样式：优先取设置面板的运行时选择，未设置时回退到 app.config 静态配置
const tabStyle = computed(() => settingsStore.tabStyle)

// 页面切换动画：app.config.admin.layout.pageTransition，默认 fade，none 表示关闭
const pageTransition = computed(() => {
  const configured = layoutConfig.value.pageTransition ?? 'fade'
  if (configured === 'none') return false
  if (configured === 'slide-left') return { name: 'page-slide', mode: 'out-in' as const }
  return { name: 'page-fade', mode: 'out-in' as const }
})

// 内容容器宽度 / 盒子样式：boxed 限制最大宽度，boxMode 提供边框或阴影
const pageContainerClass = computed(() => {
  const classes: string[] = []
  if (settingsStore.containerWidth === 'boxed') classes.push('w-full mx-auto max-w-[1200px] my-4 rounded-lg')
  if (settingsStore.boxMode === 'border') classes.push('border border-default')
  else if (settingsStore.boxMode === 'shadow') classes.push('shadow-sm')
  return classes
})

// 浏览器标题使用品牌名（app.config 的 admin.title，可覆盖）
const brandTitle = computed(() => (appConfig.admin as Record<string, unknown> | undefined)?.title as string || 'Admin Panel')
useHead({ title: brandTitle })

const searchGroups = computed(() => [
  {
    id: 'pages',
    label: 'Pages',
    items: flatMenu.value
      .filter(item => !item.external && item.to)
      .map(item => ({
        id: item.to,
        label: item.label,
        icon: item.icon,
        to: item.to,
      })),
  },
])
</script>

<style scoped>
/* 顶栏高度对齐 Art Design Pro（默认 60px），通过 CSS 变量供 navbar 与相关组件读取 */
.admin-header {
  /* Header 内有内联渲染的下拉菜单（水平/混合布局），需要高于表格 sticky 表头的 z-1 */
  position: relative;
  z-index: 20;
}

.admin-header > :deep([data-slot="root"]) {
  height: var(--admin-header-height, 60px);
}

/* mixed（混合）布局：侧边栏固定为 64px 图标列 */
:global(.admin-sidebar-mixed) {
  width: 4rem !important;
}

/* dual-column（双列）布局：固定双列宽度，不参与拖拽折叠 */
:global(.admin-sidebar-dual) {
  width: 18rem !important;
}
</style>
