<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetRichText' })
definePageMeta({ layout: 'admin' })

const content = ref('# 富文本示例\n\n支持常用格式工具栏：加粗、斜体、列表、引用、代码块与撤销/重做。')
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">富文本</h1>
      <p class="mt-1 text-sm text-muted-foreground">MRichText 基于 Nuxt UI UEditor（TipTap v3），支持 Markdown / HTML / JSON。</p>
    </div>
    <UCard>
      <MRichText v-model="content" content-type="markdown" class="min-h-64" />
    </UCard>
  </div>
</template>
