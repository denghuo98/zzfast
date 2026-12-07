<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetBackToTop' })
definePageMeta({ layout: 'admin' })

const target = ref<HTMLDivElement | null>(null)
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">回到顶部</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        MBackToTop 固定在右下角，滚动超过阈值后显示，点击平滑回到顶部。默认会自动查找最近的可滚动祖先容器。
      </p>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">自动检测滚动容器</h2>
      </template>
      <p class="text-sm text-muted-foreground">
        未传 target 时，组件会向上查找最近的 overflow-y: auto/scroll 祖先；在 admin 布局中是内容区 [data-slot="body"]，不再依赖 window。
        继续向下滚动本页，右下角会出现「回到顶部」按钮。
      </p>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">容器级（自定义 target）</h2>
      </template>
      <div ref="target" class="h-64 overflow-y-auto rounded-md border border-default p-4">
        <p v-for="n in 30" :key="n" class="py-2 text-sm text-muted-foreground">
          第 {{ n }} 行内容 —— 在容器内向下滚动，页面右下角会浮现「回顶」按钮，点击后滚动容器回到顶部。
        </p>
      </div>
      <MBackToTop
        :target="target"
        :visibility-height="120"
        :right="24"
        :bottom="96"
        text="回顶"
      />
    </UCard>

    <!-- 让页面本身产生滚动，方便验证默认行为 -->
    <UCard v-for="n in 12" :key="`row-${n}`">
      <p class="text-sm text-muted-foreground">
        第 {{ n }} 段占位内容，用于产生页面滚动。向下滚动后，右下角的默认「回到顶部」按钮会出现。
      </p>
    </UCard>

    <!-- 自动检测滚动容器 -->
    <MBackToTop :visibility-height="300" />
  </div>
</template>
