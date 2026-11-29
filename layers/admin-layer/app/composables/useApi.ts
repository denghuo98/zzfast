/**
 * useApi —— 管理后台请求封装。
 *
 * 约定后端 zzfast 通过 ResponseHandler 中间件统一返回：
 *   { code, message?, data?, error?, timestamp, traceID }
 * code === 0 表示成功，此时返回 data；否则抛出错误。
 *
 * token 通过 Authorization: Bearer <token> 传递（后端 ztoken.GetAuthorization 会去掉 Bearer 前缀）。
 */
import { useCookie } from '#app'
import type { UseFetchOptions } from 'nuxt/app'

export const ADMIN_TOKEN_COOKIE = 'admin_token'

export interface ApiResponse<T = unknown> {
  code: number
  message?: string
  data?: T
  error?: unknown
  timestamp?: number
  traceID?: string
}

export interface ApiRequestOptions extends UseFetchOptions<unknown> {
  /** 设置为 true 时，请求失败不弹出全局错误提示。 */
  silent?: boolean
}

export interface ApiError extends Error {
  /** 原始错误对象，可能是 $fetch 抛出的网络错误或 FetchError。 */
  cause?: unknown
}

function isApiError(error: unknown): error is ApiError {
  return error instanceof Error && error.name === 'ApiError'
}

function createApiError(message: string, cause: unknown): ApiError {
  const error = Object.assign(new Error(message), { cause }) as ApiError
  error.name = 'ApiError'
  return error
}

export function useApi() {
  const token = useCookie<string>(ADMIN_TOKEN_COOKIE)

  function showError(error: unknown) {
    if (!import.meta.client) {
      return
    }

    const message = error instanceof Error ? error.message : '请求失败'
    useToast().add({
      title: '请求失败',
      description: message,
      color: 'error',
    })
  }

  async function request<T>(
    url: string,
    options: ApiRequestOptions & Partial<UseFetchOptions<T>> = {},
    timeout?: number,
  ): Promise<T> {
    const headers: Record<string, string> = { ...(options.headers as Record<string, string>) }
    const { silent, ...fetchOptions } = options
    if (token.value) {
      headers.Authorization = `Bearer ${token.value}`
    }

    try {
      const res = await $fetch<ApiResponse<T>>(url, {
        ...fetchOptions,
        headers,
        ...(timeout ? { timeout } : {}),
      })

      if (res.code !== 0) {
        const message = res.message || (typeof res.error === 'string' ? res.error : '请求失败')
        const error = createApiError(message, res)
        if (!silent) showError(error)
        throw error
      }

      return res.data as T
    } catch (error) {
      if (isApiError(error)) {
        throw error
      }
      const message = error instanceof Error ? error.message : '网络请求失败'
      const apiError = createApiError(message, error)
      if (!silent) showError(apiError)
      throw apiError
    }
  }

  function success(message: string) {
    useToast().add({ title: message, color: 'success' })
  }

  return {
    request,
    get: <T>(url: string, params?: Record<string, unknown>, timeout?: number) =>
      request<T>(url, { method: 'GET', params }, timeout),
    post: <T>(url: string, body?: unknown, options: ApiRequestOptions = {}) =>
      request<T>(url, { ...options, method: 'POST', body }),
    del: <T>(url: string, params?: Record<string, unknown>) =>
      request<T>(url, { method: 'DELETE', params }),
    put: <T>(url: string, body?: unknown, options: ApiRequestOptions = {}) =>
      request<T>(url, { ...options, method: 'PUT', body }),
    delete: <T>(url: string, params?: Record<string, unknown>, options: ApiRequestOptions = {}) =>
      request<T>(url, { ...options, method: 'DELETE', params }),
    success,
  }
}
