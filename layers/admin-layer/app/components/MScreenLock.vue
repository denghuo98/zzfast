<!-- 锁屏遮罩：全屏固定、背景模糊，输入锁屏密码解锁，或返回登录 -->
<template>
  <div
    v-if="isLocked"
    class="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
  >
    <div class="w-full max-w-sm rounded-xl bg-default p-8 shadow-xl ring ring-default">
      <div class="flex flex-col items-center text-center">
        <UAvatar :src="avatar || undefined" :alt="displayName" :text="avatarText" size="xl" />
        <p class="mt-3 text-lg font-semibold text-highlighted">
          {{ displayName }}
        </p>
        <p class="mt-1 text-sm text-muted">
          屏幕已锁定
        </p>
      </div>

      <form class="mt-6 space-y-3" @submit.prevent="handleUnlock">
        <UInput
          ref="passwordInput"
          v-model="password"
          type="password"
          size="lg"
          placeholder="请输入锁屏密码"
          icon="i-lucide-lock"
          :color="error ? 'error' : 'neutral'"
          @input="error = ''"
        />
        <p v-if="error" class="text-xs text-error">
          {{ error }}
        </p>
        <UButton type="submit" block size="lg" icon="i-lucide-unlock" label="解锁" :loading="unlocking" />
      </form>

      <div class="mt-4 text-center">
        <UButton variant="link" color="neutral" size="sm" label="返回登录" @click="handleBackToLogin" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'MScreenLock' })

const screenLock = useScreenLock()
const auth = useAdminAuth()

const password = ref('')
const error = ref('')
const unlocking = ref(false)
const passwordInput = ref<{ inputRef?: { focus: () => void } | null } | null>(null)

const isLocked = computed(() => screenLock.isLocked.value)

const displayName = computed(() => {
  const info = auth.userInfo.value
  return info?.realName || info?.username || 'User'
})

const avatar = computed(() => auth.userInfo.value?.avatar || '')
const avatarText = computed(() => displayName.value.charAt(0).toUpperCase())

// SSR 阶段保持 false，客户端挂载后再恢复，避免 hydration 不一致
onMounted(() => screenLock.restore())

watch(isLocked, (locked) => {
  password.value = ''
  error.value = ''
  unlocking.value = false
  if (locked && typeof document !== 'undefined') {
    // 延迟聚焦输入框，确保遮罩已渲染后可直接按 Enter 解锁
    nextTick(() => passwordInput.value?.inputRef?.focus())
  }
})

async function handleUnlock() {
  if (!password.value || unlocking.value) return
  unlocking.value = true
  const ok = await screenLock.unlock(password.value)
  unlocking.value = false
  if (!ok) {
    error.value = '密码错误，请重试'
  } else {
    password.value = ''
  }
}

async function handleBackToLogin() {
  screenLock.reset()
  await auth.logout()
  await navigateTo('/login', { replace: true })
}
</script>
