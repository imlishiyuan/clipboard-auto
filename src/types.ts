/** 检测到的运行环境。 */
export type Platform =
  | 'web'
  | 'wechat'
  | 'alipay'
  | 'douyin'
  | 'baidu'
  | 'jd'
  | 'kuaishou'
  | 'qq'
  | 'unknown'

/** 实际使用的写入通道。 */
export type WriteMethod =
  | 'clipboard-api'
  | 'exec-command'
  | 'wx.setClipboardData'
  | 'my.setClipboard'
  | 'tt.setClipboardData'
  | 'swan.setClipboardData'
  | 'jd.setClipboardData'
  | 'ks.setClipboardData'
  | 'qq.setClipboardData'

/** 一次剪贴板写入的结果。失败时不抛异常，而是 ok=false 并带上 error。 */
export interface WriteResult {
  /** 是否写入成功。 */
  ok: boolean
  /** 检测到的运行环境。 */
  platform: Platform
  /** 实际使用的写入通道；未使用任何通道时为 null。 */
  method: WriteMethod | null
  /** 失败时的原因。 */
  error?: Error
}
