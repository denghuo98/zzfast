<!-- 图片卡片：封面图 + 分类徽标 + 标题 + 元信息，支持失败占位与悬停效果 -->
<template>
  <component
    :is="to ? NuxtLink : 'div'"
    :to="to"
    class="group relative flex flex-col overflow-hidden rounded-lg bg-default ring ring-default transition-shadow hover:shadow-md"
  >
    <div class="relative aspect-[16/10] w-full overflow-hidden bg-muted">
      <img
        v-if="!imageFailed"
        :src="image"
        :alt="title"
        loading="lazy"
        class="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        @error="imageFailed = true"
      />
      <div v-else class="flex size-full flex-col items-center justify-center gap-1 text-muted">
        <UIcon name="i-lucide-image-off" class="size-6" />
        <span class="text-xs">图片加载失败</span>
      </div>
    </div>

    <div v-if="loading" class="absolute inset-0 z-10 flex items-center justify-center bg-default/70">
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="flex flex-1 flex-col gap-1.5 p-3">
      <UBadge v-if="category" size="xs" variant="soft" color="neutral" class="self-start">
        {{ category }}
      </UBadge>
      <h4 class="line-clamp-2 text-sm font-semibold text-highlighted">
        {{ title }}
      </h4>
      <div class="mt-auto flex flex-wrap items-center gap-3 text-xs text-muted">
        <span v-if="readTime" class="flex items-center gap-1">
          <UIcon name="i-lucide-clock" class="size-3" />{{ readTime }}
        </span>
        <span v-if="views !== undefined" class="flex items-center gap-1">
          <UIcon name="i-lucide-eye" class="size-3" />{{ views.toLocaleString() }}
        </span>
        <span v-if="comments !== undefined" class="flex items-center gap-1">
          <UIcon name="i-lucide-message-circle" class="size-3" />{{ comments }}
        </span>
      </div>
      <p v-if="date" class="text-xs text-muted">
        {{ date }}
      </p>
    </div>
  </component>
</template>

<script setup lang="ts">
defineOptions({ name: 'MImageCard' })

interface Props {
  /** 封面图地址 */
  image: string
  /** 标题 */
  title: string
  /** 分类徽标 */
  category?: string
  /** 阅读时长 */
  readTime?: string
  /** 浏览数 */
  views?: number
  /** 评论数 */
  comments?: number
  /** 日期文案 */
  date?: string
  /** 点击跳转地址 */
  to?: string
  /** 加载遮罩 */
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
})
const imageFailed = ref(false)

watch(() => props.image, () => { imageFailed.value = false })
</script>
