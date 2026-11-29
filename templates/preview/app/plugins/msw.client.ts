// MSW 客户端插件：启用 Mock 时拦截浏览器请求。
export default defineNuxtPlugin(async () => {
  const config = useRuntimeConfig()
  const useMock = (config.public.admin as Record<string, unknown>)?.useMock as boolean ?? false

  if (!useMock || !import.meta.client) return

  const { setupWorker } = await import('msw/browser')
  const { adminMockHandlers } = await import('../mocks/handlers')

  const worker = setupWorker(...adminMockHandlers)
  await worker.start({ onUnhandledRequest: 'bypass', scope: '/preview' })
})
