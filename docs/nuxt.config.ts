export default defineNuxtConfig({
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
