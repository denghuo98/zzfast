<template>
  <UPopover v-model:open="panelOpen">
    <UButton
      :color="color"
      :size="size"
      :disabled="disabled"
      icon="i-lucide-columns-3"
      variant="soft"
    >
      <slot name="trigger" :fields="fields" :open="() => open()">
        {{ buttonText }}
      </slot>
    </UButton>

    <template #content>
      <div class="w-80">
        <slot name="header" :fields="fields" :reset="reset" :close="close">
          <div class="flex items-center justify-between border-b border-muted px-3 py-2">
            <span class="text-sm font-medium">字段配置</span>
            <UButton
              color="neutral"
              icon="i-lucide-rotate-ccw"
              size="xs"
              variant="ghost"
              @click="reset()"
            />
          </div>
        </slot>

        <div class="flex items-center justify-between px-3 py-2">
          <UButton
            color="neutral"
            size="xs"
            variant="ghost"
            :disabled="!selectableFields.length"
            @click="toggleAll(true)"
          >
            全选
          </UButton>
          <UButton
            color="neutral"
            size="xs"
            variant="ghost"
            :disabled="!selectableFields.length"
            @click="toggleAll(false)"
          >
            清空
          </UButton>
        </div>

        <ClientOnly>
          <VueDraggable
            v-model="fields"
            class="max-h-72 space-y-1 overflow-y-auto px-2"
            handle=".field-drag-handle"
          >
            <div
              v-for="field in fields"
              :key="field.value"
              class="rounded-md bg-elevated/50"
            >
              <div class="flex items-center gap-1 px-2 py-1.5">
                <UCheckbox
                  v-model="field.checked"
                  :disabled="field.locked"
                  :label="field.label"
                  class="min-w-0 flex-1"
                />

                <slot name="field" :field="field">
                  <UButton
                    color="neutral"
                    :disabled="field.locked || Boolean(field.fixed)"
                    icon="i-lucide-panel-left"
                    size="xs"
                    variant="ghost"
                    :aria-label="field.fixed === 'left' ? '取消左侧吸附' : '左侧吸附'"
                    @click="toggleFixed(field, 'left')"
                  />
                  <UButton
                    color="neutral"
                    :disabled="field.locked || Boolean(field.fixed)"
                    icon="i-lucide-panel-right"
                    size="xs"
                    variant="ghost"
                    :aria-label="field.fixed === 'right' ? '取消右侧吸附' : '右侧吸附'"
                    @click="toggleFixed(field, 'right')"
                  />
                  <UButton
                    color="neutral"
                    icon="i-lucide-lock"
                    size="xs"
                    :variant="field.locked ? 'solid' : 'ghost'"
                    :aria-label="field.locked ? '取消锁定' : '锁定'"
                    @click="toggleLocked(field)"
                  />
                  <UButton
                    class="field-drag-handle"
                    color="neutral"
                    :disabled="field.locked"
                    icon="i-lucide-grip-vertical"
                    size="xs"
                    variant="ghost"
                    aria-label="拖拽排序"
                  />
                </slot>
              </div>

              <div
                v-if="field.children?.length"
                class="ml-5 border-l border-muted pl-2 pb-1"
              >
                <div
                  v-for="child in field.children"
                  :key="child.value"
                  class="flex items-center gap-1 px-2 py-1"
                >
                  <UCheckbox
                    v-model="child.checked"
                    :disabled="child.locked"
                    :label="child.label"
                    class="min-w-0 flex-1"
                  />
                  <UButton
                    color="neutral"
                    :disabled="child.locked || Boolean(child.fixed)"
                    icon="i-lucide-panel-left"
                    size="xs"
                    variant="ghost"
                    :aria-label="child.fixed === 'left' ? '取消左侧吸附' : '左侧吸附'"
                    @click="toggleFixed(child, 'left')"
                  />
                  <UButton
                    color="neutral"
                    :disabled="child.locked || Boolean(child.fixed)"
                    icon="i-lucide-panel-right"
                    size="xs"
                    variant="ghost"
                    :aria-label="child.fixed === 'right' ? '取消右侧吸附' : '右侧吸附'"
                    @click="toggleFixed(child, 'right')"
                  />
                </div>
              </div>
            </div>
          </VueDraggable>
          <template #fallback>
            <div class="h-40" />
          </template>
        </ClientOnly>

        <slot name="footer" :fields="fields" :confirm="confirm" :cancel="cancel">
          <div class="flex justify-end gap-2 border-t border-muted px-3 py-2">
            <UButton color="neutral" size="sm" variant="outline" @click="cancel()">
              取消
            </UButton>
            <UButton size="sm" @click="confirm()">
              确认
            </UButton>
          </div>
        </slot>
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'

export type FieldConfigFixed = 'left' | 'right' | false

export interface MFieldConfigField {
  label: string
  value: string
  checked?: boolean
  visible?: boolean
  fixed?: FieldConfigFixed
  locked?: boolean
  children?: MFieldConfigField[]
  group?: string
}

interface Props {
  fieldOptions: MFieldConfigField[]
  fixedLimit?: { left?: number; right?: number }
  storageKey?: string
  buttonText?: string
  color?: 'primary' | 'neutral' | 'success' | 'error' | 'warning' | 'info'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  fieldOptions: () => [],
  fixedLimit: () => ({}),
  storageKey: '',
  buttonText: '字段配置',
  color: 'neutral',
  size: 'sm',
  disabled: false,
})

const emit = defineEmits<{
  confirm: [value: MFieldConfigField[]]
  cancel: []
  change: [value: MFieldConfigField[]]
}>()

const fields = defineModel<MFieldConfigField[]>('fields', { default: () => [] })
const panelOpen = ref(false)

const cloneFields = (source: MFieldConfigField[]): MFieldConfigField[] => source.map(field => ({
  ...field,
  fixed: field.fixed ?? false,
  checked: field.checked ?? field.visible ?? false,
  children: field.children?.map(child => ({
    ...child,
    fixed: child.fixed ?? false,
    checked: child.checked ?? child.visible ?? false,
  })),
}))

const storedFields = computed(() => fields.value.map(({ label, value, checked, visible, fixed, locked, children, group }) => ({
  label,
  value,
  checked,
  visible,
  fixed,
  locked,
  children: children?.map(({ label: childLabel, value: childValue, checked: childChecked, fixed: childFixed, locked: childLocked }) => ({
    label: childLabel,
    value: childValue,
    checked: childChecked,
    visible: childVisible,
    fixed: childFixed,
    locked: childLocked,
  })),
  group,
})))

const selectableFields = computed(() => fields.value.filter(field => !field.locked))
const checkedCount = computed(() => [
  ...fields.value,
  ...fields.value.flatMap(field => field.children ?? []),
].filter(field => field.checked).length)

watch(fields, (value) => {
  emit('change', value)
  persist(value)
}, { deep: true })

watch(() => props.fieldOptions, (value) => {
  if (!fields.value.length)
    fields.value = cloneFields(value)
}, { immediate: true, deep: true })

function persist(value: MFieldConfigField[]) {
  if (!props.storageKey)
    return
  try {
    localStorage.setItem(props.storageKey, JSON.stringify(value))
  }
  catch {}
}

function restore() {
  if (!props.storageKey)
    return false
  try {
    const raw = localStorage.getItem(props.storageKey)
    if (!raw)
      return false
    const parsed = JSON.parse(raw) as MFieldConfigField[]
    if (!Array.isArray(parsed))
      return false
    fields.value = normalize(parsed)
    return true
  }
  catch {
    return false
  }
}

function normalize(source: MFieldConfigField[]): MFieldConfigField[] {
  const valid = new Set(props.fieldOptions.map(field => field.value))
  const ordered = source.filter(field => valid.has(field.value)).map((field) => {
    const option = props.fieldOptions.find(item => item.value === field.value)
    const optionChildren = option?.children ?? []
    const childValues = new Set(optionChildren.map(child => child.value))
    return {
      ...field,
      fixed: field.locked ? field.fixed : field.fixed ?? false,
      checked: field.locked ? true : field.checked,
      children: field.children?.filter(child => childValues.has(child.value)).map(child => ({
        ...child,
        fixed: child.locked ? child.fixed : child.fixed ?? false,
        checked: child.locked ? true : child.checked,
      })),
    }
  })
  const missing = props.fieldOptions.filter(field => !ordered.some(item => item.value === field.value))
  return [...ordered, ...cloneFields(missing)]
}

function leftCount() {
  return [...fields.value, ...fields.value.flatMap(field => field.children ?? [])]
    .filter(field => field.fixed === 'left').length
}

function rightCount() {
  return [...fields.value, ...fields.value.flatMap(field => field.children ?? [])]
    .filter(field => field.fixed === 'right').length
}

function toggleFixed(field: MFieldConfigField, position: Exclude<FieldConfigFixed, false>) {
  if (field.locked)
    return
  if (field.fixed === position) {
    field.fixed = false
    return
  }
  const count = position === 'left' ? leftCount() : rightCount()
  const limit = position === 'left' ? props.fixedLimit.left : props.fixedLimit.right
  if (limit !== undefined && count >= limit)
    return
  field.fixed = position
}

function toggleLocked(field: MFieldConfigField) {
  field.locked = !field.locked
  if (field.locked)
    field.checked = true
  field.fixed = field.locked ? field.fixed : false
  field.children?.forEach((child) => {
    child.locked = field.locked
    child.checked = field.locked ? true : child.checked
    if (!field.locked)
      child.fixed = false
  })
}

function toggleAll(checked: boolean) {
  fields.value.forEach((field) => {
    if (!field.locked)
      field.checked = checked
    field.children?.forEach((child) => {
      if (!child.locked)
        child.checked = checked
    })
  })
}

function confirm() {
  if (!checkedCount.value)
    return
  persist(fields.value)
  emit('confirm', fields.value)
  panelOpen.value = false
}

function cancel() {
  panelOpen.value = false
  emit('cancel')
}

function open() {
  panelOpen.value = true
}

function close() {
  panelOpen.value = false
}

function reset() {
  if (props.storageKey)
    localStorage.removeItem(props.storageKey)
  fields.value = cloneFields(props.fieldOptions)
  emit('change', fields.value)
}

defineExpose({
  open,
  close,
  reset,
  getFields: () => fields.value,
  setFields: (value: MFieldConfigField[]) => {
    fields.value = normalize(value)
    persist(fields.value)
  },
})

if (!restore())
  fields.value = cloneFields(props.fieldOptions)
</script>
