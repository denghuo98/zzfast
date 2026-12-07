import { computed } from 'vue'
import { checkRole } from '../utils/roles'
import { useAuthStore } from '../stores/auth'
import type { AdminUserInfo } from '../types/admin-api'

type UserInfoWithPermissions = AdminUserInfo & { permissions?: string[]; perms?: string[] }

export function usePermission() {
  const authStore = useAuthStore()
  const userRoles = computed(() => authStore.userInfo?.roles ?? [])
  const userPermissions = computed(() => {
    const info = authStore.userInfo as UserInfoWithPermissions | null
    return info?.permissions ?? info?.perms ?? []
  })

  const hasRole = (requiredRoles?: string | string[]) => checkRole(userRoles.value, requiredRoles)

  const hasPermission = (requiredPermissions?: string | string[]) => {
    if (!requiredPermissions || (Array.isArray(requiredPermissions) && requiredPermissions.length === 0)) return true
    const required = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions]
    return required.some(perm => userPermissions.value.includes(perm))
  }

  return {
    userRoles,
    userPermissions,
    hasRole,
    hasPermission,
    ready: computed(() => !!authStore.userInfo),
  }
}
