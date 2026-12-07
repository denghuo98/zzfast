<template>
  <div class="relative flex flex-col rounded-lg bg-default ring ring-default">
    <div
      v-if="loading"
      class="absolute inset-0 z-10 flex items-center justify-center bg-default/70"
    >
      <UIcon name="i-lucide-loader-2" class="size-6 animate-spin text-primary" />
    </div>

    <div class="flex items-start gap-4 p-4">
      <slot name="right" />

      <button
        type="button"
        class="flex min-w-0 flex-1 items-start gap-3 rounded-md text-left transition-opacity hover:opacity-80"
        @click="emit('avatar-click')"
      >
        <UAvatar
          :src="avatar"
          :icon="icon"
          :alt="title"
          size="lg"
          class="shrink-0"
          @click="emit('avatar-click')"
        />

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="truncate text-base font-semibold text-highlighted">
              {{ title }}
            </p>
            <slot name="title-extra" />
          </div>

          <div class="mt-1 flex flex-wrap items-center gap-2">
            <slot name="subtitle-extra">
              <p v-if="subTitle" class="truncate text-sm text-muted">
                {{ subTitle }}
              </p>
            </slot>
            <UBadge
              v-if="status"
              :color="status.color"
              variant="subtle"
              size="xs"
              :icon="status.icon"
              :label="status.label"
            />
          </div>
        </div>
      </button>
    </div>

    <slot />

    <div
      v-if="actions.length"
      class="flex flex-wrap items-center gap-2 border-t border-muted px-4 py-3"
    >
      <slot name="actions" :actions="actions">
        <UButton
          v-for="action in actions"
          :key="action.key"
          :label="action.label"
          :icon="action.icon"
          :color="action.color ?? 'neutral'"
          :disabled="action.disabled"
          variant="outline"
          size="sm"
          @click="handleAction(action)"
        />
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">

defineOptions({ name: 'MUserCard' })

export interface MUserCardAction {
  label: string
  icon?: string
  key: string
  color?: string
  disabled?: boolean
  onClick?: () => void
}

export interface MUserCardStatus {
  label: string
  icon?: string
  color?: string
}

interface Props {
  title?: string
  subTitle?: string
  avatar?: string
  icon?: string
  status?: MUserCardStatus
  actions?: MUserCardAction[]
  loading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  title: '',
  subTitle: '',
  avatar: undefined,
  icon: undefined,
  status: undefined,
  actions: () => [],
  loading: false,
})

const emit = defineEmits<{
  action: [action: MUserCardAction]
  'avatar-click': []
}>()

const normalizedActions = computed(() => props.actions)

function handleAction(action: MUserCardAction) {
  emit('action', action)
  if (action.disabled || action.onClick)
    return
}

defineExpose({ actions: normalizedActions })
</script>
