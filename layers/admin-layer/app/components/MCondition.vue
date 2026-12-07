<template>
  <div class="rounded-md bg-default p-4 ring ring-default">
    <ConditionNode
      :group="model"
      :depth="1"
      :field-options="fieldOptions"
      :relational-operator-options="operatorOptions"
      :max-depth="maxDepth"
      :readonly="readonly"
      :rules-only="rulesOnly"
      :unique-field="uniqueField"
      :add-btn-text="addBtnText"
      :group-btn-text="groupBtnText"
      @update:group="setRootGroup"
    >
      <template #field-value="slotData">
        <slot name="field-value" v-bind="slotData" />
      </template>
      <template #field-operator="slotData">
        <slot name="field-operator" v-bind="slotData" />
      </template>
      <template #group-action="slotData">
        <slot name="group-action" v-bind="slotData" />
      </template>
    </ConditionNode>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h } from 'vue'
import { UButton, USelect } from '#components'

defineOptions({ name: 'MCondition' })

export type ConditionLogicalOperator = 'and' | 'or'

export interface ConditionOption {
  label: string
  value: string | number
}

export interface ConditionFieldOption extends ConditionOption {
  type?: 'input' | 'number' | 'select' | 'date' | 'textarea' | 'custom'
  options?: ConditionOption[]
}

export interface ConditionRelationalOperatorOption extends ConditionOption {
  fieldTypes?: ConditionFieldOption['type'][]
}

export interface IConditionRule {
  id: string
  fieldName: string
  fieldCnName?: string
  relationalOperator: string | number
  fieldValue: unknown
}

export interface IConditionGroup {
  id: string
  logicalOperator: ConditionLogicalOperator
  children: Array<IConditionRule | IConditionGroup>
}

type ConditionNode = IConditionRule | IConditionGroup

interface Props {
  modelValue?: IConditionGroup
  fieldOptions?: ConditionFieldOption[]
  relationalOperatorOptions?: ConditionRelationalOperatorOption[]
  maxDepth?: number
  readonly?: boolean
  rulesOnly?: boolean
  showClearButton?: boolean
  addBtnText?: string
  groupBtnText?: string
  uniqueField?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: () => ({ id: 'condition-root', logicalOperator: 'and', children: [] }),
  fieldOptions: () => [],
  relationalOperatorOptions: () => [],
  maxDepth: 3,
  readonly: false,
  rulesOnly: false,
  showClearButton: true,
  addBtnText: '条件',
  groupBtnText: '条件组',
  uniqueField: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: IConditionGroup]
  change: [value: IConditionGroup]
  clear: []
}>()

const model = defineModel<IConditionGroup>('modelValue', { default: () => ({ id: 'condition-root', logicalOperator: 'and', children: [] }) })

const defaultOperators = [
  { label: '等于', value: 'eq' },
  { label: '不等于', value: 'ne' },
  { label: '包含', value: 'contains' },
  { label: '大于', value: 'gt' },
  { label: '小于', value: 'lt' },
  { label: '为空', value: 'empty' },
  { label: '不为空', value: 'notEmpty' },
]

const operatorOptions = computed(() => props.relationalOperatorOptions.length
  ? props.relationalOperatorOptions
  : defaultOperators)

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function createRule(): IConditionRule {
  return { id: createId('rule'), fieldName: '', relationalOperator: operatorOptions.value[0]?.value ?? 'eq', fieldValue: undefined }
}

function cloneNode(node: ConditionNode): ConditionNode {
  if ('children' in node)
    return { ...node, children: node.children.map(cloneNode) }
  return { ...node }
}

function publish(group: IConditionGroup) {
  model.value = group
  emit('update:modelValue', group)
  emit('change', group)
}

function setRootGroup(group: IConditionGroup) {
  publish(group)
}

function isGroup(node: ConditionNode): node is IConditionGroup {
  return 'children' in node
}

function mapChildren(group: IConditionGroup, mapper: (children: ConditionNode[]) => ConditionNode[]): IConditionGroup {
  return {
    ...group,
    children: mapper(group.children.map((node) => {
      if (isGroup(node))
        return mapChildren(node, mapper)
      return cloneNode(node)
    })),
  }
}

function replaceNode(group: IConditionGroup, nodeId: string, updater: (node: ConditionNode) => ConditionNode | null): IConditionGroup {
  const nextChildren: ConditionNode[] = []
  let replaced = false

  for (const node of group.children) {
    if (node.id === nodeId) {
      replaced = true
      const next = updater(node)
      if (next)
        nextChildren.push(next)
      continue
    }

    nextChildren.push(isGroup(node)
      ? replaceNode(node, nodeId, updater)
      : cloneNode(node))
  }

  return { ...group, children: replaced ? nextChildren : group.children.map((node) => {
    if (isGroup(node))
      return replaceNode(node, nodeId, updater)
    return cloneNode(node)
  }) }
}

function clear() {
  publish({ ...props.modelValue, id: createId('group'), logicalOperator: props.modelValue.logicalOperator, children: [] })
  emit('clear')
}

function getValue(): IConditionGroup {
  return model.value
}

function setValue(value: IConditionGroup) {
  publish(value)
}

defineExpose({ clear, getValue, setValue })

const ConditionNode = defineComponent({
  name: 'MConditionNode',
  props: {
    group: { type: Object as () => IConditionGroup, required: true },
    depth: { type: Number, required: true },
    fieldOptions: { type: Array as () => ConditionFieldOption[], required: true },
    relationalOperatorOptions: { type: Array as () => ConditionRelationalOperatorOption[], required: true },
    maxDepth: { type: Number, required: true },
    readonly: { type: Boolean, default: false },
    rulesOnly: { type: Boolean, default: false },
    uniqueField: { type: Boolean, default: false },
    addBtnText: { type: String, default: '条件' },
    groupBtnText: { type: String, default: '条件组' },
  },
  emits: {
    'update:group': (_value: IConditionGroup) => true,
  },
  setup(nodeProps, { slots, emit: nodeEmit }) {
    function usedFieldValues() {
      return new Set(nodeProps.group.children
        .filter((node): node is IConditionRule => !('children' in node))
        .filter(node => node.id !== undefined)
        .map(node => node.fieldName))
    }

    function availableFields(nodeId?: string) {
      const node = nodeId
        ? nodeProps.group.children.find(item => item.id === nodeId)
        : undefined
      const usedFieldNames = usedFieldValues()
      if (node && !('children' in node))
        usedFieldNames.delete(node.fieldName)
      return nodeProps.fieldOptions.filter(field => !props.uniqueField || !usedFieldNames.has(field.value))
    }

    function availableOperators(node: IConditionRule) {
      const fieldType = nodeProps.fieldOptions.find(field => field.value === node.fieldName)?.type
      return nodeProps.relationalOperatorOptions.filter((operator) => {
        if (!fieldType || !operator.fieldTypes?.length)
          return true
        return operator.fieldTypes.includes(fieldType)
      })
    }

    function update(updater: (group: IConditionGroup) => IConditionGroup) {
      nodeEmit('update:group', updater(nodeProps.group))
    }

    function addRule() {
      update(group => mapChildren(group, children => [...children, createRule()]))
    }

    function addGroup() {
      update(group => mapChildren(group, children => [
        ...children,
        { id: createId('group'), logicalOperator: 'and', children: [createRule()] },
      ]))
    }

    function toggleLogicalOperator() {
      update(group => ({ ...group, logicalOperator: group.logicalOperator === 'and' ? 'or' : 'and' }))
    }

    function setRule(nodeId: string, updates: Partial<IConditionRule>) {
      update(group => replaceNode(group, nodeId, node => !('children' in node) ? { ...node, ...updates } : node))
    }

    function removeNode(nodeId: string) {
      update(group => mapChildren(group, children => children.filter(node => node.id !== nodeId)))
    }

    function clearGroup() {
      update(group => ({ ...group, children: [] }))
    }

    return () => h('div', { class: 'rounded-md bg-elevated p-3 ring ring-muted' }, [
      h('div', { class: 'mb-3 flex flex-wrap items-center gap-2' }, [
        slots.groupAction
          ? slots.groupAction({ group: nodeProps.group, depth: nodeProps.depth, readonly: nodeProps.readonly })
          : h(UButton, {
              label: nodeProps.group.logicalOperator.toUpperCase(),
              size: 'xs',
              color: 'neutral',
              variant: 'soft',
              disabled: nodeProps.readonly,
              onClick: toggleLogicalOperator,
            }),
        h('div', { class: 'flex-1' }),
        h(UButton, {
          label: nodeProps.addBtnText,
          icon: 'i-lucide-plus',
          size: 'xs',
          color: 'neutral',
          variant: 'outline',
          disabled: nodeProps.readonly || !availableFields().length,
          onClick: addRule,
        }),
        !nodeProps.rulesOnly && nodeProps.depth < nodeProps.maxDepth
          ? h(UButton, {
              label: nodeProps.groupBtnText,
              icon: 'i-lucide-git-branch-plus',
              size: 'xs',
              color: 'neutral',
              variant: 'outline',
              disabled: nodeProps.readonly,
              onClick: addGroup,
            })
          : null,
      ]),
      nodeProps.group.children.length
        ? h('div', { class: 'space-y-2' }, nodeProps.group.children.map(node => h('div', { key: node.id, class: 'flex flex-wrap items-start gap-2' }, [
            'children' in node
              ? h(ConditionNode, {
                  group: node,
                  depth: nodeProps.depth + 1,
                  fieldOptions: nodeProps.fieldOptions,
                  relationalOperatorOptions: nodeProps.relationalOperatorOptions,
                  maxDepth: nodeProps.maxDepth,
                  readonly: nodeProps.readonly,
                  rulesOnly: nodeProps.rulesOnly,
                  uniqueField: nodeProps.uniqueField,
                  addBtnText: nodeProps.addBtnText,
                  groupBtnText: nodeProps.groupBtnText,
                  onUpdateGroup: (next: IConditionGroup) => update(group => replaceNode(group, node.id, () => next)),
                }, {
                  fieldValue: slots.fieldValue,
                  fieldOperator: slots.fieldOperator,
                  groupAction: slots.groupAction,
                })
              : h('div', { class: 'flex flex-wrap items-center gap-2' }, [
                  h(USelect, {
                    modelValue: node.fieldName,
                    items: availableFields(node.id),
                    placeholder: '选择字段',
                    size: 'sm',
                    disabled: nodeProps.readonly,
                    class: 'w-40 shrink-0',
                    onUpdateModelValue: (value: string) => setRule(node.id, { fieldName: value, fieldValue: undefined }),
                  }),
                  slots.fieldOperator
                    ? slots.fieldOperator({ rule: node, operators: availableOperators(node), readonly: nodeProps.readonly })
                    : h(USelect, {
                        modelValue: node.relationalOperator,
                        items: availableOperators(node),
                        size: 'sm',
                        disabled: nodeProps.readonly,
                        class: 'w-32 shrink-0',
                        onUpdateModelValue: (value: string | number) => setRule(node.id, { relationalOperator: value }),
                      }),
                  slots.fieldValue
                    ? slots.fieldValue({ rule: node, field: nodeProps.fieldOptions.find(item => item.value === node.fieldName), readonly: nodeProps.readonly })
                    : buildValueEditor(node),
                  !nodeProps.readonly
                    ? h(UButton, {
                        icon: 'i-lucide-x',
                        color: 'neutral',
                        variant: 'ghost',
                        size: 'xs',
                        ariaLabel: '删除条件',
                        onClick: () => removeNode(node.id),
                      })
                    : null,
                ]),
          ])))
        : h('div', { class: 'py-2 text-sm text-muted' }, '暂无条件'),
      nodeProps.depth === 1 && !nodeProps.readonly && nodeProps.group.children.length
        ? h('div', { class: 'mt-3 flex justify-end' }, [
            h(UButton, { label: '清空', color: 'error', variant: 'ghost', size: 'xs', onClick: clearGroup }),
          ])
        : null,
    ])

    function buildValueEditor(node: IConditionRule) {
      const field = nodeProps.fieldOptions.find(item => item.value === node.fieldName)
      if (!field)
        return h('span', { class: 'text-sm text-muted' }, '请先选择字段')

      if (field.type === 'select' || field.type === 'custom')
        return h(USelect, {
          modelValue: node.fieldValue as string | number | undefined,
          items: field.options ?? [],
          size: 'sm',
          disabled: nodeProps.readonly,
          class: 'w-48 shrink-0',
          onUpdateModelValue: (value: string | number) => setRule(node.id, { fieldValue: value }),
        })

      if (field.type === 'number')
        return h('input', {
          value: node.fieldValue as string | number | undefined,
          type: 'number',
          disabled: nodeProps.readonly,
          class: 'h-8 w-48 rounded-md bg-default px-2 text-sm ring ring-default',
          onInput: (event: Event) => setRule(node.id, { fieldValue: Number((event.target as HTMLInputElement).value) }),
        })

      if (field.type === 'textarea')
        return h('textarea', {
          value: String(node.fieldValue ?? ''),
          disabled: nodeProps.readonly,
          class: 'h-20 w-48 rounded-md bg-default px-2 py-1 text-sm ring ring-default',
          onInput: (event: Event) => setRule(node.id, { fieldValue: (event.target as HTMLTextAreaElement).value }),
        })

      return h('input', {
        value: String(node.fieldValue ?? ''),
        type: field.type === 'date' ? 'date' : 'text',
        disabled: nodeProps.readonly,
        class: 'h-8 w-48 rounded-md bg-default px-2 text-sm ring ring-default',
        onInput: (event: Event) => setRule(node.id, { fieldValue: (event.target as HTMLInputElement).value }),
      })
    }
  },
})
</script>
