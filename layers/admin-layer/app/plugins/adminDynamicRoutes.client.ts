import { watch } from 'vue'
import { nextTick } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAdminMenu } from '../composables/useAdminMenu'
import { registerDynamicRoutes } from '../utils/registerDynamicRoutes'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const authStore = useAuthStore()
  const nuxtApp = useNuxtApp()
  const { menuItems, fetchDynamicMenus, markDynamicMenusReady, markDynamicMenusResolved } = useAdminMenu()

  async function bootstrap(force = false): Promise<void> {
    if (!authStore.token) {
      markDynamicMenusResolved()
      return
    }
    const loaded = await fetchDynamicMenus(force)
    if (loaded) registerDynamicRoutes(router, menuItems.value)
  }

  nuxtApp.runWithContext(() => bootstrap()).then(async () => {
    await nextTick()
    markDynamicMenusReady()
  })
  watch(() => authStore.token, (token, previousToken) => {
    if (token && token !== previousToken) void nuxtApp.runWithContext(() => bootstrap(true))
  })
})
