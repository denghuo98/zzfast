import { watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useAdminMenu } from '../composables/useAdminMenu'
import { registerDynamicRoutes } from '../utils/registerDynamicRoutes'

export default defineNuxtPlugin(() => {
  const router = useRouter()
  const authStore = useAuthStore()
  const { menuItems, fetchDynamicMenus } = useAdminMenu()

  async function bootstrap() {
    if (!authStore.token) return
    if (await fetchDynamicMenus()) {
      registerDynamicRoutes(router, menuItems.value)
    }
  }

  void bootstrap()
  watch(() => authStore.token, (token, previousToken) => {
    if (token && token !== previousToken) void bootstrap()
  })
})
