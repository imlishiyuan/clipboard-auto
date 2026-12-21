# clipboard-auto

[![npm version](https://img.shields.io/npm/v/clipboard-auto)](https://www.npmjs.com/package/clipboard-auto)
[![license](https://img.shields.io/npm/l/clipboard-auto)](./LICENSE)

自动识别运行环境的剪贴板写入库：**浏览器** 或 **小程序**（微信、支付宝、抖音、百度、京东、快手、QQ）里都能用一句话完成复制，不用手写平台判断。

## 安装

```bash
npm install clipboard-auto
```

## 用法

```ts
import { writeClipboard, detectPlatform, isSupported } from 'clipboard-auto'

button.addEventListener('click', async () => {
  const result = await writeClipboard('Jt8A2xKp9Qm')
  if (!result.ok) console.warn(result.error?.message)
})
```

`writeClipboard` **永不 reject**：失败时返回 `{ ok: false, error }`。

### 支付宝红包口令场景

```ts
import { writeClipboard } from 'clipboard-auto'

document.getElementById('claim')!.addEventListener('click', async () => {
  await writeClipboard('74 89 21 33 这套口令，打开支付宝领红包')
})
```

小程序里：

```ts
Page({
  onTapClaim() {
    writeClipboard('74 89 21 33 这套口令，打开支付宝领红包')
  },
})
```

> **Web 端必须由用户手势触发**。浏览器只允许在点击/触摸回调里、且页面是安全上下文（HTTPS 或 localhost）时调用 `navigator.clipboard.writeText`；页面加载时或定时器里调用会失败。小程序没有这个限制。

## API

### `writeClipboard(text: string): Promise<WriteResult>`

把 `text` 写入系统剪贴板。

- **Web** —— 优先 `navigator.clipboard.writeText`，失败退回临时 `<textarea>` + `document.execCommand('copy')`
- **小程序** —— 调用宿主的剪贴板 API（见下表）
- **其他环境**（Node、SSR）—— 返回 `{ ok: false }`，不抛异常

### `detectPlatform(): Platform`

```ts
type Platform =
  | 'web'
  | 'wechat' | 'alipay' | 'douyin' | 'baidu'
  | 'jd' | 'kuaishou' | 'qq'
  | 'unknown'
```

检测顺序：先查各小程序宿主全局对象（`wx` / `my` / `tt` / `swan` / `jd` / `ks` / `qq`），再查 `window`/`document`，最后 `unknown`。小程序宿主优先，因为部分小程序运行时也会暴露类浏览器的全局对象。

### `isSupported(): boolean`

当前环境是否具备可用的剪贴板通道。

### `WriteResult`

```ts
interface WriteResult {
  ok: boolean
  platform: Platform
  method: WriteMethod | null
  error?: Error
}
```

`method` 是实际使用的通道名，例如 `'clipboard-api'`、`'exec-command'`、`'wx.setClipboardData'`、`'my.setClipboard'`。

## 支持的环境

| 环境 | API |
|---|---|
| Web | `navigator.clipboard.writeText` → `document.execCommand('copy')` |
| 微信小程序 | `wx.setClipboardData({ data })` |
| 支付宝小程序 | `my.setClipboard({ text })` |
| 抖音小程序 | `tt.setClipboardData({ data })` |
| 百度小程序 | `swan.setClipboardData({ data })` |
| 京东小程序 | `jd.setClipboardData({ data })` |
| 快手小程序 | `ks.setClipboardData({ data })` |
| QQ 小程序 | `qq.setClipboardData({ data })` |

## 注意事项

- **Web**：`navigator.clipboard.writeText` 需要安全上下文和用户激活（transient user activation）。不可用或被拒绝时会自动重试旧的 `execCommand('copy')` 通道。
- **微信**：`wx.setClipboardData` 会弹出的系统「内容已复制」toast，这是平台行为，库无法关闭。
- **小程序 API 是回调式的** —— Promise 会在 `success` 或 `fail` 时 resolve。
- **零依赖**，可 tree-shaking，同时提供 ESM + CJS + TypeScript 类型。
- 请只在用户预期的时候写入内容（比如用户点了「复制口令」按钮之后）。

## License

MIT © imlishiyuan
