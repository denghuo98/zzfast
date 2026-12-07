export default defineNuxtConfig({
  components: [
    {
      path: '../layers/admin-layer/app/components',
      pathPrefix: false,
      global: true,
    },
  ],
  modules: ['../layers/admin-layer/node_modules/@pinia/nuxt/dist/module.mjs'],
  pinia: {
    storesDirs: ['../layers/admin-layer/app/stores'],
  },
  hooks: {
    'components:dirs'(dirs) {
      dirs.push({
        path: '../layers/admin-layer/app/components',
        pathPrefix: false,
        global: true,
      })
    },
  },
  site: {
    url: 'https://denghuo98.github.io/zzfast'
  },
  llms: {
    domain: 'https://denghuo98.github.io/zzfast'
  },
  app: {
    baseURL: '/zzfast/'
  },
  runtimeConfig: {
    public: {
      previewBaseUrl: ''
    }
  },
  robots: {
    robotsTxt: false
  }
})
