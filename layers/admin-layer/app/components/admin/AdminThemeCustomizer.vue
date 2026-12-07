<template>
  <UPopover :content="{ align: 'end', side: 'bottom', sideOffset: 8 }">
    <UButton
      color="neutral"
      variant="ghost"
      size="sm"
      class="text-muted"
      icon="i-lucide-palette"
      aria-label="主题设置"
      square
    />

    <template #content>
      <div class="w-72 p-4">
        <p class="mb-3 text-sm font-medium">主题色</p>
        <div class="grid grid-cols-6 gap-2">
          <button
            v-for="color in themeStore.primaryColors"
            :key="color"
            type="button"
            class="flex size-8 items-center justify-center rounded-full border-2 transition-colors"
            :class="[
              themeStore.primaryClassColors[color],
              themeStore.primary === color ? 'border-primary' : 'border-transparent hover:border-default',
            ]"
            :aria-label="`切换主题色为 ${color}`"
            :title="color"
            @click="themeStore.setPrimary(color)"
          >
            <UIcon
              v-if="themeStore.primary === color"
              name="i-lucide-check"
              class="size-4 text-white"
            />
          </button>
        </div>

        <p class="mb-2 mt-5 text-sm font-medium">圆角大小</p>
        <div class="flex gap-2">
          <UButton
            v-for="option in themeStore.radiusOptions"
            :key="option.value"
            size="xs"
            class="flex-1 justify-center"
            :color="themeStore.radius === option.value ? 'primary' : 'neutral'"
            :variant="themeStore.radius === option.value ? 'solid' : 'soft'"
            @click="themeStore.setRadius(option.value)"
          >
            {{ option.label }}
          </UButton>
        </div>

        <p class="mb-2 mt-5 text-sm font-medium">灰色基调</p>
        <div class="flex gap-2">
          <UButton
            v-for="option in themeStore.grayOptions"
            :key="option.value"
            size="xs"
            class="flex-1 justify-center"
            :color="themeStore.gray === option.value ? 'primary' : 'neutral'"
            :variant="themeStore.gray === option.value ? 'solid' : 'soft'"
            @click="themeStore.setGray(option.value)"
          >
            {{ option.label }}
          </UButton>
        </div>

        <div class="mt-5 flex items-center justify-between gap-3 border-t border-default pt-4">
          <span class="text-sm font-medium">暗色模式</span>
          <AdminColorToggle />
        </div>

        <UButton
          class="mt-5 w-full justify-center"
          color="neutral"
          variant="soft"
          size="sm"
          label="恢复默认"
          @click="themeStore.resetTheme()"
        />
      </div>
    </template>
  </UPopover>
</template>

<script setup lang="ts">
import { useAdminThemeStore } from '../../stores/useAdminTheme'

const themeStore = useAdminThemeStore()
</script>
