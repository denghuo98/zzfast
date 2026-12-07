<!-- 页面内容容器：统一标题/描述/操作区，支持 card / plain 两种形态与盒装宽度 -->
<template>
  <div
    :class="[
      maxWidth === 'boxed' ? 'mx-auto w-full max-w-[1200px]' : 'w-full',
      padded ? 'p-6' : '',
    ]"
  >
    <div v-if="title || hasHeader || hasActions" class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <slot name="header">
        <div class="min-w-0">
          <h1 v-if="title" class="text-2xl font-bold">
            {{ title }}
          </h1>
          <p v-if="description" class="mt-1 text-sm text-muted-foreground">
            {{ description }}
          </p>
        </div>
      </slot>

      <div v-if="hasActions" class="flex shrink-0 items-center gap-2">
        <slot name="actions" />
      </div>
    </div>

    <div v-if="variant === 'card'" class="rounded-lg bg-default p-5 ring ring-default">
      <slot />
    </div>
    <div v-else>
      <slot />
    </div>

    <div v-if="hasFooter" class="mt-4">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MPageContent' })

interface Props {
  /** 页面标题 */
  title?: string
  /** 页面描述 */
  description?: string
  /** 内容形态：card 使用卡片底（bg-default + ring），plain 直接铺开 */
  variant?: 'card' | 'plain'
  /** 是否加页面内边距（p-6） */
  padded?: boolean
  /** 最大宽度：full 铺满 / boxed 限宽 1200px 居中 */
  maxWidth?: 'full' | 'boxed'
}

withDefaults(defineProps<Props>(), {
  title: undefined,
  description: undefined,
  variant: 'plain',
  padded: true,
  maxWidth: 'full',
})

const slots = useSlots()
const hasHeader = computed(() => !!slots.header)
const hasActions = computed(() => !!slots.actions)
const hasFooter = computed(() => !!slots.footer)
</script>
