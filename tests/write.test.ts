import { afterEach, describe, expect, it, vi } from 'vitest'
import { writeClipboard } from '../src/write.ts'

const g = globalThis as unknown as Record<string, unknown>
const MINI = ['wx', 'my', 'tt', 'swan', 'jd', 'ks', 'qq']

const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')

afterEach(() => {
  for (const key of [...MINI, 'window', 'document']) delete g[key]
  if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator)
  else delete g.navigator
  if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument)
  else delete g.document
  vi.restoreAllMocks()
})

function defineNavigator(value: unknown): void {
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true })
}

describe('mini-program write', () => {
  it('uses wx.setClipboardData and resolves ok on success', async () => {
    const setClipboardData = vi.fn((options: { data: string; success?: () => void }) => options.success?.())
    g.wx = { setClipboardData }

    const result = await writeClipboard('口令文本')

    expect(setClipboardData).toHaveBeenCalledWith(expect.objectContaining({ data: '口令文本' }))
    expect(result).toEqual({ ok: true, platform: 'wechat', method: 'wx.setClipboardData' })
  })

  it('uses my.setClipboard with the text parameter for alipay', async () => {
    const setClipboard = vi.fn((options: { text: string; success?: () => void }) => options.success?.())
    g.my = { setClipboard }

    const result = await writeClipboard('支付宝口令')

    expect(setClipboard).toHaveBeenCalledWith(expect.objectContaining({ text: '支付宝口令' }))
    expect(result).toEqual({ ok: true, platform: 'alipay', method: 'my.setClipboard' })
  })

  it('reports failure when the host calls fail', async () => {
    g.wx = {
      setClipboardData: (options: { fail?: (error: unknown) => void }) =>
        options.fail?.({ errMsg: 'setClipboardData:fail' }),
    }

    const result = await writeClipboard('x')

    expect(result.ok).toBe(false)
    expect(result.platform).toBe('wechat')
    expect(result.error?.message).toBe('setClipboardData:fail')
  })

  it('reports failure when the host API throws', async () => {
    g.wx = { setClipboardData: () => { throw new Error('boom') } }

    const result = await writeClipboard('x')

    expect(result.ok).toBe(false)
    expect(result.error?.message).toBe('boom')
  })

  it('returns ok=false in an unknown environment', async () => {
    const result = await writeClipboard('x')

    expect(result.ok).toBe(false)
    expect(result.platform).toBe('unknown')
    expect(result.method).toBeNull()
  })
})

describe('web write', () => {
  it('uses navigator.clipboard.writeText when it resolves', async () => {
    g.window = {}
    const writeText = vi.fn(() => Promise.resolve())
    defineNavigator({ clipboard: { writeText } })

    const result = await writeClipboard('web 口令')

    expect(writeText).toHaveBeenCalledWith('web 口令')
    expect(result).toEqual({ ok: true, platform: 'web', method: 'clipboard-api' })
  })

  it('falls back to execCommand when the clipboard API rejects', async () => {
    g.window = {}
    const writeText = vi.fn(() => Promise.reject(new Error('NotAllowedError')))
    defineNavigator({ clipboard: { writeText } })

    const removed = vi.fn()
    const textarea = {
      value: '',
      style: {},
      setAttribute: vi.fn(),
      focus: vi.fn(),
      select: vi.fn(),
      setSelectionRange: vi.fn(),
      remove: removed,
    }
    const execCommand = vi.fn(() => true)
    g.document = {
      body: { appendChild: vi.fn() },
      createElement: () => textarea,
      getSelection: () => null,
      execCommand,
    }

    const result = await writeClipboard('fallback text')

    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(textarea.value).toBe('fallback text')
    expect(removed).toHaveBeenCalled()
    expect(result).toEqual({ ok: true, platform: 'web', method: 'exec-command' })
  })

  it('returns ok=false when every web channel fails', async () => {
    g.window = {}
    defineNavigator({ clipboard: { writeText: vi.fn(() => Promise.reject(new Error('denied'))) } })
    g.document = {
      body: { appendChild: vi.fn() },
      createElement: () => ({
        style: {},
        setAttribute: vi.fn(),
        focus: vi.fn(),
        select: vi.fn(),
        setSelectionRange: vi.fn(),
        remove: vi.fn(),
      }),
      getSelection: () => null,
      execCommand: vi.fn(() => false),
    }

    const result = await writeClipboard('x')

    expect(result.ok).toBe(false)
    expect(result.platform).toBe('web')
    expect(result.error).toBeInstanceOf(Error)
  })
})
