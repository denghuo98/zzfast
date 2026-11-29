<template>
  <UDashboardGroup storage="cookie" storage-key="admin-layout">
    <!-- 侧边栏 -->
    <UDashboardSidebar
      class="dark bg-slate-900"
      collapsible
      resizable
      v-model:collapsed="sidebarCollapsed"
      :default-size="15"
      :min-size="10"
      :max-size="25"
      :collapsed-size="4"
      :ui="{ body: 'no-scrollbar' }"
    >
      <template #header="{ collapsed }">
        <AdminSidebarHeader :collapsed="collapsed" />
      </template>

      <template #default="{ collapsed }">
        <AdminSidebarMenu :collapsed="collapsed" />
      </template>

      <template #footer="{ collapsed }">
        <AdminUserDropdown
          :collapsed="collapsed"
          :user-info="adminAuth.userInfo.value"
          @logout="handleLogout"
        />
      </template>
    </UDashboardSidebar>

    <!-- 顶部导航（top / mixed 布局使用） -->
    <div
      v-if="layoutStore.effectiveLayout !== 'sidebar'"
      class="dark flex items-center gap-4 border-b border-slate-800 bg-slate-900 px-4 py-2"
    >
      <NuxtLink to="/" class="flex shrink-0 items-center gap-2">
        <img v-if="isImageLogo" :src="brandLogo" alt="Logo" class="size-8" />
        <UIcon v-else :name="brandLogo" class="size-8 text-white" />
        <span
          v-if="layoutStore.effectiveLayout === 'top'"
          class="truncate text-lg font-semibold text-white"
        >
          {{ brandTitle }}
        </span>
      </NuxtLink>
      <AdminTopMenu class="min-w-0 flex-1 text-white" />
    </div>

    <!-- 主内容区 -->
    <UDashboardPanel :ui="{ body: 'bg-muted' }">
      <template #header>
        <UDashboardNavbar :ui="{ root: 'border-b border-default' }">
          <template #leading>
            <AdminHeaderCollapseButton v-if="layoutStore.effectiveLayout !== 'mixed'" />
            <AdminHeaderRefreshButton />
            <AdminHeaderBreadcrumb />
          </template>

          <template #right>
            <div class="flex items-center gap-2">
              <UDashboardSearchButton class="text-muted min-w-48" />
              <AdminNoticePanel />
              <AdminUserDropdown
                v-if="layoutStore.effectiveLayout === 'top'"
                collapsed
                :user-info="adminAuth.userInfo.value"
                @logout="handleLogout"
              />
              <AdminLayoutSwitcher />
              <MThemePanel v-if="showThemePanel" class="text-muted" />
              <AdminThemeCustomizer />
              <MFullscreenToggle />
              <AdminColorToggle class="text-muted" />
            </div>
          </template>
        </UDashboardNavbar>
      </template>

      <template #body>
        <AdminTagsView />
        <NuxtPage
          v-if="alive"
          :keepalive="keepaliveConfig"
          :page-key="pageKey"
        />
      </template>
    </UDashboardPanel>

    <!-- 命令面板（搜索弹窗） -->
    <UDashboardSearch :groups="searchGroups" />
  </UDashboardGroup>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useKeepAliveStore } from '../stores/useKeepAlive'
import { useAdminLayoutStore } from '../stores/useAdminLayout'

// Admin layout — 所有管理后台页面使用 definePageMeta({ layout: 'admin' })
// 认证数据（token / userInfo / logout）从内置 auth store 读取。
const adminAuth = useAdminAuth()
const authStore = useAuthStore()
const route = useRoute()
const keepAliveStore = useKeepAliveStore()
const layoutStore = useAdminLayoutStore()
const themeStore = useAdminThemeStore()
const sidebarCollapsed = ref(false)

layoutStore.restoreLayout()
themeStore.restoreTheme()

watch(() => layoutStore.effectiveLayout, (mode) => {
  if (mode === 'mixed') sidebarCollapsed.value = true
  else if (mode === 'sidebar') sidebarCollapsed.value = false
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
const adminConfig = computed(() => appConfig.admin as { logo?: string, title?: string } | undefined)
const brandLogo = computed(() => adminConfig.value?.logo || 'i-lucide-shield')
const isImageLogo = computed(() => brandLogo.value.startsWith('/') || brandLogo.value.startsWith('http'))
// 主题面板默认隐藏，仅当 admin.themePanel 显式为 true 时在顶栏显示
const showThemePanel = computed(() => (appConfig.admin as Record<string, unknown> | undefined)?.themePanel === true)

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
