import type { Router } from 'vue-router'
import { defineComponent, h } from 'vue'
import type { AdminMenuItem } from '../types/admin'
import { getDynamicRouteMap } from './dynamicRoutes'

const registeredPaths = new Set<string>()
const placeholderComponent = defineComponent({
  setup() {
    return () => h('div', { class: 'p-6 text-sm text-muted' }, '页面组件未配置，请在业务应用中通过 defineAdminDynamicRoutes 注册。')
  },
})

/** 把菜单中已有组件映射且不冲突的路径注册到 Vue Router */
export function registerDynamicRoutes(router: Router, menus: AdminMenuItem[]) {
  const routeMap = getDynamicRouteMap()
  for (const menu of flattenMenus(menus)) {
    if (!menu.to || registeredPaths.has(menu.to)) continue

    const component = routeMap[menu.to] || placeholderComponent
    if (!component || router.resolve(menu.to).matched.length > 0) continue

    router.addRoute({
      name: `dynamic:${menu.to}`,
      path: menu.to,
      component,
      meta: {
        layout: 'admin',
        middleware: 'admin',
      },
    })
    registeredPaths.add(menu.to)
  }
}

function flattenMenus(items: AdminMenuItem[]) {
  return items.flatMap(item => [item, ...flattenMenus(item.children ?? [])])
}
