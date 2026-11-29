<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ name: 'MSkeleton' })

interface Props {
  type?: 'table' | 'form' | 'card'
  rows?: number
  columns?: number
  fields?: number
  bordered?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  type: 'card',
  rows: 5,
  columns: 4,
  fields: 4,
  bordered: true,
})

const tableRows = computed(() => Array.from({ length: Math.max(1, props.rows) }, () => null))
const tableColumns = computed(() => Array.from({ length: Math.max(1, props.columns) }, () => null))
const formFields = computed(() => Array.from({ length: Math.max(1, props.fields) }, () => null))

const rootClass = computed(() => [
  'bg-default overflow-hidden rounded-lg',
  props.bordered ? 'border border-default' : '',
])
</script>

<template>
  <div v-if="$slots.default" :class="rootClass">
    <slot />
  </div>

  <div v-else-if="type === 'table'" :class="rootClass" aria-hidden="true">
    <div class="border-b border-default bg-elevated/50 px-4 py-3.5">
      <div class="grid gap-4" :style="{ gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))` }">
        <USkeleton v-for="(_, column) in tableColumns" :key="`header-${column}`" class="h-4 rounded" />
      </div>
    </div>

    <div class="divide-y divide-default">
      <div v-for="(_, row) in tableRows" :key="row" class="grid gap-4 px-4 py-4" :style="{ gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))` }">
        <USkeleton v-for="(_, column) in tableColumns" :key="`${row}-${column}`" class="h-4 rounded" />
      </div>
    </div>
  </div>

  <div v-else-if="type === 'form'" :class="rootClass" aria-hidden="true">
    <div class="grid gap-5 p-6 md:grid-cols-2">
      <div v-for="(_, field) in formFields" :key="field" class="space-y-2.5">
        <USkeleton class="h-3.5 w-24 rounded" />
        <USkeleton class="h-10 rounded-md" />
      </div>
    </div>
    <div class="flex justify-end border-t border-default px-6 py-4">
      <USkeleton class="h-10 w-24 rounded-md" />
    </div>
  </div>

  <div v-else :class="rootClass" aria-hidden="true">
    <div class="space-y-4 p-6">
      <USkeleton class="h-5 w-1/3 rounded" />
      <USkeleton class="h-3.5 w-full rounded" />
      <USkeleton class="h-3.5 w-11/12 rounded" />
      <USkeleton class="h-3.5 w-3/4 rounded" />
    </div>
  </div>
</template>
