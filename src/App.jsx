import { useEffect, useRef, useState } from 'react'
import CategoryTabs from './components/CategoryTabs'
import ItemGrid from './components/ItemGrid'
import Cart from './components/Cart'
import SuccessScreen from './components/SuccessScreen'
import { useCart } from './hooks/useCart'
import { ITEMS } from './data/items'

// 개발 화면(vite dev)에서는 실제 주문이 나가지 않게 주소를 비운다. 빌드본은 DEV=false 라 늘 아래 주소 그대로 · 시험(MODE=test)은 fetch 를 가짜로 바꿔 쓴다
const WEBHOOK_URL = import.meta.env.DEV && import.meta.env.MODE !== 'test' ? '' : 'https://k-family-pied.vercel.app/api/homestock-order'
const warnNotSent = () => console.warn('시험 화면 — 전송 안 함')
const PENDING_ORDER_KEY = 'homestock.pending-order.v1'
const REQUEST_TIMEOUT_MS = 25_000

function loadPendingOrder() {
  try {
    const value = JSON.parse(localStorage.getItem(PENDING_ORDER_KEY) || 'null')
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value?.requestId || '') && Array.isArray(value?.items) && value.items.length && Number.isInteger(value?.totalItems) ? value : null
  } catch {
    return null
  }
}

function newRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  if (!crypto.getRandomValues) throw new Error('secure UUID unavailable')
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return [...bytes].map((b, i) => `${b.toString(16).padStart(2, '0')}${[3, 5, 7, 9].includes(i) ? '-' : ''}`).join('')
}

const catalogById = Object.values(ITEMS).flat().reduce((result, item) => ({ ...result, [item.id]: item }), {})
const presentItems = (items) => items.map((item) => ({ ...catalogById[item.id], ...item, photo: catalogById[item.id]?.photo }))

export default function App() {
  const [activeCategory, setActiveCategory] = useState('laundry')
  const [pendingOrder, setPendingOrder] = useState(loadPendingOrder)
  const [view, setView] = useState(() => loadPendingOrder() ? 'cart' : 'main') // main | cart | success
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const inFlight = useRef(false)
  const successTimer = useRef()
  const { add, subtract, remove, clear, getQty, isSelected, totalItems, uniqueCount, getSelectedItems } = useCart()

  useEffect(() => () => clearTimeout(successTimer.current), [])

  const handleSubmit = async () => {
    if (submitting || inFlight.current || pendingOrder) return
    if (!WEBHOOK_URL) return warnNotSent()
    const items = getSelectedItems()
    if (!items.length) return
    let requestId
    try { requestId = newRequestId() } catch {
      setSubmitError('เบราว์เซอร์นี้ไม่รองรับการส่งรายการอย่างปลอดภัย')
      setView('cart')
      return
    }
    const order = {
      requestId,
      timestamp: new Date().toISOString(),
      items: items.map((i) => ({ id: i.id, name: i.name, name_ko: i.name_ko, qty: i.qty, store: i.store, orderer: i.orderer })),
      totalItems: items.reduce((sum, i) => sum + i.qty, 0),
    }
    try { localStorage.setItem(PENDING_ORDER_KEY, JSON.stringify(order)) } catch {
      setSubmitError('บันทึกรายการเพื่อส่งซ้ำไม่ได้ กรุณาตรวจสอบพื้นที่จัดเก็บของเบราว์เซอร์')
      setView('cart')
      return
    }
    setPendingOrder(order)
    await submitOrder(order)
  }

  const submitOrder = async (order = pendingOrder) => {
    if (submitting || inFlight.current || !order) return
    if (!WEBHOOK_URL) return warnNotSent()
    inFlight.current = true
    setSubmitting(true)
    setSubmitError('')
    const abort = new AbortController()
    const timeout = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS)
    try {
      const response = await fetch(WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': order.requestId },
          signal: abort.signal,
          body: JSON.stringify(order),
      })
      let confirmation
      try { confirmation = await response.json() } catch { confirmation = null }
      if (!response.ok || confirmation?.ok !== true || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(confirmation?.pageId || '')) {
        throw new Error(typeof confirmation?.error === 'string' && confirmation.error.endsWith('RECONCILIATION_REQUIRED') ? 'reconciliation' : 'unconfirmed')
      }
      try { localStorage.removeItem(PENDING_ORDER_KEY) } catch { /* server confirmation remains authoritative */ }
      setPendingOrder(null)
      clear()
      setView('success')
      successTimer.current = setTimeout(() => setView('main'), 3000)
    } catch (error) {
      // Preserve this exact payload/key; a timeout may have reached the server.
      setSubmitError(error?.message === 'secure UUID unavailable' ? 'เบราว์เซอร์นี้ไม่รองรับการส่งรายการอย่างปลอดภัย' : error?.message === 'reconciliation' ? 'รายการนี้กำลังรอตรวจสอบ กรุณาติดต่อผู้ดูแลระบบ โดยรายการเดิมยังถูกเก็บไว้' : 'ยังยืนยันรายการไม่ได้ กรุณาลองส่งซ้ำด้วยรายการเดิม')
    } finally {
      clearTimeout(timeout)
      inFlight.current = false
      setSubmitting(false)
    }
  }

  if (view === 'success') return <SuccessScreen />

  if (view === 'cart') {
    return (
      <Cart
        items={presentItems(pendingOrder?.items || getSelectedItems())}
        onAdd={add}
        onSubtract={subtract}
        onRemove={remove}
        onSubmit={pendingOrder ? () => submitOrder() : handleSubmit}
        onBack={() => !pendingOrder && setView('main')}
        submitting={submitting}
        locked={Boolean(pendingOrder)}
        error={submitError}
      />
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="max-w-[430px] mx-auto min-h-screen bg-cream relative">
        {/* Header */}
        <div className="bg-brown-800 text-cream px-6 pt-12 pb-5">
          <div className="text-2xl font-bold tracking-tight">สั่งของใช้ในบ้าน</div>
          <div className="text-sm text-brown-200 mt-1">เลือกของที่หมด แล้วกดส่ง</div>
        </div>

        <CategoryTabs active={activeCategory} onChange={setActiveCategory} />
        <ItemGrid
          category={activeCategory}
          isSelected={isSelected}
          getQty={getQty}
          onAdd={add}
          onSubtract={subtract}
        />

        {/* Floating Cart Button */}
        {uniqueCount > 0 && (
          <div className="fixed bottom-0 left-0 right-0 z-20 pointer-events-none">
            <div className="max-w-[430px] mx-auto p-4 pointer-events-auto">
              <button
                onClick={() => setView('cart')}
                className="w-full py-4 rounded-2xl border-none bg-brown-800 text-cream text-lg font-semibold cursor-pointer flex items-center justify-center gap-3 shadow-[0_4px_24px_rgba(62,39,35,0.3)] active:scale-[0.98] transition-transform"
              >
                <span className="text-xl">ดูรายการ</span>
                <span className="bg-accent text-brown-800 text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center">{totalItems}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
