import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createHead } from '@unhead/vue/client'
import ui from '@nuxt/ui/vue-plugin'
import '../../app/assets/css/main.css'
import { router } from './router'
import App from './App.vue'
import { setupPreviewWorker } from './mocks/browser'

async function bootstrap() {
  await setupPreviewWorker()
  const app = createApp(App)
  app.use(router)
  app.use(createPinia())
  app.use(createHead())
  app.use(ui)
  app.mount('#app')
}

void bootstrap()
