// zzadmin 前端案例：extends 本地 admin-layer，配置静态菜单与后端代理。
// 发布后业务方改为 extends ['@zzfast/admin-layer'] 并 npm 安装即可。
export default defineNuxtConfig({
  extends: ['../../../layers/admin-layer'],

  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // 本地开发不依赖 Google Fonts / Fontsource，避免外网超时拖慢首屏。
  fonts: {
    providers: { google: false, googleicons: false, fontsource: false },
  },

  devServer: {
    host: '0.0.0.0',
    port: 3003,
  },

  runtimeConfig: {
    public: {
      admin: {
        title: 'ZZAdmin',
        exposeSamples: true,
        // 与后端 templates/zzadmin/backend/config.yaml 的 system.requestEncryptKey 保持一致
        requestEncryptKey: '1234567890abcdef',
      },
    },
  },

  // admin-layer 是本地路径（extend），其 node_modules 与案例项目各自解析时
  // 会出现两份 pinia / TipTap（导致 ProseMirror plugin key 重复），强制去重到本项目的副本。
  vite: {
    resolve: {
      dedupe: [
        'pinia',
        '@tiptap/core',
        '@tiptap/pm',
        '@tiptap/vue-3',
        '@tiptap/starter-kit',
        '@tiptap/extension-emoji',
        '@tiptap/extension-table',
        '@tiptap/extension-list',
        'prosemirror-state',
      ],
    },
  },

  // 开发环境将 /admin 代理到后端（生产由 nginx 反代）
  nitro: {
    devProxy: {
      '/admin': {
        target: `${process.env.ZZADMIN_BACKEND_ORIGIN || 'http://127.0.0.1:8010'}/admin`,
        changeOrigin: true,
      },
    },
  },
})
