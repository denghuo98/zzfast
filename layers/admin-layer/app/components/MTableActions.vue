<!-- 表格行操作按钮组：前 N 个平铺，超出收进“更多”下拉；支持权限隐藏 -->
<template>
  <div class="flex items-center gap-0.5">
    <UButton
      v-for="(action, index) in visibleActions"
      :key="index"
      :icon="action.icon"
      :color="action.color || 'primary'"
      :variant="action.variant || 'link'"
      :size="action.size || 'sm'"
      :disabled="action.disabled"
      :aria-label="action.label"
      :title="action.label"
      @click="handleClick(action)"
    >
      {{ action.label }}
    </UButton>

    <UDropdownMenu v-if="moreActions.length" :items="dropdownItems" :content="{ align: 'end' }">
      <UButton
        icon="i-lucide-more-horizontal"
        color="neutral"
        variant="ghost"
        size="sm"
        square
        aria-label="更多操作"
        title="更多操作"
      />
    </UDropdownMenu>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MTableActions' })

export interface MTableAction {
  /** 操作名称（同时用作 aria-label 与 title） */
  label: string
  /** 图标名称（@nuxt/icon 格式） */
  icon?: string
  /** UButton 颜色 */
  color?: string
  /** UButton 变体，默认 link */
  variant?: string
  /** UButton 尺寸，默认 sm */
  size?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 权限码；配置后仅当用户具备该权限时显示 */
  permission?: string
  /** 点击回调 */
  onClick?: (action: MTableAction) => void
}

interface Props {
  /** 操作列表 */
  actions?: MTableAction[]
  /** 平铺展示的操作数量，超出收进“更多”下拉，默认 3 */
  visibleCount?: number
}

const props = withDefaults(defineProps<Props>(), {
  actions: () => [],
  visibleCount: 3,
})

const emit = defineEmits<{
  action: [action: MTableAction]
}>()

const { hasPermission } = usePermission()

// 过滤掉无权限的操作：未配置 permission 的操作始终展示
const grantedActions = computed(() => {
  return props.actions.filter(action => !action.permission || hasPermission(action.permission))
})

const visibleActions = computed(() => grantedActions.value.slice(0, props.visibleCount))
const moreActions = computed(() => grantedActions.value.slice(props.visibleCount))

const dropdownItems = computed(() =>
  moreActions.value.map(action => ({
    label: action.label,
    icon: action.icon,
    disabled: action.disabled,
    onSelect: () => handleClick(action),
  })),
)

function handleClick(action: MTableAction) {
  if (action.disabled) return
  emit('action', action)
  action.onClick?.(action)
}
</script>
