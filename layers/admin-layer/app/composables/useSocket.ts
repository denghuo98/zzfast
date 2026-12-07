/**
 * useSocket — 原生 WebSocket 连接管理
 *
 * 基于浏览器原生 WebSocket 实现，不引入依赖。提供连接/断开/发送、消息订阅、
 * 自动重连（指数退避）、心跳保活、JSON 容错解析与 SSR 安全（服务端不建连）。
 * 模块级单例：同一页面内多次调用返回同一个连接实例。
 */
import { computed, ref } from 'vue'

export type SocketStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error'

export interface UseSocketOptions {
  /** 是否自动重连，默认 true */
  autoReconnect?: boolean
  /** 最大重连次数，默认 10（Infinity 表示无限） */
  reconnectMax?: number
  /** 重连基础延迟（ms），默认 1000 */
  reconnectDelay?: number
  /** 重连退避倍数，默认 2 */
  reconnectBackoff?: number
  /** 重连延迟上限（ms），默认 30000 */
  reconnectMaxDelay?: number
  /** 心跳间隔（ms），0 表示关闭，默认 30000 */
  heartbeatInterval?: number
  /** 心跳消息（字符串或对象），默认 'ping' */
  heartbeatMessage?: string | object
  /** WebSocket 子协议 */
  protocols?: string | string[]
}

export type SocketMessageHandler = (message: unknown, event: MessageEvent) => void

const DEFAULT_OPTIONS: Required<Omit<UseSocketOptions, 'protocols'>> = {
  autoReconnect: true,
  reconnectMax: 10,
  reconnectDelay: 1000,
  reconnectBackoff: 2,
  reconnectMaxDelay: 30000,
  heartbeatInterval: 30000,
  heartbeatMessage: 'ping',
}

/** 尝试解析 JSON，失败时返回原始字符串 */
function parsePayload(data: string): unknown {
  try {
    return JSON.parse(data)
  } catch {
    return data
  }
}

class SocketClient {
  private ws: WebSocket | null = null
  private currentUrl = ''
  private currentOptions: Required<Omit<UseSocketOptions, 'protocols'>> = { ...DEFAULT_OPTIONS }
  private currentProtocols: string | string[] | undefined

  private statusRef = ref<SocketStatus>('idle')
  private lastMessageRef = ref<unknown>(null)
  private lastErrorRef = ref<Error | null>(null)
  private retryCountRef = ref(0)

  readonly status = computed(() => this.statusRef.value)
  readonly url = computed(() => this.currentUrl)
  readonly lastMessage = computed(() => this.lastMessageRef.value)
  readonly lastError = computed(() => this.lastErrorRef.value)
  readonly retryCount = computed(() => this.retryCountRef.value)

  private handlers = new Set<SocketMessageHandler>()
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private manualClose = false

  connect(url: string, options: UseSocketOptions = {}): void {
    if (import.meta.server) return
    if (!url) {
      this.lastErrorRef.value = new Error('WebSocket 地址不能为空')
      return
    }
    this.currentUrl = url
    this.currentOptions = { ...DEFAULT_OPTIONS, ...options }
    this.currentProtocols = options.protocols
    this.manualClose = false
    this.retryCountRef.value = 0
    this.openSocket()
  }

  disconnect(): void {
    this.manualClose = true
    this.clearTimers()
    if (this.ws) {
      try {
        this.ws.close(1000, 'client disconnect')
      } catch {
        // 忽略关闭异常
      }
      this.ws = null
    }
    this.statusRef.value = 'closed'
  }

  send(data: unknown): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false
    try {
      this.ws.send(typeof data === 'string' ? data : JSON.stringify(data))
      return true
    } catch {
      return false
    }
  }

  onMessage(handler: SocketMessageHandler): void {
    this.handlers.add(handler)
  }

  off(handler: SocketMessageHandler): void {
    this.handlers.delete(handler)
  }

  private openSocket(): void {
    this.clearTimers()
    this.statusRef.value = 'connecting'
    let ws: WebSocket
    try {
      ws = this.currentProtocols
        ? new WebSocket(this.currentUrl, this.currentProtocols)
        : new WebSocket(this.currentUrl)
    } catch (error) {
      this.lastErrorRef.value = error instanceof Error ? error : new Error(String(error))
      this.statusRef.value = 'error'
      this.scheduleReconnect()
      return
    }
    this.ws = ws

    ws.onopen = () => {
      this.statusRef.value = 'open'
      this.retryCountRef.value = 0
      this.lastErrorRef.value = null
      this.startHeartbeat()
    }

    ws.onmessage = (event: MessageEvent) => {
      const message = typeof event.data === 'string' ? parsePayload(event.data) : event.data
      this.lastMessageRef.value = message
      this.handlers.forEach(handler => {
        try {
          handler(message, event)
        } catch (error) {
          console.error('[useSocket] message handler error:', error)
        }
      })
    }

    ws.onerror = () => {
      this.statusRef.value = 'error'
    }

    ws.onclose = (event: CloseEvent) => {
      this.ws = null
      this.stopHeartbeat()
      if (!this.manualClose && this.currentOptions.autoReconnect) {
        this.statusRef.value = 'closed'
        this.scheduleReconnect(event)
      } else {
        this.statusRef.value = this.manualClose ? 'closed' : 'error'
      }
    }
  }

  private scheduleReconnect(event?: CloseEvent): void {
    const { reconnectMax, reconnectDelay, reconnectBackoff, reconnectMaxDelay } = this.currentOptions
    if (this.retryCountRef.value >= reconnectMax) {
      this.statusRef.value = 'error'
      this.lastErrorRef.value = new Error(`重连失败，已重试 ${reconnectMax} 次${event?.code ? `（关闭码 ${event.code}）` : ''}`)
      return
    }
    const backoff = reconnectDelay * Math.pow(reconnectBackoff, this.retryCountRef.value)
    const delay = Math.min(backoff, reconnectMaxDelay)
    this.retryCountRef.value += 1
    this.reconnectTimer = setTimeout(() => {
      if (!this.manualClose) this.openSocket()
    }, delay)
  }

  private startHeartbeat(): void {
    this.stopHeartbeat()
    const interval = this.currentOptions.heartbeatInterval
    if (interval <= 0 || this.currentOptions.heartbeatMessage === undefined) return
    this.heartbeatTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const message = this.currentOptions.heartbeatMessage
        try {
          this.ws.send(typeof message === 'string' ? message : JSON.stringify(message))
        } catch {
          // 心跳发送失败交由 onclose/onerror 处理
        }
      }
    }, interval)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.stopHeartbeat()
  }

}

const client = new SocketClient()

/**
 * 获取 WebSocket 连接单例。
 *
 * 用法：
 *   const socket = useSocket()
 *   socket.connect('wss://ws.postman-echo.com/raw', { autoReconnect: true })
 *   socket.onMessage(msg => console.log(msg))
 *   socket.send({ type: 'hello' })
 *   socket.disconnect()
 */
export function useSocket() {
  return {
    /** 连接状态：idle / connecting / open / closed / error */
    status: client.status,
    /** 当前连接地址 */
    url: client.url,
    /** 最近一次收到的消息（已 JSON 容错解析） */
    lastMessage: client.lastMessage,
    /** 最近一次错误 */
    lastError: client.lastError,
    /** 当前已重连次数 */
    retryCount: client.retryCount,
    connect: client.connect.bind(client),
    disconnect: client.disconnect.bind(client),
    send: client.send.bind(client),
    onMessage: client.onMessage.bind(client),
    off: client.off.bind(client),
  }
}
