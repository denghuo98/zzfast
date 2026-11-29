<script setup lang="ts">
const activeScene = ref('builtin')
const type = ref<'table' | 'form' | 'card'>('table')
const rows = ref(5)
const columns = ref(5)
const fields = ref(6)
const bordered = ref(true)
const loading = ref(true)

const sceneOptions = [
  { label: '内置骨架', value: 'builtin' },
  { label: '参数与样式', value: 'params' },
  { label: '自定义骨架', value: 'custom' },
  { label: '首屏切换', value: 'switch' },
  { label: '边界配置', value: 'boundary' },
]

const sceneGuide = computed(() => ({
  builtin: { business: '首屏加载不能闪白，也不能让用户误以为页面卡死。', best: '表格用 table，表单用 form，摘要卡片用 card。', production: '骨架结构应接近真实内容，避免加载后大幅跳动。' },
  params: { business: '不同页面信息密度不同，骨架需要跟随业务密度。', best: '用行列参数还原真实表格，避免固定 3 行假象。', production: '参数来自页面配置时设置最大行列上限。' },
  custom: { business: '复杂详情页包含图表、指标和操作区，需要局部骨架。', best: '用默认插槽保留容器规范，内部按区域占位。', production: '自定义骨架同样保持 aria-hidden，不干扰读屏。' },
  switch: { business: '骨架只是数据状态，真实组件必须在数据就绪后接管。', best: '用同一容器切换骨架和组件，避免布局位移。', production: '慢接口优先返回可渲染的聚合数据。' },
  boundary: { business: '小卡片和全屏详情对边框、行列的容错要求不同。', best: 'embedded 场景关闭外框，长表格保留边框和滚动。', production: '骨架时间超过 8 秒应解释原因或提供反馈入口。' },
})[activeScene.value])
</script>

<template>
  <div class="min-h-screen bg-default p-5">
    <header class="mb-5">
      <h1 class="text-xl font-semibold">MSkeleton 企业级场景预览</h1>
      <p class="mt-1 text-sm text-muted">覆盖内置布局、密度参数、自定义占位、首屏切换和边界配置。</p>
    </header>

    <div class="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside class="border border-default rounded-md bg-elevated/30 p-3">
        <UButton
          v-for="scene in sceneOptions"
          :key="scene.value"
          :label="scene.label"
          :color="activeScene === scene.value ? 'primary' : 'neutral'"
          :variant="activeScene === scene.value ? 'soft' : 'ghost'"
          block
          class="mb-1 justify-start"
          @click="activeScene = scene.value"
        />
      </aside>

      <main class="min-w-0 space-y-4">
        <section class="border border-default rounded-md p-4">
          <h2 class="text-base font-semibold">{{ sceneOptions.find(item => item.value === activeScene)?.label }}</h2>
          <dl class="mt-3 grid gap-3 text-sm md:grid-cols-3">
            <div><dt class="text-muted text-xs">业务问题</dt><dd>{{ sceneGuide.business }}</dd></div>
            <div><dt class="text-muted text-xs">推荐用法</dt><dd>{{ sceneGuide.best }}</dd></div>
            <div><dt class="text-muted text-xs">生产注意事项</dt><dd>{{ sceneGuide.production }}</dd></div>
          </dl>
        </section>

        <section class="border border-default rounded-md p-4">
          <div class="mb-4 flex flex-wrap items-center gap-3">
            <USelect v-if="activeScene !== 'custom'" v-model="type" :items="['table', 'form', 'card']" size="xs" class="w-32" />
            <template v-if="type === 'table' || activeScene === 'boundary'">
              <UInput v-model.number="rows" type="number" size="xs" class="w-20" />
              <UInput v-model.number="columns" type="number" size="xs" class="w-20" />
            </template>
            <template v-if="type === 'form'">
              <UInput v-model.number="fields" type="number" size="xs" class="w-20" />
            </template>
            <UCheckbox v-model="bordered" label="外边框" />
            <UButton size="xs" variant="soft" :label="loading ? '显示真实内容' : '显示骨架'" @click="loading = !loading" />
          </div>

          <div class="space-y-5">
            <MSkeleton
              v-if="loading || activeScene !== 'switch'"
              :type="type"
              :rows="rows"
              :columns="columns"
              :fields="fields"
              :bordered="bordered"
            >
              <template v-if="activeScene === 'custom'" #default>
                <div class="space-y-4 p-5">
                  <div class="grid grid-cols-3 gap-4">
                    <div v-for="item in 3" :key="item" class="border border-default rounded-md p-4">
                      <USkeleton class="h-3 w-16 rounded" />
                      <USkeleton class="mt-3 h-6 w-20 rounded" />
                      <USkeleton class="mt-3 h-3 w-24 rounded" />
                    </div>
                  </div>
                  <USkeleton class="h-40 w-full rounded-md" />
                </div>
              </template>
            </MSkeleton>

            <UCard v-else>
              <template #header>
                季度经营看板
              </template>
              <p class="text-sm">收入同比增长 18.4%，交付项目按时率提升至 94%。</p>
              <MLineChart
                class="mt-4"
                height="220px"
                :data="[120, 168, 150, 210, 240, 288]"
                :x-axis-data="['7月', '8月', '9月', '10月', '11月', '12月']"
                show-area-color
              />
            </UCard>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>
