import { computed } from 'vue'
import { checkRole } from '../utils/roles'
import { useAuthStore } from '../stores/auth'

export function usePermission() {
  const authStore = useAuthStore()
  const userRoles = computed(() => authStore.userInfo?.roles ?? [])

  const hasRole = (requiredRoles?: string | string[]) => checkRole(userRoles.value, requiredRoles)

  return {
    userRoles,
    hasRole,
    ready: computed(() => !!authStore.userInfo),
  }
}
