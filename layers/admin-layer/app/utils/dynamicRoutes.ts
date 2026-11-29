import type { Component } from 'vue'
import SystemUserPage from '../pages/system/user/index.vue'
import SystemRolePage from '../pages/system/role/index.vue'
import SystemMenuPage from '../pages/system/menu/index.vue'
import SystemLoginLogPage from '../pages/system/login-log/index.vue'
import SystemProfilePage from '../pages/system/profile/index.vue'

type DynamicRouteComponent = Component | string

/** 完整路由路径到 Vue 组件的映射表 */
export type DynamicRouteMap = Record<string, DynamicRouteComponent>

/** admin-layer 内置页面映射；业务应用可在 app.vue 中扩展 */
const builtinDynamicRouteMap: DynamicRouteMap = {
  '/system/user': SystemUserPage,
  '/system/role': SystemRolePage,
  '/system/menu': SystemMenuPage,
  '/system/login-log': SystemLoginLogPage,
  '/system/profile': SystemProfilePage,
}

let customDynamicRouteMap: DynamicRouteMap = {}

/** 注入业务应用专属的动态路由组件映射 */
export function defineAdminDynamicRoutes(routeMap: DynamicRouteMap) {
  customDynamicRouteMap = { ...routeMap }
}

/** 获取合并后的组件映射 */
export function getDynamicRouteMap(): DynamicRouteMap {
  return { ...builtinDynamicRouteMap, ...customDynamicRouteMap }
}
