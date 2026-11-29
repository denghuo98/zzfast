<script setup lang="ts">
withDefaults(defineProps<{
  statusCode: string
  icon: string
  title: string
  description?: string
}>(), {
  description: undefined,
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-muted p-4">
    <UPageCard
      class="w-full max-w-lg text-center"
      :title="statusCode"
      :description="description"
      variant="outline"
    >
      <template #leading>
        <UIcon :name="icon" class="size-12 mx-auto text-primary" />
      </template>

      <template #title>
        <div class="text-6xl sm:text-7xl font-bold text-highlighted tracking-tight">
          {{ statusCode }}
        </div>
        <div class="mt-4 text-xl font-semibold text-highlighted">
          {{ title }}
        </div>
      </template>

      <template #description>
        <p class="mt-2 text-muted">
          {{ description }}
        </p>
      </template>

      <template #footer>
        <div class="flex flex-wrap items-center justify-center gap-3">
          <slot name="actions" />
        </div>
      </template>
    </UPageCard>
  </div>
</template>
