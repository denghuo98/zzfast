<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetDirectives' })
definePageMeta({ layout: 'admin' })

const keyword = ref('ZFast')
const highlightColor = ref('')

const sampleText = ref(
  'ZFast 是一套面向企业管理后台的前端框架，基于 Nuxt 4 与 Nuxt UI v4 构建。'
  + 'v-highlight 指令会在文本中高亮 ZFast 关键词，且保留原始文本与结构。',
)

const rippleColor = ref('')

let toggled = false
function updateSampleText() {
  toggled = !toggled
  sampleText.value = toggled
    ? '新文本：ZFast 动态更新成功，关键词高亮应当同步刷新。'
    : '恢复文本：ZFast 仍是高亮关键词，Vue 更新后依然可见。'
}
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">指令</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        v-highlight 关键词高亮、v-ripple 点击波纹，以及 v-permission 权限控制。
      </p>
    </div>

    <!-- v-highlight -->
    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">v-highlight 关键词高亮</h2>
      </template>
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-2">
          <UInput v-model="keyword" label="关键词" size="sm" class="w-48" />
          <UInput v-model="highlightColor" label="高亮色（可空）" size="sm" class="w-48" placeholder="#fde68a" />
          <UButton size="sm" variant="soft" label="更新文本" @click="updateSampleText" />
        </div>
        <p v-highlight="{ text: keyword, color: highlightColor || undefined }" class="text-sm leading-6">
          {{ sampleText }}
        </p>
      </div>
    </UCard>

    <!-- v-ripple -->
    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">v-ripple 点击波纹</h2>
      </template>
      <div class="flex flex-wrap items-center gap-3">
        <UButton v-ripple label="默认波纹" />
        <UButton v-ripple="{ color: 'rgba(255,255,255,0.5)' }" color="primary" label="主色按钮" />
        <UButton v-ripple="{ color: 'rgba(220,38,38,0.35)' }" variant="outline" label="自定义颜色" />
        <UButton v-ripple variant="soft" label="柔和按钮" />
      </div>
      <p class="mt-3 text-xs text-muted-foreground">
        在按钮上按下鼠标即可看到圆形波纹；系统开启「减弱动态效果」时自动降级。
      </p>
    </UCard>

    <!-- v-permission -->
    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">v-permission 权限控制</h2>
      </template>
      <p class="text-sm text-muted-foreground">
        本页示例见「功能示例 → 前端权限」。此处演示三种写法：
      </p>
      <pre class="mt-3 overflow-x-auto rounded-md bg-muted p-3 text-xs"><code>&lt;UButton v-permission="'admin'" label="角色" /&gt;
&lt;UButton v-permission="['admin','auditor']" label="多角色" /&gt;
&lt;UButton v-permission="{ roles: ['admin'], permissions: ['system:user:create'] }" label="角色或权限" /&gt;</code></pre>
    </UCard>
  </div>
</template>
