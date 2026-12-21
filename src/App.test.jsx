import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

// 빌드본과 같은 조건(DEV=false)으로 App 을 불러온다 — vitest 는 원래 DEV=true 라 발송이 막힌다. fetch 는 아래에서 늘 가짜다
vi.hoisted(() => vi.stubEnv('DEV', false))

const pendingKey = 'homestock.pending-order.v1'
const requestId = '123e4567-e89b-42d3-a456-426614174000'
const pageId = '11111111-1111-8111-8111-111111111111'
const response = (status, body, json = true) => ({ ok: status >= 200 && status < 300, status, json: json ? async () => body : async () => { throw new Error('invalid json') } })
const selectAndOpenCart = () => {
  fireEvent.click(screen.getByRole('button', { name: /ไฮเตอร์/ }))
  fireEvent.click(screen.getByRole('button', { name: /ดูรายการ/ }))
}

describe('HomeStock submission durability', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('unexpected destination'))))
    vi.stubGlobal('crypto', { randomUUID: vi.fn(() => requestId) })
  })
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it.each([
    ['network failure', () => Promise.reject(new Error('offline'))],
    ['HTTP 503', () => Promise.resolve(response(503, { ok: false }))],
    ['unconfirmed response', () => Promise.resolve(response(200, { ok: false, pageId: requestId }))],
    ['invalid JSON', () => Promise.resolve(response(200, null, false))],
    ['invalid page id', () => Promise.resolve(response(200, { ok: true, pageId: 'nope' }))],
  ])('keeps the exact pending payload after %s', async (_name, impl) => {
    fetch.mockImplementationOnce(impl)
    render(<App />)
    selectAndOpenCart()
    fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
    await screen.findByRole('alert')
    const pending = JSON.parse(localStorage.getItem(pendingKey))
    expect(pending.requestId).toBe(requestId)
    expect(pending.items[0]).toMatchObject({ id: 'laundry_01', qty: 1 })
  })

  it('retries the persisted payload with its original ID and clears only after confirmation', async () => {
    fetch.mockResolvedValueOnce(response(503, {})).mockResolvedValueOnce(response(200, { ok: true, pageId }))
    render(<App />); selectAndOpenCart()
    fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
    await screen.findByRole('alert')
    const first = JSON.parse(localStorage.getItem(pendingKey))
    fireEvent.click(screen.getByRole('button', { name: /ลองส่งอีกครั้ง/ }))
    await screen.findByText('ส่งแล้ว!')
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual(first)
    expect(fetch.mock.calls[1][1].headers['Idempotency-Key']).toBe(requestId)
    expect(localStorage.getItem(pendingKey)).toBeNull()
  })

  it('restores a pending order with catalog images and sends it unchanged after reload', async () => {
    const order = { requestId, timestamp: '2026-09-11T00:00:00.000Z', items: [{ id: 'laundry_01', name: 'ไฮเตอร์', name_ko: '하이타 표백제', qty: 2, store: 'Big C', orderer: 'Aeey' }], totalItems: 2 }
    localStorage.setItem(pendingKey, JSON.stringify(order))
    fetch.mockResolvedValue(response(200, { ok: true, pageId }))
    render(<App />)
    expect(screen.getByRole('img', { name: 'ไฮเตอร์' }).getAttribute('src')).toContain('images/laundry_01.jpg')
    fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
    await screen.findByText('ส่งแล้ว!')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual(order)
  })

  it('does not send when local persistence fails', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota') })
    render(<App />); selectAndOpenCart(); fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
    await screen.findByRole('alert')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('makes one request for synchronous double-clicks', async () => {
    let resolve
    fetch.mockImplementation(() => new Promise((done) => { resolve = done }))
    render(<App />); selectAndOpenCart()
    const send = screen.getByRole('button', { name: /ส่งรายการ/ })
    fireEvent.click(send); fireEvent.click(send)
    expect(fetch).toHaveBeenCalledTimes(1)
    resolve(response(200, { ok: true, pageId }))
    await screen.findByText('ส่งแล้ว!')
  })

  it('sends to the real order address in the built app', async () => {
    fetch.mockResolvedValue(response(200, { ok: true, pageId }))
    render(<App />); selectAndOpenCart()
    fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
    await screen.findByText('ส่งแล้ว!')
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['https://k-family-pied.vercel.app/api/homestock-order'])
  })

  it.each([
    ['a new order', false, 'development'],
    ['a restored pending order', true, 'development'],
    ['a new order (--mode test)', false, 'test'],
    ['a restored pending order (--mode production)', true, 'production'],
  ])('never sends %s from the dev screen and leaves storage untouched', async (_name, restored, mode) => {
    if (restored) localStorage.setItem(pendingKey, JSON.stringify({ requestId, items: [{ id: 'laundry_01', name: 'ไฮเตอร์', qty: 1 }], totalItems: 1 }))
    const before = localStorage.getItem(pendingKey)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubEnv('DEV', true); vi.stubEnv('MODE', mode); vi.resetModules()
    try {
      const { default: DevApp } = await import('./App')
      render(<DevApp />)
      if (!restored) selectAndOpenCart()
      fireEvent.click(screen.getByRole('button', { name: /ส่งรายการ/ }))
      await Promise.resolve()
      expect(warn).toHaveBeenCalledWith('시험 화면 — 전송 안 함')
      expect(fetch).not.toHaveBeenCalled()
      expect(localStorage.getItem(pendingKey)).toBe(before)
    } finally { vi.unstubAllEnvs(); vi.resetModules() }
  })
})
