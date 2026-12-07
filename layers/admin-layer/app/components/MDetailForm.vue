<script setup lang="ts">
import type { Component } from 'vue'
import type * as z from 'zod'
import UIcon from '@nuxt/ui/components/Icon.vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { createVNode, computed, reactive } from 'vue'
import { splitByCase, upperFirst } from 'scule'

export type MDetailFieldRenderFunction = (row: Record<string, unknown>, field: MDetailField) => unknown

export interface MDetailField {
  label?: string
  name: string
  span?: 1 | 2 | 3
  group?: string
  children?: MDetailField[]
  description?: string
  render?: MDetailFieldRenderFunction
  component?: Component
  props?: Record<string, unknown>
  [key: string]: unknown
}

export interface MDetailGroup {
  name: string
  title?: string
  icon?: string
  collapsible?: boolean
  defaultOpen?: boolean
}

export interface MDetailFormProps {
  row: Record<string, unknown>
  schema?: z.ZodType<Record<string, unknown>>
  fields?: MDetailField[]
  groups?: MDetailGroup[]
  columns?: 2 | 3
  loading?: boolean
  readonly?: boolean
  emptyText?: string
}

defineOptions({ name: 'MDetailForm' })

const props = withDefaults(defineProps<MDetailFormProps>(), {
  columns: 3,
  loading: false,
  readonly: true,
  emptyText: '暂无数据',
})

const emit = defineEmits<{
  fieldClick: [payload: { field: MDetailField; value: unknown; row: Record<string, unknown> }]
  action: [payload: { type: 'reload' | 'edit'; row: Record<string, unknown> }]
}>()

const collapsed = reactive<Record<string, boolean>>({})

const schemaShape = computed(() => {
  const schema = props.schema
  if (schema && 'shape' in schema) {
    const shape = (schema as unknown as { shape: Record<string, unknown> }).shape
    return shape ?? {}
  }
  return {}
})

function describeValue(schemaType: unknown) {
  if (typeof schemaType !== 'object' || schemaType === null)
    return { title: undefined, optional: true }

  const type = schemaType as {
    meta?: () => Record<string, unknown> | undefined
    isOptional?: () => boolean
  }
  const meta = typeof type.meta === 'function' ? type.meta() ?? {} : {}
  return {
    title: typeof meta.title === 'string' ? meta.title : undefined,
    optional: typeof type.isOptional === 'function' ? type.isOptional() : true,
  }
}

function labelFor(name: string, schemaType: unknown) {
  const meta = describeValue(schemaType)
  return meta.title ?? upperFirst(splitByCase(name).join(' ').toLowerCase())
}

const derivedFields = computed<MDetailField[]>(() => Object.entries(schemaShape.value).map(([name, schemaType]) => ({
  name,
  ...describeValue(schemaType),
  label: labelFor(name, schemaType),
})))

function normalizeFields(fields: MDetailField[], group?: string): MDetailField[] {
  return fields.map((field) => {
    const normalizedGroup = field.group ?? group
    return {
      ...field,
      label: field.label ?? labelFor(field.name, schemaShape.value[field.name]),
      group: normalizedGroup,
      children: field.children ? normalizeFields(field.children, undefined) : undefined,
    }
  })
}

const normalizedFields = computed(() => normalizeFields(props.fields ?? derivedFields.value))

const visibleGroups = computed(() => {
  const namedGroups = props.groups?.length
    ? props.groups
    : [...new Set(normalizedFields.value.map(field => field.group).filter((group): group is string => Boolean(group)))]
      .map(groupName => ({ name: groupName, title: groupName }))

  return namedGroups.map((group) => {
    const matchedFields = normalizedFields.value.filter(field => field.group === group.name)
    const childFields = normalizedFields.value.filter(field => !field.group && field.children?.some(child => child.group === group.name))
    return { ...group, fields: [...matchedFields, ...childFields] }
  }).filter(group => group.fields.length > 0)
})

const rootFields = computed(() => normalizedFields.value.filter((field) => {
  if (field.group)
    return false
  return !visibleGroups.value.some(group => group.fields.some(item => item.name === field.name))
}))

function fieldHasChildren(field: MDetailField) {
  return Boolean(field.children?.length)
}

const gridClass = computed(() => props.columns === 2
  ? 'grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2'
  : 'grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3')

const spanClass = computed(() => ({
  1: 'lg:col-span-1',
  2: 'sm:col-span-2 lg:col-span-2',
  3: 'sm:col-span-2 lg:col-span-3',
}))

function getPathValue(source: unknown, path: string): unknown {
  const segments = path.split(/[.[\]]+/).filter(Boolean)
  let value = source

  for (const segment of segments) {
    if (!isRecord(value) && !Array.isArray(value))
      return undefined
    value = (value as Record<string, unknown>)[segment]
    if (value === undefined || value === null)
      return undefined
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function formatPrimitive(value: unknown) {
  if (typeof value === 'boolean')
    return value ? '是' : '否'
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint')
    return String(value)
  return ''
}

function formatValue(value: unknown) {
  if (value === undefined || value === null || value === '')
    return '-'

  if (Array.isArray(value))
    return value.length === 0 ? '-' : value.map(item => isRecord(item) ? formatObject(item) : formatPrimitive(item) || '-').join('、')

  if (isRecord(value))
    return formatObject(value)

  return formatPrimitive(value) || '-'
}

function formatObject(value: Record<string, unknown>) {
  const entries = Object.entries(value).filter(([, item]) => item !== undefined && item !== null && item !== '')
  if (!entries.length)
    return '-'
  return entries.map(([key, item]) => `${key}: ${formatValue(item)}`).join('；')
}

function displayValue(row: Record<string, unknown>, field: MDetailField) {
  if (field.render) {
    const rendered = field.render(row, field)
    return typeof rendered === 'string' || typeof rendered === 'number' || typeof rendered === 'bigint' || rendered === null || rendered === undefined
      ? formatValue(rendered)
      : createVNode('span', {}, [rendered])
  }
  return formatValue(getPathValue(row, field.name))
}

function toggleGroup(group: MDetailGroup & { fields: MDetailField[] }) {
  if (group.collapsible === false)
    return
  collapsed[group.name] = collapsed[group.name] ?? group.defaultOpen === false ? !collapsed[group.name] : false
}

function isOpen(group: MDetailGroup) {
  if (group.collapsible === false)
    return true
  return collapsed[group.name] ?? group.defaultOpen !== false
}

function onFieldClick(field: MDetailField, value: unknown) {
  if (props.readonly)
    return
  emit('fieldClick', { field, value, row: props.row })
}

function onAction(type: 'reload' | 'edit') {
  emit('action', { type, row: props.row })
}

defineExpose({
  formatValue,
  getPathValue,
  fields: normalizedFields,
  groups: visibleGroups,
})
</script>

<template>
  <div
    class="relative rounded-lg border border-muted bg-default"
    :class="loading ? 'pointer-events-none opacity-60' : ''"
  >
    <div v-if="loading" class="absolute inset-0 z-10 flex items-center justify-center bg-default/70">
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div v-if="!readonly" class="flex justify-end gap-2 border-b border-muted p-3">
      <slot name="actions" :row="row" :reload="() => onAction('reload')" :edit="() => onAction('edit')">
        <slot name="action-reload" :row="row">
          <UButton color="neutral" variant="ghost" icon="i-lucide-refresh-cw" @click="onAction('reload')" />
        </slot>
        <slot name="action-edit" :row="row">
          <UButton color="neutral" variant="ghost" icon="i-lucide-pencil" @click="onAction('edit')" />
        </slot>
      </slot>
    </div>

    <div v-if="!rootFields.length && !visibleGroups.length" class="p-8 text-center text-sm text-muted">
      <slot name="empty">
        {{ emptyText }}
      </slot>
    </div>

    <div v-else class="space-y-6 p-5">
      <template v-for="field in rootFields" :key="field.name">
        <div v-if="fieldHasChildren(field)" class="mb-4">
          <div class="mb-2 text-xs font-medium text-muted">{{ field.label }}</div>
          <div :class="gridClass">
            <template v-for="childField in field.children" :key="childField.name">
              <slot :name="childField.name" :field="childField" :value="getPathValue(row, `${field.name}.${childField.name}`)" :row="row">
                <component
                  :is="childField.component"
                  v-if="childField.component"
                  :value="getPathValue(row, `${field.name}.${childField.name}`)"
                  :field="childField"
                  :row="row"
                  v-bind="childField.props"
                />
                <div
                  v-else
                  :class="childField.span ? spanClass[childField.span] : ''"
                >
                  <slot :name="`${childField.name}-content`" :field="childField" :value="getPathValue(row, `${field.name}.${childField.name}`)" :row="row">
                    <div class="flex items-baseline justify-between gap-2">
                      <div class="text-xs text-muted">{{ childField.label }}</div>
                      <div v-if="childField.description" class="text-xs text-muted">{{ childField.description }}</div>
                    </div>
                    <div class="mt-1 break-words text-sm text-highlighted">
                      {{ displayValue(row, childField) }}
                    </div>
                  </slot>
                </div>
              </slot>
            </template>
          </div>
        </div>

        <div v-else :class="gridClass">
          <div
            v-if="!field.component"
            :class="field.span ? spanClass[field.span] : ''"
          >
            <slot :name="field.name" :field="field" :value="getPathValue(row, field.name)" :row="row">
              <div class="flex items-baseline justify-between gap-2">
                <div class="text-xs text-muted">{{ field.label }}</div>
                <div v-if="field.description" class="text-xs text-muted">{{ field.description }}</div>
              </div>
              <div class="mt-1 break-words text-sm text-highlighted">
                <slot :name="`${field.name}-content`" :field="field" :value="getPathValue(row, field.name)" :row="row">
                  {{ displayValue(row, field) }}
                </slot>
              </div>
            </slot>
          </div>

          <slot v-else :name="field.name" :field="field" :value="getPathValue(row, field.name)" :row="row">
            <component
              :is="field.component"
              :value="getPathValue(row, field.name)"
              :field="field"
              :row="row"
              v-bind="field.props"
              @click="onFieldClick(field, getPathValue(row, field.name))"
            />
          </slot>
        </div>
      </template>

      <section
        v-for="group in visibleGroups"
        :key="group.name"
        class="overflow-hidden rounded-lg border border-muted"
      >
        <button
          type="button"
          class="flex w-full items-center justify-between gap-3 bg-elevated px-4 py-3 text-left"
          @click="toggleGroup(group)"
        >
          <span class="inline-flex items-center gap-2 text-sm font-medium text-highlighted">
            <UIcon v-if="group.icon" :name="group.icon" class="size-4" />
            {{ group.title ?? group.name }}
          </span>
          <UIcon
            v-if="group.collapsible !== false"
            :name="isOpen(group) ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            class="size-4 text-muted"
          />
        </button>

        <div v-if="isOpen(group)" class="p-4">
          <template v-for="parentField in group.fields.filter(field => !field.group && field.children?.some(child => child.group === group.name))" :key="parentField.name">
            <div class="mb-2 text-xs font-medium text-muted">{{ parentField.label }}</div>
            <div :class="gridClass">
              <template v-for="childField in parentField.children" :key="childField.name">
                <slot :name="childField.name" :field="childField" :value="getPathValue(row, `${parentField.name}.${childField.name}`)" :row="row">
                  <component
                    :is="childField.component"
                    v-if="childField.component"
                    :value="getPathValue(row, `${parentField.name}.${childField.name}`)"
                    :field="childField"
                    :row="row"
                    v-bind="childField.props"
                  />
                  <div v-else :class="childField.span ? spanClass[childField.span] : ''">
                    <div class="text-xs text-muted">{{ childField.label }}</div>
                    <div class="mt-1 break-words text-sm text-highlighted">
                      <slot :name="`${childField.name}-content`" :field="childField" :value="getPathValue(row, `${parentField.name}.${childField.name}`)" :row="row">
                        {{ displayValue(row, childField) }}
                      </slot>
                    </div>
                  </div>
                </slot>
              </template>
            </div>
          </template>

          <div :class="gridClass">
            <template v-for="field in group.fields.filter(field => field.group === group.name)" :key="field.name">
              <div
                v-if="!field.component"
                :class="field.span ? spanClass[field.span] : ''"
              >
                <slot :name="field.name" :field="field" :value="getPathValue(row, field.name)" :row="row">
                  <div class="text-xs text-muted">{{ field.label }}</div>
                  <div class="mt-1 break-words text-sm text-highlighted">
                    <slot :name="`${field.name}-content`" :field="field" :value="getPathValue(row, field.name)" :row="row">
                      {{ displayValue(row, field) }}
                    </slot>
                  </div>
                </slot>
              </div>

              <slot v-else :name="field.name" :field="field" :value="getPathValue(row, field.name)" :row="row">
                <component
                  :is="field.component"
                  :value="getPathValue(row, field.name)"
                  :field="field"
                  :row="row"
                  v-bind="field.props"
                  @click="onFieldClick(field, getPathValue(row, field.name))"
                />
              </slot>
            </template>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
