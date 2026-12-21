import { writeMini } from './adapters/mini.ts'
import { writeWeb } from './adapters/web.ts'
import { detectPlatform } from './detect.ts'
import type { WriteResult } from './types.ts'

/**
 * 把文本写入系统剪贴板，自动检测当前运行环境。
 *
 * - Web：优先 navigator.clipboard.writeText，失败退回 execCommand('copy')
 * - 微信 / 支付宝 / 抖音 / 百度 / 京东 / 快手 / QQ 小程序：调用各自的剪贴板 API
 * - 其他环境（Node、SSR）：返回 ok=false
 *
 * 永不 reject：失败时返回 ok=false 并带上 error。
 *
 * Web 上请在用户手势（点击/触摸）回调里调用；小程序没有这个限制
 * （微信的 wx.setClipboardData 会弹系统「内容已复制」toast，无法关闭）。
 */
export async function writeClipboard(text: string): Promise<WriteResult> {
  const platform = detectPlatform()

  if (platform === 'unknown') {
    return {
      ok: false,
      platform,
      method: null,
      error: new Error('clipboard-auto: unsupported environment (expected web or a mini-program runtime)'),
    }
  }

  if (platform === 'web') {
    return writeWeb(text)
  }

  return writeMini(platform, text)
}
