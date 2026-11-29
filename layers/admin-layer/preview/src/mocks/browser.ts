import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

const enableMock = import.meta.env.VITE_PREVIEW_USE_MOCK !== 'false'

export const worker = setupWorker(...handlers)

export async function setupPreviewWorker() {
  if (!enableMock) return
  await worker.start({
    serviceWorker: { url: '/preview/mockServiceWorker.js' },
    quiet: false,
    onUnhandledRequest: 'warn',
  })
}
