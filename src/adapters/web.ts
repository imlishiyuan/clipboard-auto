import type { WriteResult } from '../types.ts'

/**
 * 用 Clipboard API 写入；不可用或被拒绝时退回 document.execCommand('copy')。
 *
 * 浏览器要求 navigator.clipboard.writeText 发生在用户手势的调用链里
 * （点击/触摸回调内）。没有手势时 Promise 会以 NotAllowedError 拒绝，
 * 这时会尝试 execCommand 降级，但降级同样可能被浏览器策略拦下。
 */
export async function writeWeb(text: string): Promise<WriteResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return { ok: true, platform: 'web', method: 'clipboard-api' }
    } catch {
      // 通常是 NotAllowedError（无用户手势 / 权限被拒）或 Document 不可聚焦。
      // 继续走兜底通道，最终失败时统一报错。
    }
  }

  if (execCommandCopy(text)) {
    return { ok: true, platform: 'web', method: 'exec-command' }
  }

  return {
    ok: false,
    platform: 'web',
    method: null,
    error: new Error('clipboard-auto: clipboard write failed; call it from a user gesture (click/tap) and use a secure context (HTTPS)'),
  }
}

/**
 * 降级通道：临时 textarea + document.execCommand('copy')。
 * 该 API 已废弃，但仍被旧浏览器与部分 WebView 支持。
 */
function execCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const body = document.body
  if (body === null) return false

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.top = '0'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'

  // iOS Safari 需要元素可编辑才能选中内容
  textarea.setAttribute('contenteditable', 'true')

  body.appendChild(textarea)
  const selection = document.getSelection()
  const previous = selection !== null && selection.rangeCount > 0 ? selection.getRangeAt(0) : null

  try {
    textarea.focus()
    textarea.select()
    textarea.setSelectionRange(0, text.length)
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
    if (selection !== null && previous !== null) {
      selection.removeAllRanges()
      selection.addRange(previous)
    }
  }
}
