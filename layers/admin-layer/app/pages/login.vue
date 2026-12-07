<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { useAuthStore } from '../stores/auth'
import type { AdminConfig, AdminLoginConfig } from '../types/admin'

definePageMeta({ layout: false })

const authStore = useAuthStore()
const route = useRoute()
const toast = useToast()
const appConfig = useAppConfig()

const admin = computed(() => appConfig.admin as AdminConfig | undefined)
const loginConfig = computed(() => admin.value?.login ?? {})
const brandTitle = computed(() => admin.value?.title || 'Admin Panel')

const headline = computed(() => loginConfig.value.headline || `欢迎使用 ${brandTitle.value}`)
const description = computed(() => loginConfig.value.description || '面向企业应用的通用管理后台，让管理更高效，让业务更卓越')
const backgroundImage = computed(() => loginConfig.value.backgroundImage || '')
const backgroundLayerStyle = computed(() => ({
  'background-image': `url("${backgroundImage.value}")`,
  'background-size': loginConfig.value.backgroundSize || 'cover',
  'background-position': loginConfig.value.backgroundPosition || 'center',
  'background-repeat': 'no-repeat',
}))
const backgroundOverlayStyle = computed(() => {
  const overlay = loginConfig.value.backgroundOverlay
  return overlay ? { background: overlay } : {}
})
const formTitle = computed(() => loginConfig.value.formTitle || '欢迎回来')
const formSubtitle = computed(() => loginConfig.value.formSubtitle || '输入账号和密码登录')
const forgotPassword = computed<AdminLoginConfig['forgotPassword']>(() => loginConfig.value.forgotPassword ?? false)
const showThemeToggle = computed(() => loginConfig.value.showThemeToggle !== false)

useHead({ title: brandTitle })

const REMEMBER_KEY = 'admin-login-remember'
const rememberUsername = ref(false)

const sliderRef = ref<{ reset: () => void } | null>(null)
const sliderToken = ref('')
const loading = ref(false)

const schema = z.object({
  username: z.string().min(1, '请输入用户名'),
  password: z.string().min(1, '请输入密码'),
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  username: '',
  password: '',
})

// 已登录且会话有效则直接跳首页；token 失效时留在登录页
onMounted(async () => {
  restoreRememberedUsername()
  if (authStore.isAuthenticated) {
    const valid = await authStore.validateSession()
    if (valid) {
      navigateTo('/', { replace: true })
      return
    }
  }
})

function restoreRememberedUsername() {
  try {
    const saved = localStorage.getItem(REMEMBER_KEY)
    if (!saved) return
    rememberUsername.value = true
    state.username = saved
  } catch {
    // 忽略隐私模式下的存储异常
  }
}

function persistRememberedUsername() {
  try {
    if (rememberUsername.value && state.username) {
      localStorage.setItem(REMEMBER_KEY, state.username)
    } else {
      localStorage.removeItem(REMEMBER_KEY)
    }
  } catch {
    // 忽略隐私模式下的存储异常
  }
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (!sliderToken.value) {
    toast.add({ title: '请先完成滑块验证', color: 'warning' })
    return
  }
  try {
    loading.value = true
    await authStore.login({
      username: event.data.username,
      password: event.data.password,
      cid: sliderToken.value,
      code: '',
    })
    persistRememberedUsername()

    toast.add({ title: '登录成功', color: 'success' })

    const redirect = (route.query.redirect as string) || '/'
    if (import.meta.client) {
      window.location.replace(redirect)
    }
  } catch (error: any) {
    toast.add({ title: '登录失败', description: error.message || '请检查账号密码', color: 'error' })
    // 凭证一次性使用，失败后需重新滑动
    sliderToken.value = ''
    sliderRef.value?.reset()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page relative flex min-h-screen w-full bg-default">
    <!-- 左侧品牌区：小屏隐藏 -->
    <aside class="brand-pane relative hidden lg:flex lg:w-[60%] xl:w-[65%]">
      <template v-if="backgroundImage">
        <div class="brand-bg-image" :style="backgroundLayerStyle" aria-hidden="true" />
        <div class="brand-bg-overlay" :style="backgroundOverlayStyle" aria-hidden="true" />
      </template>
      <template v-else>
        <div class="brand-grid" aria-hidden="true" />
        <div class="brand-dots" aria-hidden="true" />
      </template>

      <div class="brand-logo">
        <span class="brand-logo-mark">
          <ZLogo class="h-full w-full text-primary" />
        </span>
        <span class="brand-logo-title">{{ brandTitle }}</span>
      </div>

      <div class="brand-panel">
        <h1 class="brand-headline">{{ headline }}</h1>
        <p class="brand-description">{{ description }}</p>
        <div class="brand-progress" aria-hidden="true">
          <i /><i /><i />
        </div>
      </div>
    </aside>

    <!-- 右侧表单区 -->
    <section class="relative flex min-w-0 flex-1">
      <div v-if="showThemeToggle" class="absolute top-4 end-4 z-10">
        <AdminColorToggle class="text-muted" />
      </div>

      <!-- 小屏时在表单上方展示品牌 -->
      <div class="absolute inset-x-0 top-6 flex justify-center lg:hidden">
        <div class="flex items-center gap-2.5">
          <span class="flex h-11 w-11 items-center justify-center">
            <ZLogo class="h-full w-full text-primary" />
          </span>
          <span class="text-xl font-medium text-highlighted">{{ brandTitle }}</span>
        </div>
      </div>

      <div class="auth-card">
        <h2 class="auth-title">{{ formTitle }}</h2>
        <p class="auth-subtitle">{{ formSubtitle }}</p>

        <UForm :schema="schema" :state="state" class="auth-form" @submit="onSubmit">
          <UFormField label="账号" name="username">
            <UInput
              v-model="state.username"
              :ui="{ root: 'w-full' }"
              size="lg"
              placeholder="请输入账号"
              icon="i-lucide-user"
              autocomplete="username"
            />
          </UFormField>

          <UFormField label="密码" name="password">
            <UInput
              v-model="state.password"
              :ui="{ root: 'w-full' }"
              size="lg"
              type="password"
              placeholder="请输入密码"
              icon="i-lucide-lock"
              autocomplete="current-password"
            />
          </UFormField>

          <UFormField label="安全验证">
            <MSliderCaptcha
              ref="sliderRef"
              v-model="sliderToken"
              :fetch-token="authStore.fetchSliderCaptcha"
              :height="40"
            />
          </UFormField>

          <div class="mt-1 flex items-center justify-between text-sm">
            <UCheckbox v-model="rememberUsername" label="记住账号" />
            <a
              v-if="forgotPassword"
              :href="typeof forgotPassword === 'string' ? forgotPassword : 'javascript:void(0)'"
              class="text-primary hover:underline"
            >忘记密码</a>
          </div>

          <UButton type="submit" block size="lg" :loading="loading" class="mt-7">
            登录
          </UButton>
        </UForm>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ===== 品牌区：背景、网格与点阵均由主题 token 派生，不写死色值 ===== */
.brand-pane {
  align-items: center;
  justify-content: center;
  padding: clamp(56px, 7vw, 120px);
  overflow: hidden;
  background-color: var(--ui-bg-muted);
  border-inline-end: 1px solid var(--ui-border);
  color: var(--ui-text);
}

/* 自定义背景图图层：铺满品牌区，位于网格/点阵之下 */
.brand-bg-image,
.brand-bg-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.brand-bg-image {
  z-index: 0;
}

/* 默认遮罩：半透明主题背景色，保证前景文字可读 */
.brand-bg-overlay {
  z-index: 0;
  background: color-mix(in oklab, var(--ui-bg-muted) 72%, transparent);
}

/* 建筑网格线 */
.brand-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.23;
  background-image:
    linear-gradient(to right, color-mix(in oklab, var(--ui-primary) 14%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in oklab, var(--ui-primary) 14%, transparent) 1px, transparent 1px);
  background-size: 90px 90px;
}

/* 点阵 */
.brand-dots {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(
    color-mix(in oklab, var(--ui-text) 25%, transparent) 0.75px,
    transparent 0.75px
  );
  background-size: 24px 24px;
}

.dark .brand-grid {
  opacity: 0.3;
}

/* 左上角 logo */
.brand-logo {
  position: absolute;
  top: 18px;
  inset-inline-start: 24px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-logo-mark {
  display: flex;
  width: 46px;
  height: 46px;
  align-items: center;
  justify-content: center;
}

.brand-logo-title {
  font-size: 20px;
  color: var(--ui-text);
}

/* 居中品牌文案 */
.brand-panel {
  position: relative;
  z-index: 1;
  width: min(100%, 672px);
  animation: brand-in 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
}

.brand-headline {
  max-width: 640px;
  font-size: clamp(2.25rem, 3vw, 2.75rem);
  font-weight: 800;
  line-height: 1.1;
  color: var(--ui-text-highlighted);
  text-wrap: balance;
}

.brand-description {
  max-width: 540px;
  margin-top: 24px;
  font-size: 18px;
  font-weight: 300;
  line-height: 1.8;
  color: var(--ui-text-muted);
}

.brand-progress {
  display: flex;
  gap: 16px;
  padding-top: 32px;
}

.brand-progress i {
  display: block;
  width: 16px;
  height: 4px;
  border-radius: 8px;
  background-color: var(--ui-border-accented);
}

.brand-progress i:first-child {
  width: 48px;
  background-color: var(--ui-primary);
}

/* ===== 右侧表单卡 ===== */
.auth-card {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  max-width: 440px;
  height: 650px;
  margin: auto;
  padding-inline: 28px;
  overflow: hidden;
  animation: card-in 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) both;
}

.auth-title {
  font-size: 2.25rem;
  font-weight: 600;
  line-height: 1.1;
  color: var(--ui-text-highlighted);
}

.auth-subtitle {
  margin-top: 10px;
  font-size: 0.875rem;
  color: var(--ui-text-muted);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 28px;
}

@keyframes brand-in {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@media (max-width: 1023px) {
  .auth-card {
    padding-top: 88px;
    height: 100%;
    min-height: 100vh;
    justify-content: center;
    animation: none;
  }
}

@media (max-width: 640px) {
  .auth-title {
    font-size: 1.875rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .brand-panel,
  .auth-card {
    animation: none;
  }
}
</style>
