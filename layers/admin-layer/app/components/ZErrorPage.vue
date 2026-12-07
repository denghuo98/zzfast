<script setup lang="ts">
import img403 from '../assets/images/exception/403.svg'
import img404 from '../assets/images/exception/404.svg'
import img500 from '../assets/images/exception/500.svg'

const props = withDefaults(defineProps<{
  statusCode: string
  title: string
  description?: string
}>(), {
  description: undefined,
})

/** 对齐 Art Design Pro：401 复用 403 插图，其余未知状态使用 500 插图 */
const illustration = computed(() => {
  switch (props.statusCode) {
    case '403':
    case '401':
      return img403
    case '404':
      return img404
    default:
      return img500
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-muted p-6">
    <div class="flex w-full min-w-0 items-center justify-center max-md:flex-col max-md:text-center">
      <MThemeSvg
        :src="illustration"
        :alt="`${statusCode} ${title}`"
        :size="400"
        class="max-w-full shrink-0 select-none"
      />
      <div class="ml-[60px] w-[300px] max-md:ml-0 max-md:mt-10 max-md:w-full">
        <h1 class="sr-only">{{ statusCode }} {{ title }}</h1>
        <p class="text-xl leading-7 text-muted">
          {{ description }}
        </p>
        <div class="mt-5 flex flex-wrap items-center gap-3 max-md:justify-center">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </div>
</template>
