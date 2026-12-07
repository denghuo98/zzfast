import { useAuthStore } from '../stores/auth'
import { useAdminMenu } from '../composables/useAdminMenu'
import { usePermission } from '../composables/usePermission'

/** 无需页面权限校验的路由（支持精确匹配和 `/**` 结尾的前缀匹配） */
const PAGE_PERMISSION_WHITELIST = [
  '/',
  '/system/profile',
]

/**
 * Admin 页面中间件 —— 校验登录态。
 *
 * 仅判断 cookie 是否存在并不够：后端停止或 token 过期时 cookie 仍在，
 * 因此这里会向后端请求用户信息确认会话真实有效（带超时与短期缓存）。
 * 校验失败时清空 token / 用户信息，并重定向到 /login 携带 redirect 回跳地址。
 *
 * 登录有效后校验当前路径是否在动态菜单范围内；超管与白名单路由直接放行。
 * 403/404/500 等错误页自身未挂载 admin 中间件，因此不会形成重定向循环。
 *
 * 服务端跳过（HTTP 层认证由后端 AdminAuth 中间件保证）。
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const authStore = useAuthStore()
  const valid = await authStore.validateSession()

  if (!valid) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  if (isWhitelisted(to.path) || usePermission().hasRole('super')) return

  const { menuItems, waitForDynamicMenus } = useAdminMenu()
  await waitForDynamicMenus()
  if (isMenuPathAllowed(menuItems.value, to.path)) return

  return navigateTo({
    path: '/403',
    query: { from: to.fullPath },
  })
})

function isWhitelisted(path: string): boolean {
  return PAGE_PERMISSION_WHITELIST.some((allowedPath) => {
    if (allowedPath === '/**') return true
    if (allowedPath.endsWith('/**')) return path.startsWith(allowedPath.slice(0, -3))
    return path === allowedPath
  })
}

function isMenuPathAllowed(menus: ReturnType<typeof useAdminMenu>['menuItems']['value'], path: string): boolean {
  return menus.some((menu) => {
    if (!menu.to || menu.external) return false
    if (menu.to === path || path.startsWith(`${menu.to}/`)) return true
    return menu.children ? isMenuPathAllowed(menu.children, path) : false
  })
}
