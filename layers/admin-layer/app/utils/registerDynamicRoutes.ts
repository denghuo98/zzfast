import type { Router } from 'vue-router'
import type { AdminMenuItem } from '../types/admin'
import { getDynamicRouteMap } from './dynamicRoutes'

const registeredPaths = new Set<string>()

/** 把菜单中已有组件映射且不冲突的路径注册到 Vue Router */
export function registerDynamicRoutes(router: Router, menus: AdminMenuItem[]) {
  const routeMap = getDynamicRouteMap()
  for (const menu of flattenMenus(menus)) {
    if (!menu.to || registeredPaths.has(menu.to)) continue

    const component = routeMap[menu.to]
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
