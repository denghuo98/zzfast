<template>
  <UDropdownMenu :items="dropdownItems" :content="{ align: 'start' }">
    <UButton
      v-if="!collapsed"
      :avatar="avatarProps"
      :label="displayName"
      color="neutral"
      variant="ghost"
      class="w-full justify-start"
      block
    />
    <UButton
      v-else
      :avatar="avatarProps"
      color="neutral"
      variant="ghost"
      class="w-full"
      square
    />
  </UDropdownMenu>

  <!-- 锁定屏幕前设置临时锁屏密码（不存明文） -->
  <UModal v-model:open="lockModalOpen" title="设置锁屏密码" :ui="{ content: 'max-w-sm' }">
    <template #body>
      <form class="space-y-3" @submit.prevent="handleLock">
        <p class="text-sm text-muted-foreground">
          设置一个临时锁屏密码（仅以哈希保存），锁定后需输入该密码解锁。
        </p>
        <UInput
          v-model="lockPassword"
          type="password"
          placeholder="输入锁屏密码"
          icon="i-lucide-lock"
          @input="lockError = ''"
        />
        <UInput
          v-model="lockConfirm"
          type="password"
          placeholder="再次确认密码"
          icon="i-lucide-lock"
          @input="lockError = ''"
        />
        <p v-if="lockError" class="text-xs text-error">
          {{ lockError }}
        </p>
      </form>
    </template>
    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton color="neutral" variant="ghost" label="取消" @click="lockModalOpen = false" />
        <UButton color="primary" label="锁定" :loading="locking" @click="handleLock" />
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import type { AdminUserInfo } from '../../types/admin-api'

const props = defineProps<{
  collapsed?: boolean
  userInfo?: AdminUserInfo | null
}>()

const emit = defineEmits<{
  logout: []
}>()

const screenLock = useScreenLock()

const lockModalOpen = ref(false)
const lockPassword = ref('')
const lockConfirm = ref('')
const lockError = ref('')
const locking = ref(false)

const displayName = computed(() => {
  return props.userInfo?.realName || props.userInfo?.username || 'User'
})

const avatarProps = computed(() => ({
  alt: displayName.value,
  text: displayName.value.charAt(0).toUpperCase(),
  size: 'sm' as const,
}))

function openLockModal() {
  lockPassword.value = ''
  lockConfirm.value = ''
  lockError.value = ''
  lockModalOpen.value = true
}

async function handleLock() {
  if (locking.value) return
  if (!lockPassword.value) {
    lockError.value = '请输入锁屏密码'
    return
  }
  if (lockPassword.value.length < 4) {
    lockError.value = '密码至少 4 位'
    return
  }
  if (lockPassword.value !== lockConfirm.value) {
    lockError.value = '两次输入的密码不一致'
    return
  }

  locking.value = true
  const ok = await screenLock.lock(lockPassword.value)
  locking.value = false
  if (ok) {
    lockModalOpen.value = false
    lockPassword.value = ''
    lockConfirm.value = ''
  }
}

const dropdownItems = computed(() => [
  [
    {
      label: displayName.value,
      type: 'label' as const,
    },
  ],
  [
    {
      label: '锁定屏幕',
      icon: 'i-lucide-lock',
      onSelect: openLockModal,
    },
    {
      label: '退出登录',
      icon: 'i-lucide-log-out',
      onSelect: () => emit('logout'),
    },
  ],
])
</script>
