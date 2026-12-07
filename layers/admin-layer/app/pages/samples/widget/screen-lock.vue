<template>
  <div class="p-6">
    <MPageContent title="屏幕锁定" description="演示 MScreenLock 锁定/解锁；密码以 SHA-256 哈希存入 sessionStorage，刷新后保持锁定。">
      <div class="space-y-4">
        <div class="flex items-center gap-3">
          <span class="text-sm text-muted-foreground">当前状态：</span>
          <UBadge :color="locked ? 'error' : 'success'" variant="soft">
            {{ locked ? '已锁定' : '未锁定' }}
          </UBadge>
        </div>

        <div class="flex flex-wrap gap-2">
          <UButton icon="i-lucide-lock" label="设置密码并锁定" @click="openModal" />
          <UButton v-if="!locked" variant="outline" icon="i-lucide-unlock" label="清除锁定状态" @click="screenLock.reset()" />
        </div>

        <p class="text-sm text-muted-foreground">
          锁定后全屏遮罩会覆盖页面，输入刚才设置的密码即可解锁；也可在顶栏用户菜单点击「锁定屏幕」触发。
        </p>
      </div>
    </MPageContent>

    <UModal v-model:open="modalOpen" title="设置锁屏密码" :ui="{ content: 'max-w-sm' }">
      <template #body>
        <form class="space-y-3" @submit.prevent="handleLock">
          <p class="text-sm text-muted-foreground">
            设置一个临时锁屏密码（仅以哈希保存），锁定后需输入该密码解锁。
          </p>
          <UInput
            v-model="password"
            type="password"
            placeholder="输入锁屏密码"
            icon="i-lucide-lock"
            @input="error = ''"
          />
          <UInput
            v-model="confirm"
            type="password"
            placeholder="再次确认密码"
            icon="i-lucide-lock"
            @input="error = ''"
          />
          <p v-if="error" class="text-xs text-error">
            {{ error }}
          </p>
        </form>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2">
          <UButton color="neutral" variant="ghost" label="取消" @click="modalOpen = false" />
          <UButton color="primary" label="锁定" :loading="locking" @click="handleLock" />
        </div>
      </template>
    </UModal>
  </div>
</template>

<script setup lang="ts">
defineOptions({ name: 'SamplesWidgetScreenLock' })
definePageMeta({ layout: 'admin' })

const screenLock = useScreenLock()
const locked = computed(() => screenLock.isLocked.value)

const modalOpen = ref(false)
const password = ref('')
const confirm = ref('')
const error = ref('')
const locking = ref(false)

function openModal() {
  password.value = ''
  confirm.value = ''
  error.value = ''
  modalOpen.value = true
}

async function handleLock() {
  if (locking.value) return
  if (!password.value) {
    error.value = '请输入锁屏密码'
    return
  }
  if (password.value.length < 4) {
    error.value = '密码至少 4 位'
    return
  }
  if (password.value !== confirm.value) {
    error.value = '两次输入的密码不一致'
    return
  }

  locking.value = true
  const ok = await screenLock.lock(password.value)
  locking.value = false
  if (ok) {
    modalOpen.value = false
    password.value = ''
    confirm.value = ''
  }
}
</script>
