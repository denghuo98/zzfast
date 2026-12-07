/**
 * 通用指令注册：v-permission / v-highlight / v-ripple
 */
import type { Directive } from 'vue'
import { watch } from 'vue'
import { usePermission } from '../composables/usePermission'

type PermissionValue = string | string[] | { roles?: string[]; permissions?: string[] }
type HighlightValue = string | { text: string; color?: string; caseSensitive?: boolean }
type RippleValue = string | { color?: string } | undefined

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isInputLike(el: Element): boolean {
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA'
}

// ==================== v-permission ====================

function checkPermission(
  value: PermissionValue | undefined,
  hasRole: (roles?: string | string[]) => boolean,
  hasPermission: (perms?: string | string[]) => boolean,
): boolean {
  if (value == null) return true
  if (typeof value === 'string') return hasRole(value)
  if (Array.isArray(value)) return hasRole(value)

  const roles = value.roles ?? []
  const permissions = value.permissions ?? []
  if (roles.length === 0 && permissions.length === 0) return true

  const roleAllowed = roles.length > 0 && hasRole(roles)
  const permissionAllowed = permissions.length > 0 && hasPermission(permissions)
  return roleAllowed || permissionAllowed
}

const permissionDirective: Directive<HTMLElement, PermissionValue> = {
  /** SSR 阶段拿不到用户信息，先隐藏，客户端 ready 后再决定是否显示，避免无权限按钮闪现 */
  getSSRProps(binding) {
    if (binding.value == null) return {}
    return { style: { display: 'none' } }
  },
  mounted(el, binding) {
    if (import.meta.server) return

    const { ready, userRoles, userPermissions, hasRole, hasPermission } = usePermission()
    const updateVisibility = () => {
      const allowed = ready.value && checkPermission(binding.value, hasRole, hasPermission)
      el.style.display = allowed ? '' : 'none'
    }

    updateVisibility()
    const stop = watch([ready, userRoles, userPermissions], updateVisibility, { flush: 'post' })
    ;(el as any).__vPermissionStop = stop
  },
  updated(el, binding) {
    if (import.meta.server) return

    const { ready, hasRole, hasPermission } = usePermission()
    const allowed = ready.value && checkPermission(binding.value, hasRole, hasPermission)
    el.style.display = allowed ? '' : 'none'
  },
  unmounted(el) {
    ;(el as any).__vPermissionStop?.()
  },
}

// ==================== v-highlight ====================

interface HighlightContext {
  /** 隐藏的源节点：Vue 继续在这里更新文本，避免破坏 vnode */
  source: HTMLElement
  /** 可见的渲染节点：根据源节点文本生成 mark 高亮 */
  render: HTMLElement
  observer: MutationObserver
}

const highlightContexts = new WeakMap<HTMLElement, HighlightContext>()

function normalizeHighlight(value: HighlightValue): { text: string; color?: string; caseSensitive?: boolean } {
  if (typeof value === 'string') return { text: value }
  return value ?? { text: '' }
}

function highlightKey(value: HighlightValue): string {
  const { text, color, caseSensitive } = normalizeHighlight(value)
  return JSON.stringify([text, color ?? '', caseSensitive === true])
}

function hasHighlightValue(value: HighlightValue): boolean {
  return normalizeHighlight(value).text.length > 0
}

function buildHighlightRegex(value: HighlightValue): RegExp | null {
  const { text, caseSensitive } = normalizeHighlight(value)
  if (!text) return null
  return new RegExp(escapeRegExp(text), caseSensitive ? 'g' : 'gi')
}

function createHighlightContext(el: HTMLElement): HighlightContext {
  const source = document.createElement('span')
  source.setAttribute('data-v-highlight-source', '')
  source.style.display = 'none'

  const render = document.createElement('span')
  render.setAttribute('data-v-highlight-render', '')

  // 把 Vue 管理的子节点整体移入隐藏源节点，后续由 Vue 在 source 内更新
  while (el.firstChild) source.appendChild(el.firstChild)
  el.append(source, render)

  const observer = new MutationObserver(() => renderHighlight(el))
  observer.observe(source, { childList: true, subtree: true, characterData: true })

  const context: HighlightContext = { source, render, observer }
  highlightContexts.set(el, context)
  return context
}

function renderHighlight(el: HTMLElement) {
  const context = highlightContexts.get(el)
  if (!context) return

  const value = (el as any).__vHighlightValue as HighlightValue
  const regex = buildHighlightRegex(value)
  const color = typeof value === 'object' ? value.color : undefined
  const text = context.source.textContent || ''

  context.render.textContent = ''
  if (!regex || !text) {
    context.render.textContent = text
    return
  }

  const fragment = document.createDocumentFragment()
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)))
    }
    const mark = document.createElement('mark')
    mark.setAttribute('data-v-highlight', '')
    mark.className = 'm-highlight-mark'
    if (color) mark.style.backgroundColor = color
    mark.textContent = match[0]
    fragment.appendChild(mark)
    lastIndex = match.index + match[0].length
    if (match.index === regex.lastIndex) regex.lastIndex++
  }

  if (lastIndex < text.length) {
    fragment.appendChild(document.createTextNode(text.slice(lastIndex)))
  }
  context.render.appendChild(fragment)
}

function activateHighlight(el: HTMLElement, value: HighlightValue) {
  ;(el as any).__vHighlightValue = value
  if (!hasHighlightValue(value)) {
    teardownHighlight(el)
    return
  }
  if (!highlightContexts.has(el)) createHighlightContext(el)
  renderHighlight(el)
}

function teardownHighlight(el: HTMLElement) {
  const context = highlightContexts.get(el)
  if (!context) return
  context.observer.disconnect()
  // 把源节点里的 Vue 子节点还原回元素，避免组件卸载时留下包装节点
  while (context.source.firstChild) el.insertBefore(context.source.firstChild, context.source)
  context.source.remove()
  context.render.remove()
  highlightContexts.delete(el)
}

const highlightDirective: Directive<HTMLElement, HighlightValue> = {
  mounted(el, binding) {
    if (import.meta.server || isInputLike(el)) return
    ;(el as any).__vHighlightKey = highlightKey(binding.value)
    activateHighlight(el, binding.value)
  },
  updated(el, binding) {
    if (import.meta.server || isInputLike(el)) return
    const key = highlightKey(binding.value)
    if ((el as any).__vHighlightKey === key) return
    ;(el as any).__vHighlightKey = key
    activateHighlight(el, binding.value)
  },
  unmounted(el) {
    if (isInputLike(el)) return
    teardownHighlight(el)
  },
}

// ==================== v-ripple ====================

function createRipple(el: HTMLElement, event: PointerEvent, value: RippleValue) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const color = typeof value === 'string' ? value : value?.color
  const computed = getComputedStyle(el)
  if (computed.position === 'static') {
    ;(el as any).__vRipplePosition = 'static'
    el.style.position = 'relative'
  }
  if (computed.overflow === 'visible') {
    ;(el as any).__vRippleOverflow = 'visible'
    el.style.overflow = 'hidden'
  }

  const rect = el.getBoundingClientRect()
  const size = Math.max(rect.width, rect.height) * 2
  const ripple = document.createElement('span')
  ripple.className = 'm-ripple-effect'
  if (color) ripple.style.setProperty('--ripple-color', color)
  ripple.style.width = `${size}px`
  ripple.style.height = `${size}px`
  ripple.style.left = `${event.clientX - rect.left - size / 2}px`
  ripple.style.top = `${event.clientY - rect.top - size / 2}px`
  el.appendChild(ripple)

  const cleanup = () => ripple.remove()
  ripple.addEventListener('animationend', cleanup, { once: true })
  window.setTimeout(cleanup, 800)
}

const rippleDirective: Directive<HTMLElement, RippleValue> = {
  mounted(el, binding) {
    if (import.meta.server) return

    const handler = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      createRipple(el, event, binding.value)
    }
    el.addEventListener('pointerdown', handler)
    ;(el as any).__vRippleHandler = handler
  },
  unmounted(el) {
    const handler = (el as any).__vRippleHandler
    if (handler) el.removeEventListener('pointerdown', handler)
    if ((el as any).__vRipplePosition) el.style.position = ''
    if ((el as any).__vRippleOverflow) el.style.overflow = ''
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.directive('permission', permissionDirective)
  nuxtApp.vueApp.directive('highlight', highlightDirective)
  nuxtApp.vueApp.directive('ripple', rippleDirective)
})
