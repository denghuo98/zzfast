declare module '*.vue' {
  import type { Component } from 'vue'
  const component: Component
  export default component
}

declare module '@vue/runtime-core' {
  export * from '../../node_modules/vue/dist/vue.d.mts'
}
