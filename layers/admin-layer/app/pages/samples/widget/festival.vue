<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">节日祝福</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        useCeremony 节日能力 + MFestivalText 滚动祝福文案。
      </p>
    </div>

    <MFestivalText />

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <UCard>
        <template #header>
          <h3 class="font-semibold">今天</h3>
        </template>
        <p class="text-sm text-muted">
          {{ todayText }}
        </p>
        <p class="mt-2 text-lg font-semibold text-highlighted">
          {{ ceremony.isFestival.value ? `今天是 ${ceremony.currentFestival.value.name}` : '今天不是节日' }}
        </p>
      </UCard>

      <UCard>
        <template #header>
          <h3 class="font-semibold">下一个节日</h3>
        </template>
        <template v-if="ceremony.nextFestival.value">
          <p class="text-lg font-semibold text-highlighted">
            {{ ceremony.nextFestival.value.name }}
          </p>
          <p class="mt-1 text-sm text-muted">
            {{ ceremony.nextFestival.value.month }}月{{ ceremony.nextFestival.value.day }}日 · 还有 {{ ceremony.daysUntilNext.value }} 天
          </p>
        </template>
        <p v-else class="text-sm text-muted">
          暂无节日配置
        </p>
      </UCard>

      <UCard>
        <template #header>
          <h3 class="font-semibold">全部节日</h3>
        </template>
        <ul class="space-y-1 text-sm text-muted">
          <li v-for="item in ceremony.festivals.value" :key="item.key" class="flex justify-between gap-2">
            <span>{{ item.name }}</span>
            <span class="text-dimmed">{{ item.month }}月{{ item.day }}日</span>
          </li>
        </ul>
      </UCard>
    </div>

    <UCard>
      <template #header>
        <h3 class="font-semibold">自定义文案</h3>
      </template>
      <MFestivalText text="这是一条自定义祝福：愿您工作顺利、生活美满、天天开心！" :speed="40" />
      <p class="mt-3 text-xs text-muted">
        通过 <code class="text-primary">app.config.admin.ceremony</code> 可覆盖节日日期、文案或关闭能力。
      </p>
    </UCard>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetFestival' })
definePageMeta({ layout: 'admin' })

const ceremony = useCeremony()

const todayText = computed(() => {
  const date = ceremony.today.value
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
})
</script>
