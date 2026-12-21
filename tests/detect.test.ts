import { afterEach, describe, expect, it } from 'vitest'
import { detectPlatform, isSupported } from '../src/detect.ts'

const g = globalThis as unknown as Record<string, unknown>
const MINI = ['wx', 'my', 'tt', 'swan', 'jd', 'ks', 'qq']

afterEach(() => {
  for (const key of [...MINI, 'window', 'document']) delete g[key]
})

describe('detectPlatform', () => {
  it('returns unknown in a bare node environment', () => {
    expect(detectPlatform()).toBe('unknown')
  })

  it('detects the wechat mini-program host', () => {
    g.wx = { setClipboardData: () => {} }
    expect(detectPlatform()).toBe('wechat')
  })

  it('detects the alipay mini-program host', () => {
    g.my = { setClipboard: () => {} }
    expect(detectPlatform()).toBe('alipay')
  })

  it.each([
    ['tt', 'douyin'],
    ['swan', 'baidu'],
    ['jd', 'jd'],
    ['ks', 'kuaishou'],
    ['qq', 'qq'],
  ])('detects %s as %s', (globalName, platform) => {
    g[globalName] = { setClipboardData: () => {} }
    expect(detectPlatform()).toBe(platform)
  })

  it('falls back to web when window or document exists', () => {
    g.window = {}
    expect(detectPlatform()).toBe('web')
    delete g.window
    g.document = {}
    expect(detectPlatform()).toBe('web')
  })

  it('prefers a mini-program host over the web check', () => {
    g.window = {}
    g.wx = { setClipboardData: () => {} }
    expect(detectPlatform()).toBe('wechat')
  })
})

describe('isSupported', () => {
  it('is false for unknown environments', () => {
    expect(isSupported()).toBe(false)
  })

  it('is true for a mini-program host', () => {
    g.wx = { setClipboardData: () => {} }
    expect(isSupported()).toBe(true)
  })

  it('is true for web when document is available', () => {
    g.window = {}
    g.document = {}
    expect(isSupported()).toBe(true)
  })
})
