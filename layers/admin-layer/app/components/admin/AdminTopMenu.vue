<template>
  <UNavigationMenu
    :items="menuItems"
    orientation="horizontal"
    highlight
    class="w-full min-w-0 overflow-x-auto"
  />
</template>

<script setup lang="ts">
const { menuItems } = useAdminMenu()
</script>
