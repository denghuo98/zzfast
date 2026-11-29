import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'

export const router = createRouter({
  history: createWebHistory('/preview/'),
  routes: [
    {
      path: '/:component',
      name: 'component-preview',
      component: App,
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/m-table',
    },
  ],
})
