<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import * as z from 'zod'
import { api } from '../api'

interface MenuNode {
  id: number
  title: string
  children?: MenuNode[]
}

const loading = ref(false)
const message = ref('')
const options = ref<Array<{ label: string, value: number }>>([])
const schema = z.object({
  title: z.string().min(1, '请输入标题'),
  path: z.string().min(1, '请输入路由路径'),
  menuId: z.number().optional(),
})

const formState = reactive<z.infer<typeof schema>>({ title: '', path: '', menuId: undefined })

async function loadTree() {
  loading.value = true
  try {
    const data = await api<{ list: MenuNode[] }>('/admin/menu/list', { page: 1, pageSize: 100 })
    options.value = flatten(data.list).map(item => ({ label: item.title, value: item.id }))
  } catch (error) {
    message.value = error instanceof Error ? error.message : '加载失败'
  } finally {
    loading.value = false
  }
}

function flatten(items: MenuNode[], depth = 0): Array<{ title: string, id: number }> {
  return items.flatMap((item) => {
    return [{ title: `${'　'.repeat(depth)}${item.title}`, id: item.id }, ...flatten(item.children || [], depth + 1)]
  })
}

async function submit() {
  loading.value = true
  try {
    await api('/admin/menu/edit', { ...formState, id: 2 })
    message.value = '保存成功：MSW 已拦截 POST /admin/menu/edit'
  } catch (error) {
    message.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    loading.value = false
  }
}

onMounted(loadTree)
</script>

<template>
  <div class="space-y-6">
    <MForm :schema="schema" :state="formState" @submit="submit" />
    <div class="flex items-center gap-3">
      <UButton :loading="loading" @click="submit">保存</UButton>
      <UAlert v-if="message" :title="message" color="info" variant="subtle" class="flex-1" />
    </div>
  </div>
</template>
