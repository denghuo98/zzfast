<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetTextScroll' })
definePageMeta({ layout: 'admin' })
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">文字滚动</h1>
      <p class="mt-1 text-sm text-muted-foreground">MTextScroll 自研 CSS 动画，支持四个方向与多种类型。</p>
    </div>
    <div class="space-y-3">
      <MTextScroll text="系统将于今晚 23:00 ~ 次日 02:00 进行维护升级，期间服务可能短暂不可用，敬请谅解。" type="info" />
      <MTextScroll text="恭喜您，本月目标已提前完成！" type="success" :speed="80" />
      <MTextScroll text="这是一条从右向左的滚动通知，方向为 right。" type="warning" direction="right" :speed="60" show-close />
    </div>
  </div>
</template>
