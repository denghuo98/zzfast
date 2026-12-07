<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetResultPage' })
definePageMeta({ layout: 'admin' })
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">结果页</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        MResultPage 提供 success / warning / error / info 四种状态，支持 page（整页居中）与 card（卡片内）两种形态。
      </p>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <UCard>
        <MResultPage
          status="success"
          title="提交成功"
          description="你的表单已成功提交，我们会在 1~3 个工作日内处理。"
          variant="card"
        >
          <template #actions>
            <UButton label="返回列表" icon="i-lucide-arrow-left" />
            <UButton label="查看详情" variant="outline" />
          </template>
        </MResultPage>
      </UCard>

      <UCard>
        <MResultPage
          status="error"
          title="操作失败"
          description="服务器开小差了，请稍后重试。"
          variant="card"
        >
          <template #actions>
            <UButton label="重新提交" icon="i-lucide-rotate-cw" />
          </template>
        </MResultPage>
      </UCard>

      <UCard>
        <MResultPage
          status="warning"
          title="需要确认"
          description="检测到你的账号存在异常登录，请确认是否为本人操作。"
          variant="card"
        >
          <template #actions>
            <UButton color="warning" label="确认本人" />
            <UButton variant="outline" label="不是我" />
          </template>
        </MResultPage>
      </UCard>

      <UCard>
        <MResultPage
          status="info"
          title="暂无数据"
          description="当前筛选条件下没有找到任何记录，试试调整筛选条件。"
          variant="card"
        >
          <template #actions>
            <UButton label="刷新" icon="i-lucide-refresh-cw" />
          </template>
        </MResultPage>
      </UCard>
    </div>
  </div>
</template>
