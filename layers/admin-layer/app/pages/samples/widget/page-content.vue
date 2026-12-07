<template>
  <MPageContent
    title="页面内容容器"
    description="MPageContent 统一页面标题/描述/操作区，支持 plain 与 card 两种形态。"
  >
    <template #actions>
      <UButton size="sm" variant="outline" icon="i-lucide-refresh-cw" label="刷新" />
      <UButton size="sm" icon="i-lucide-plus" label="新建" />
    </template>

    <div class="space-y-6">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MStatsCard
          v-for="card in statsCards"
          :key="card.id"
          :title="card.title"
          :value="card.value"
          :icon="card.icon"
          :trend="card.trend"
          :trend-type="card.trendType"
        />
      </div>

      <MPageContent title="Card 形态" description="variant=card 时内容使用卡片底（bg-default + ring）。" variant="card" :padded="false">
        <template #actions>
          <UButton size="sm" variant="ghost" icon="i-lucide-ellipsis" square aria-label="更多" />
        </template>
        <p class="text-sm text-muted-foreground">
          这是一段放在卡片形态容器内的正文。浅色 / 深色下均使用语义化背景与边框，与设置面板的容器宽度互不干扰。
        </p>
      </MPageContent>

      <MPageContent title="Boxed 宽度" description="maxWidth=boxed 将内容限宽 1200px 并居中。" variant="card" :padded="false" max-width="boxed">
        <p class="text-sm text-muted-foreground">
          该区块被限制在 1200px 内并水平居中，可配合宽屏展示。
        </p>
      </MPageContent>
    </div>
  </MPageContent>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetPageContent' })
definePageMeta({ layout: 'admin' })

const statsCards = [
  { id: 1, title: '今日订单', value: 1280, icon: 'i-lucide-shopping-cart', trend: '+12.5%', trendType: 'up' as const },
  { id: 2, title: '今日访客', value: 8642, icon: 'i-lucide-users', trend: '+3.2%', trendType: 'up' as const },
  { id: 3, title: '退款率', value: 13, icon: 'i-lucide-rotate-ccw', trend: '-1.4%', trendType: 'down' as const },
  { id: 4, title: '平均响应', value: 240, icon: 'i-lucide-timer', trend: '0.0%', trendType: 'neutral' as const },
]
</script>
