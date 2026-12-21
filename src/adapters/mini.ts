import type { Platform, WriteMethod, WriteResult } from '../types.ts'

/** 小程序宿主 API 的统一形状（回调式）。 */
interface MiniHost {
  setClipboardData?: (options: MiniOptions) => void
  setClipboard?: (options: MiniOptions) => void
}

interface MiniOptions {
  data?: string
  text?: string
  success?: () => void
  fail?: (error: unknown) => void
}

/** 一个小程序宿主及其剪贴板 API 的映射。 */
export interface MiniAdapter {
  platform: Platform
  method: WriteMethod
  /** 该宿主在全局对象上的名字。 */
  globalName: string
  api: 'setClipboardData' | 'setClipboard'
  /** 文本参数名：微信系用 data，支付宝用 text。 */
  param: 'data' | 'text'
}

/** 已支持的小程序宿主。顺序即检测优先级。 */
export const MINI_ADAPTERS: readonly MiniAdapter[] = [
  { platform: 'wechat', method: 'wx.setClipboardData', globalName: 'wx', api: 'setClipboardData', param: 'data' },
  { platform: 'alipay', method: 'my.setClipboard', globalName: 'my', api: 'setClipboard', param: 'text' },
  { platform: 'douyin', method: 'tt.setClipboardData', globalName: 'tt', api: 'setClipboardData', param: 'data' },
  { platform: 'baidu', method: 'swan.setClipboardData', globalName: 'swan', api: 'setClipboardData', param: 'data' },
  { platform: 'jd', method: 'jd.setClipboardData', globalName: 'jd', api: 'setClipboardData', param: 'data' },
  { platform: 'kuaishou', method: 'ks.setClipboardData', globalName: 'ks', api: 'setClipboardData', param: 'data' },
  { platform: 'qq', method: 'qq.setClipboardData', globalName: 'qq', api: 'setClipboardData', param: 'data' },
]

/** 把宿主失败对象归一化成 Error。 */
function toError(value: unknown): Error {
  if (value instanceof Error) return value
  if (typeof value === 'object' && value !== null) {
    const message = (value as { errMsg?: unknown }).errMsg
    if (typeof message === 'string') return new Error(message)
  }
  return new Error(String(value))
}

/**
 * 用对应小程序的剪贴板 API 写入文本。
 *
 * 小程序宿主 API 是回调式的：同时传 success/fail，谁先到就 resolve 谁。
 * 有些宿主（如微信）还会在写入成功后自动弹「内容已复制」toast，这是平台行为，无法关闭。
 */
export function writeMini(platform: Platform, text: string): Promise<WriteResult> {
  const adapter = MINI_ADAPTERS.find(item => item.platform === platform)
  if (adapter === undefined) {
    return Promise.resolve({
      ok: false,
      platform,
      method: null,
      error: new Error(`clipboard-auto: unknown mini-program platform "${platform}"`),
    })
  }

  const host = (globalThis as Record<string, unknown>)[adapter.globalName] as MiniHost | undefined
  const api = host?.[adapter.api]
  if (typeof api !== 'function' || host === undefined) {
    return Promise.resolve({
      ok: false,
      platform,
      method: adapter.method,
      error: new Error(`clipboard-auto: ${adapter.globalName}.${adapter.api} is not available`),
    })
  }

  return new Promise<WriteResult>((resolve) => {
    try {
      api.call(host, {
        [adapter.param]: text,
        success: () => resolve({ ok: true, platform, method: adapter.method }),
        fail: (error: unknown) => resolve({ ok: false, platform, method: adapter.method, error: toError(error) }),
      })
    } catch (error) {
      resolve({ ok: false, platform, method: adapter.method, error: toError(error) })
    }
  })
}
