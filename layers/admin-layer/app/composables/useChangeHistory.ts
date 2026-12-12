import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import { useApi } from './useApi'
import type {
  ChangeHistoryFetcher,
  ChangeHistoryGroup,
  ChangeHistoryItem,
  ChangeHistoryListResponse,
  ChangeHistoryQuery,
} from '../types/change-history'

export interface UseChangeHistoryOptions {
  /** 业务类型，例如 admin_member */
  bizType: MaybeRefOrGetter<string>
  /** 业务 ID */
  bizId: MaybeRefOrGetter<string | number | undefined>
  /** 只看某个批次 */
  batchId?: MaybeRefOrGetter<string | undefined>
  /** 自定义请求函数；默认请求 /admin/change-history/list */
  fetcher?: ChangeHistoryFetcher
  /** 每页数量，默认 20 */
  pageSize?: number
  /** 是否立即加载，默认 false */
  immediate?: boolean
}

/**
 * useChangeHistory —— 数据变更历史加载与分组。
 *
 * 默认请求 `GET /admin/change-history/list`，也可以通过 `fetcher` 接入
 * 其他数据源（示例页、微前端、独立预览等）。
 */
export function useChangeHistory(options: UseChangeHistoryOptions) {
  const api = useApi()
  const pageSize = options.pageSize ?? 20

  const items = ref<ChangeHistoryItem[]>([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref<Error | null>(null)
  const page = ref(1)
  const total = ref(0)

  const hasMore = computed(() => items.value.length < total.value)

  function buildParams(currentPage: number): ChangeHistoryQuery {
    const bizType = toValue(options.bizType)
    const bizId = toValue(options.bizId)
    const batchId = options.batchId ? toValue(options.batchId) : undefined
    return {
      page: currentPage,
      pageSize,
      bizType: bizType || undefined,
      bizId: bizId === undefined || bizId === null || bizId === '' ? undefined : String(bizId),
      batchId: batchId || undefined,
    }
  }

  async function fetchPage(currentPage: number, append: boolean) {
    const params = buildParams(currentPage)
    if (!params.bizId && !params.batchId) {
      items.value = []
      total.value = 0
      return
    }

    if (append) {
      loadingMore.value = true
    } else {
      loading.value = true
      error.value = null
    }
    try {
      const res: ChangeHistoryListResponse = options.fetcher
        ? await options.fetcher(params)
        : await api.get<ChangeHistoryListResponse>('/admin/change-history/list', params)

      const list = res.list ?? []
      items.value = append ? [...items.value, ...list] : list
      total.value = res.totalCount ?? items.value.length
      page.value = currentPage
    } catch (err) {
      error.value = err instanceof Error ? err : new Error(String(err))
      if (!append) {
        items.value = []
        total.value = 0
      }
    } finally {
      loading.value = false
      loadingMore.value = false
    }
  }

  /** 重新加载第一页 */
  function refresh() {
    return fetchPage(1, false)
  }

  /** 加载下一页并追加 */
  function loadMore() {
    if (loading.value || loadingMore.value || !hasMore.value) {
      return
    }
    return fetchPage(page.value + 1, true)
  }

  /** 清空状态 */
  function reset() {
    items.value = []
    total.value = 0
    page.value = 1
    error.value = null
  }

  const groups = computed<ChangeHistoryGroup[]>(() => {
    const result: ChangeHistoryGroup[] = []
    for (const item of items.value) {
      const last = result[result.length - 1]
      if (last && last.batchId === item.batchId) {
        last.items.push(item)
        continue
      }
      result.push({
        batchId: item.batchId || `#${item.id}`,
        operatorId: item.operatorId,
        operatorName: item.operatorName,
        operatorRealName: item.operatorRealName,
        operatorAvatar: item.operatorAvatar,
        action: item.action,
        createdAt: item.createdAt,
        items: [item],
      })
    }
    return result
  })

  if (options.immediate) {
    refresh()
  }

  return {
    items,
    groups,
    loading,
    loadingMore,
    error,
    page,
    pageSize,
    total,
    hasMore,
    refresh,
    loadMore,
    reset,
  }
}
