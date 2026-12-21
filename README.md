# clipboard-auto

[![npm version](https://img.shields.io/npm/v/clipboard-auto)](https://www.npmjs.com/package/clipboard-auto)
[![license](https://img.shields.io/npm/l/clipboard-auto)](./LICENSE)

Environment-aware clipboard writer. It detects whether it is running in a **browser** or a **mini-program** (WeChat, Alipay, Douyin, Baidu, JD, Kuaishou, QQ) and copies text with the best API available — one call, no manual platform branching.

## Install

```bash
npm install clipboard-auto
```

## Usage

```ts
import { writeClipboard, detectPlatform, isSupported } from 'clipboard-auto'

button.addEventListener('click', async () => {
  const result = await writeClipboard('Jt8A2xKp9Qm')
  if (!result.ok) console.warn(result.error?.message)
})
```

`writeClipboard` **never rejects**: a failure comes back as `{ ok: false, error }`.

### Alipay red-packet code

```ts
import { writeClipboard } from 'clipboard-auto'

document.getElementById('claim')!.addEventListener('click', async () => {
  await writeClipboard('74 89 21 33 这套口令，打开支付宝领红包')
})
```

In a mini-program:

```ts
Page({
  onTapClaim() {
    writeClipboard('74 89 21 33 这套口令，打开支付宝领红包')
  },
})
```

> **Web needs a user gesture.** Browsers only allow `navigator.clipboard.writeText` inside a click/touch handler on a secure context (HTTPS or localhost). Calling it from page load or a timer will fail. Mini-programs have no such restriction.

## API

### `writeClipboard(text: string): Promise<WriteResult>`

Writes `text` to the system clipboard.

- **Web** — `navigator.clipboard.writeText`, falling back to a temporary `<textarea>` + `document.execCommand('copy')`
- **Mini-programs** — the host's clipboard API (see table below)
- **Other environments** (Node, SSR) — returns `{ ok: false }` without throwing

### `detectPlatform(): Platform`

```ts
type Platform =
  | 'web'
  | 'wechat' | 'alipay' | 'douyin' | 'baidu'
  | 'jd' | 'kuaishou' | 'qq'
  | 'unknown'
```

Detection order: each mini-program host global (`wx` / `my` / `tt` / `swan` / `jd` / `ks` / `qq`) → `window`/`document` → `unknown`. Mini-program hosts are checked first because some runtimes also expose browser-like globals.

### `isSupported(): boolean`

Whether the current environment has a usable clipboard channel.

### `WriteResult`

```ts
interface WriteResult {
  ok: boolean
  platform: Platform
  method: WriteMethod | null
  error?: Error
}
```

`method` names the channel actually used, e.g. `'clipboard-api'`, `'exec-command'`, `'wx.setClipboardData'`, `'my.setClipboard'`.

## Supported runtimes

| Runtime | API |
|---|---|
| Web | `navigator.clipboard.writeText` → `document.execCommand('copy')` |
| WeChat mini-program | `wx.setClipboardData({ data })` |
| Alipay mini-program | `my.setClipboard({ text })` |
| Douyin mini-program | `tt.setClipboardData({ data })` |
| Baidu mini-program | `swan.setClipboardData({ data })` |
| JD mini-program | `jd.setClipboardData({ data })` |
| Kuaishou mini-program | `ks.setClipboardData({ data })` |
| QQ mini-program | `qq.setClipboardData({ data })` |

## Notes

- **Web**: `navigator.clipboard.writeText` requires a secure context and transient user activation. When it is unavailable or rejected, the library retries with the legacy `execCommand('copy')` path.
- **WeChat**: `wx.setClipboardData` shows a system "内容已复制" toast automatically; this is platform behaviour and cannot be turned off from the library.
- **Mini-program APIs are callback-style** — the promise resolves on `success` or `fail`.
- **No dependencies**, treeshakable, ESM + CJS + TypeScript types.
- Please only write content the user expects (e.g. after an explicit "复制口令" action).

## License

MIT © imlishiyuan
