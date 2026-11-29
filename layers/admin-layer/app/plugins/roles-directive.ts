import type { Directive, DirectiveBinding } from 'vue'
import { watch } from 'vue'
import { usePermission } from '../composables/usePermission'

const rolesDirective: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    if (import.meta.server) return

    const { ready, userRoles, hasRole } = usePermission()
    const updateVisibility = () => {
      el.style.display = ready.value && hasRole(binding.value) ? '' : 'none'
    }

    updateVisibility()
    const stopWatch = watch([ready, userRoles], updateVisibility, { flush: 'post' })

    el.__vRolesStopWatch = stopWatch
  },
  updated(el, binding) {
    if (import.meta.server) return

    const { ready, hasRole } = usePermission()
    el.style.display = ready.value && hasRole(binding.value) ? '' : 'none'
  },
  unmounted(el) {
    el.__vRolesStopWatch?.()
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('roles', rolesDirective)
})
