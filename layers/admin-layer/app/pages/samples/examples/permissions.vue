<script setup lang="ts">
defineOptions({ name: 'SamplesExamplesPermissions' })
definePageMeta({ layout: 'admin' })

const { userRoles, userPermissions, hasRole, hasPermission, ready } = usePermission()

const roleNames = computed(() => userRoles.value.map(role => role.name || role.key))
</script>

<template>
  <div class="space-y-6 p-6">
    <div>
      <h1 class="text-2xl font-bold">前端权限</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        基于 v-permission 指令与 usePermission，对按钮等元素做角色 / 权限级别的显隐控制。语义为「满足任一即可」。
      </p>
    </div>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">当前账号</h2>
      </template>
      <div class="space-y-1 text-sm">
        <p>
          用户信息就绪：
          <UBadge :color="ready ? 'success' : 'warning'" variant="subtle">
            {{ ready ? '是' : '否' }}
          </UBadge>
        </p>
        <p>
          角色：
          <span v-if="roleNames.length" class="text-primary">{{ roleNames.join('、') }}</span>
          <span v-else class="text-muted-foreground">（无角色）</span>
        </p>
        <p>
          权限：
          <span v-if="userPermissions.length" class="text-primary">{{ userPermissions.join('、') }}</span>
          <span v-else class="text-muted-foreground">（无权限点）</span>
        </p>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">v-permission 指令</h2>
      </template>
      <div class="space-y-4">
        <div class="flex flex-wrap gap-2">
          <UButton v-permission="'admin'" label="单角色 admin" />
          <UButton v-permission="['admin', 'auditor']" label="任一角色" />
          <UButton v-permission="{ roles: ['super'] }" label="超管可见" />
          <UButton
            v-permission="{ roles: ['admin'], permissions: ['system:user:create'] }"
            label="角色或权限"
          />
          <UButton v-permission="[]" label="空数组（隐藏）" />
        </div>
        <p class="text-xs text-muted-foreground">
          不满足条件的按钮会被隐藏；用户信息未就绪时先隐藏，就绪后自动更新。超管角色（super）默认放行。
        </p>
      </div>
    </UCard>

    <UCard>
      <template #header>
        <h2 class="text-sm font-semibold">usePermission 组合式函数</h2>
      </template>
      <div class="flex flex-wrap gap-2">
        <UButton :disabled="!hasRole('admin')" label="hasRole('admin')" />
        <UButton :disabled="!hasPermission('system:user:create')" label="hasPermission('system:user:create')" />
      </div>
      <p class="mt-3 text-xs text-muted-foreground">
        复杂判断建议放在 computed 中，再用 v-if 控制，避免模板逻辑过重。
      </p>
    </UCard>
  </div>
</template>
