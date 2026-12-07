<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-2xl font-bold">卡片</h1>
      <p class="text-muted-foreground mt-1">卡片组件族：统计 / 进度 / 图表 / 数据列表 / 时间线 / 图片。</p>
    </div>

    <!-- 1. 统计卡片（文字） -->
    <div>
      <h2 class="text-lg font-semibold mb-3">统计卡片（文字）</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MStatsCard
          v-for="card in statsCards"
          :key="card.id"
          :title="card.title"
          :value="card.count"
          :description="card.description"
          :icon="card.icon"
          :icon-class="card.iconClass"
          :icon-color="card.iconColor"
        />
      </div>
    </div>

    <!-- 2. 统计卡片（数字滚动 + 趋势） -->
    <div>
      <h2 class="text-lg font-semibold mb-3">统计卡片（数字滚动 + 趋势）</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MStatsCard
          v-for="card in trendCards"
          :key="card.id"
          :title="card.title"
          :value="card.count"
          :description="card.description"
          :icon="card.icon"
          :icon-class="card.iconClass"
          :icon-color="card.iconColor"
          :trend="card.trend"
          :trend-type="card.trendType"
          count-to
        />
      </div>
    </div>

    <!-- 3. 进度卡片 -->
    <div>
      <h2 class="text-lg font-semibold mb-3">进度卡片</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MProgressCard
          v-for="proj in progressCards"
          :key="proj.id"
          :title="proj.title"
          :percentage="proj.percentage"
          :color="proj.uiColor"
        />
      </div>
    </div>

    <!-- 4. 进度卡片（icon） -->
    <div>
      <h2 class="text-lg font-semibold mb-3">进度卡片（icon）</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MProgressCard
          v-for="proj in progressCards"
          :key="'icon-' + proj.id"
          :title="proj.title"
          :percentage="proj.percentage"
          :color="proj.uiColor"
          :icon="proj.icon"
          :icon-class="proj.iconClass"
          :icon-color="proj.iconColor"
        />
      </div>
    </div>

    <!-- 5. 图表卡片（小图表） -->
    <div>
      <h2 class="text-lg font-semibold mb-3">图表卡片（小图表）</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MChartCard title="新用户" description="过去7天" height="9rem">
          <template #extra><span class="text-xs text-success">+1.2%</span></template>
          <MLineChart height="100%" :data="[120,132,101,134,90,230,210]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" smooth />
        </MChartCard>
        <MChartCard title="浏览量" description="过去14天" height="9rem">
          <template #extra><span class="text-xs text-error">-4.15%</span></template>
          <MBarChart height="100%" :data="[120,100,150,140,90,120,130]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" bar-width="45%" />
        </MChartCard>
        <MChartCard title="粉丝数" description="过去30天" height="9rem">
          <template #extra><span class="text-xs text-success">+1.2%</span></template>
          <MLineChart height="100%" :data="[150,180,160,200,180,220,240]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" smooth show-area-color />
        </MChartCard>
        <MChartCard title="粉丝量" description="较去年 +18%" height="9rem">
          <template #extra>
            <span class="flex items-center gap-2 text-xs text-muted">
              <span class="flex items-center gap-1"><span class="size-2 rounded-full bg-primary" />2022</span>
              <span class="flex items-center gap-1"><span class="size-2 rounded-full bg-slate-200" />2021</span>
            </span>
          </template>
          <MPieChart height="100%" :data="[{name:'2022',value:50},{name:'2021',value:40}]" :radius="['70%','90%']" :show-tooltip="false" />
        </MChartCard>
      </div>
    </div>

    <!-- 6. 图表卡片（大图表） -->
    <div>
      <h2 class="text-lg font-semibold mb-3">图表卡片（大图表）</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MChartCard title="新用户" description="过去7天" height="11rem">
          <template #extra><span class="text-xs text-success">+1.2%</span></template>
          <MLineChart height="100%" :data="[120,132,101,134,90,230,210]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" smooth />
        </MChartCard>
        <MChartCard title="浏览量" description="过去14天" height="11rem">
          <template #extra><span class="text-xs text-error">-4.15%</span></template>
          <MBarChart height="100%" :data="[120,100,150,140,90,120,130,110]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" bar-width="50%" />
        </MChartCard>
        <MChartCard title="粉丝数" description="过去30天" height="11rem">
          <template #extra><span class="text-xs text-success">+1.2%</span></template>
          <MLineChart height="100%" :data="[150,180,160,200,180,220,240]" :show-axis-label="false" :show-axis-line="false" :show-split-line="false" :show-tooltip="false" smooth show-area-color />
        </MChartCard>
        <MChartCard title="粉丝量" description="较11月 -18%" height="11rem">
          <template #extra><span class="text-xs text-error">-18%</span></template>
          <MPieChart height="100%" :data="[{name:'12月',value:70},{name:'11月',value:30}]" :radius="['60%','85%']" :show-tooltip="false" />
        </MChartCard>
      </div>
    </div>

    <!-- 7. 数据列表卡片 -->
    <div>
      <h2 class="text-lg font-semibold mb-3">数据列表卡片</h2>
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <MDataListCard title="待办事项" :items="todoItems" />
        <MDataListCard title="最近活动" :items="activityItems">
          <template #footer>
            <UButton variant="ghost" size="sm" block>查看更多</UButton>
          </template>
        </MDataListCard>
        <MDataListCard title="最近交易" :items="txnItems" />
      </div>
    </div>

    <!-- 8. 时间线卡片 -->
    <div>
      <h2 class="text-lg font-semibold mb-3">时间线卡片</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <MTimelineListCard title="今日动态" :items="timelineData" />
        <MTimelineListCard title="暂无动态" :items="[]" />
      </div>
    </div>

    <!-- 9. 图片卡片 -->
    <div>
      <h2 class="text-lg font-semibold mb-3">图片卡片</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MImageCard
          v-for="card in imageCards"
          :key="card.id"
          :image="card.imageUrl"
          :title="card.title"
          :category="card.category"
          :read-time="card.readTime"
          :views="card.views"
          :comments="card.comments"
          :date="card.date"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesTemplateCards' })

definePageMeta({ layout: 'admin' })

const statsCards = [
  { id: 1, title: '销售产品', count: 1235, description: '鞋子、牛仔裤、派对服装、手表', icon: 'i-lucide-bar-chart-3', iconClass: 'bg-info/10', iconColor: 'text-info' },
  { id: 2, title: '活跃用户', count: 5000, description: '日活跃用户超过 5,000+', icon: 'i-lucide-user-round-search', iconClass: 'bg-warning/10', iconColor: 'text-warning' },
  { id: 3, title: '总收入', count: 35000, description: '月收入超过 ¥350,000+', icon: 'i-lucide-banknote', iconClass: 'bg-secondary/10', iconColor: 'text-secondary' },
  { id: 4, title: '客户评价', count: 4800, description: '平均评分 4.8/5', icon: 'i-lucide-message-circle', iconClass: 'bg-error/10', iconColor: 'text-error' },
]

const trendCards = [
  { id: 1, title: '销售产品', count: 1235, description: '较上月增长', icon: 'i-lucide-bar-chart-3', iconClass: 'bg-info/10', iconColor: 'text-info', trend: '+1.2%', trendType: 'up' as const },
  { id: 2, title: '活跃用户', count: 5000, description: '较上月下滑', icon: 'i-lucide-user-round-search', iconClass: 'bg-warning/10', iconColor: 'text-warning', trend: '-0.8%', trendType: 'down' as const },
  { id: 3, title: '总收入', count: 35000, description: '与上月持平', icon: 'i-lucide-banknote', iconClass: 'bg-secondary/10', iconColor: 'text-secondary', trend: '0.0%', trendType: 'neutral' as const },
  { id: 4, title: '客户评价', count: 4800, description: '较上月增长', icon: 'i-lucide-message-circle', iconClass: 'bg-error/10', iconColor: 'text-error', trend: '+2.4%', trendType: 'up' as const },
]

const progressCards = [
  { id: 1, title: '完成进度', percentage: 75, uiColor: 'success', icon: 'i-lucide-arrow-up-circle', iconClass: 'bg-success/10', iconColor: 'text-success' },
  { id: 2, title: '项目进度', percentage: 65, uiColor: 'primary', icon: 'i-lucide-twitch', iconClass: 'bg-primary/10', iconColor: 'text-primary' },
  { id: 3, title: '学习进度', percentage: 45, uiColor: 'error', icon: 'i-lucide-gamepad-2', iconClass: 'bg-error/10', iconColor: 'text-error' },
  { id: 4, title: '任务进度', percentage: 90, uiColor: 'secondary', icon: 'i-lucide-flag', iconClass: 'bg-secondary/10', iconColor: 'text-secondary' },
]

const todoItems = [
  { id: 1, title: '新加坡之行', badge: '进行中', badgeColor: 'primary', time: '5 分钟', icon: 'i-lucide-camera', iconClass: 'bg-primary/10', iconColor: 'text-primary' },
  { id: 2, title: '归档数据', badge: '进行中', badgeColor: 'secondary', time: '10 分钟', icon: 'i-lucide-bar-chart-3', iconClass: 'bg-secondary/10', iconColor: 'text-secondary' },
  { id: 3, title: '客户会议', badge: '待处理', badgeColor: 'warning', time: '15 分钟', icon: 'i-lucide-user', iconClass: 'bg-warning/10', iconColor: 'text-warning' },
  { id: 4, title: '筛选任务团队', badge: '进行中', badgeColor: 'error', time: '20 分钟', icon: 'i-lucide-user-round', iconClass: 'bg-error/10', iconColor: 'text-error' },
  { id: 5, title: '发送信封给小王', badge: '已完成', badgeColor: 'success', time: '20 分钟', icon: 'i-lucide-mail', iconClass: 'bg-success/10', iconColor: 'text-success' },
]

const activityItems = todoItems.slice(0, 4)

const txnItems = [
  { id: 1, title: '收到 John Doe 支付的 ¥385.90', time: '上午 09:30', icon: 'i-lucide-arrow-down-left', iconClass: 'bg-success/10', iconColor: 'text-success' },
  { id: 2, title: '新销售记录 ML-3467', time: '上午 10:00', icon: 'i-lucide-shopping-cart', iconClass: 'bg-primary/10', iconColor: 'text-primary' },
  { id: 3, title: '向 Michael 支付了 ¥64.95', time: '上午 12:00', icon: 'i-lucide-arrow-up-right', iconClass: 'bg-warning/10', iconColor: 'text-warning' },
  { id: 4, title: '紧急订单取消提醒 OR-9876', time: '下午 15:45', icon: 'i-lucide-alert-triangle', iconClass: 'bg-error/10', iconColor: 'text-error' },
]

const timelineData = [
  { id: 1, time: '上午 09:30', color: '#49BEFF', content: '收到 John Doe 支付的 ¥385.90', code: '' },
  { id: 2, time: '上午 10:00', color: '#369EFF', content: '新销售记录', code: 'ML-3467' },
  { id: 3, time: '上午 12:00', color: '#67E8CF', content: '向 Michael 支付了 ¥64.95', code: '' },
  { id: 4, time: '下午 14:30', color: '#FFC107', content: '系统维护通知', code: 'MT-2023' },
  { id: 5, time: '下午 15:45', color: '#FF6969', content: '紧急订单取消提醒', code: 'OR-9876' },
  { id: 6, time: '下午 17:00', color: '#67E8CF', content: '完成每日销售报表', code: '' },
]

const imageCards = [
  { id: 1, imageUrl: '/images/cover/img1.svg', title: 'AI 技术在医疗领域的创新应用与发展前景', category: '社交', readTime: '2分钟', views: 9125, comments: 3, date: '12月19日 周一' },
  { id: 2, imageUrl: '/images/cover/img2.svg', title: '大数据分析助力企业决策的实践案例', category: '技术', readTime: '3分钟', views: 7234, comments: 5, date: '12月20日 周二' },
  { id: 3, imageUrl: '/images/cover/img3.svg', title: '区块链技术在供应链管理中的应用', category: '科技', readTime: '4分钟', views: 5678, comments: 8, date: '12月21日 周三' },
  { id: 4, imageUrl: '/images/cover/img4.svg', title: '云计算技术发展趋势与未来展望', category: '云技术', readTime: '5分钟', views: 4321, comments: 6, date: '12月22日 周四' },
]
</script>
