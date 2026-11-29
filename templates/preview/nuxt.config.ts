// 组件预览工程：extends admin-layer，供文档站 iframe 嵌入实时预览。
// 只渲染单个组件（无 Admin 布局），允许跨域 iframe。
export default defineNuxtConfig({
  extends: ['../../layers/admin-layer'],

  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  devServer: {
    host: '0.0.0.0',
    port: 8040,
  },

  runtimeConfig: {
    public: {
      admin: {
        exposeSamples: false,
        useMock: true,
      },
    },
  },

  // 允许文档站 iframe 嵌入
  nitro: {
    routeRules: {
      '/preview/**': {
        headers: {
          'X-Frame-Options': 'ALLOWALL',
          'Access-Control-Allow-Origin': '*',
        },
      },
    },
  },
})
