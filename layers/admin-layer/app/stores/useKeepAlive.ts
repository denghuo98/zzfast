import { computed } from 'vue'
import { defineStore } from 'pinia'

const KEEPALIVE_MAX = 10

const SEGMENT_RE = /^[a-zA-Z0-9]+$/

export const useKeepAliveStore = defineStore('admin-keepalive', () => {
  const cacheNames = ref<string[]>([])

  const include = computed(() => [...cacheNames.value])

  function pathToComponentName(path: string) {
    const routePath = path.split('?')[0]!.split('#')[0]!
    const segments = routePath
      .split('/')
      .filter(Boolean)
      .map((segment) => {
        if (segment.startsWith(':')) {
          const parameterName = segment.slice(1).replace(/[^a-zA-Z0-9]/g, '')
          return parameterName.charAt(0).toUpperCase() + parameterName.slice(1)
        }
        if (!SEGMENT_RE.test(segment)) return ''
        return segment.charAt(0).toUpperCase() + segment.slice(1)
      })
    return segments.filter(Boolean).join('')
  }

  function add(componentName: string) {
    if (!componentName) return
    if (!cacheNames.value.includes(componentName)) {
      cacheNames.value = [...cacheNames.value, componentName].slice(-KEEPALIVE_MAX)
    }
  }

  function remove(componentName: string) {
    cacheNames.value = cacheNames.value.filter(name => name !== componentName)
  }

  function addPath(path: string) {
    add(pathToComponentName(path))
  }

  return {
    cacheNames,
    include,
    pathToComponentName,
    add,
    remove,
    addPath,
    max: KEEPALIVE_MAX,
  }
})
