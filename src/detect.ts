import { MINI_ADAPTERS } from './adapters/mini.ts'
import type { Platform } from './types.ts'

/**
 * 检测当前运行环境。
 *
 * 先判各小程序宿主（它们的全局对象在小程序里一定存在），
 * 再判 Web（有 window/document），否则 unknown（如 Node / SSR）。
 */
export function detectPlatform(): Platform {
  const globals = globalThis as Record<string, unknown>

  for (const adapter of MINI_ADAPTERS) {
    const host = globals[adapter.globalName]
    if (typeof host === 'object' && host !== null
      && typeof (host as Record<string, unknown>)[adapter.api] === 'function') {
      return adapter.platform
    }
  }

  if (typeof globals.window !== 'undefined' || typeof globals.document !== 'undefined') {
    return 'web'
  }

  return 'unknown'
}

/** 当前环境是否具备写入剪贴板的能力。 */
export function isSupported(): boolean {
  const platform = detectPlatform()
  if (platform === 'unknown') return false
  if (platform === 'web') {
    return typeof navigator !== 'undefined'
      && (typeof navigator.clipboard?.writeText === 'function' || typeof document !== 'undefined')
  }
  return true
}
