import { DEMO_PRODUCTS, SESSION_STATUS } from '../lib/config'

export const demoWallet = {
  id: 'demo-wallet',
  balance: 1500,
}

export const demoProfile = {
  full_name: 'Demo Shopper',
  phone: '+91 98765 43210',
  role: 'admin',
}

export const demoSession = {
  id: 'b9fda480-1dd1-4bf9-a759-2eb9f9beeb8d',
  status: SESSION_STATUS.ACTIVE,
  total_amount: 275,
  item_count: 3,
  qr_code_value: 'FLASHCART-DEMO-001',
}

export const demoCartItems = [
  {
    id: 'demo-cart-1',
    session_id: demoSession.id,
    product_id: DEMO_PRODUCTS[0].id,
    quantity: 1,
    unit_price: 180,
    products: DEMO_PRODUCTS[0],
  },
  {
    id: 'demo-cart-2',
    session_id: demoSession.id,
    product_id: DEMO_PRODUCTS[1].id,
    quantity: 1,
    unit_price: 95,
    products: DEMO_PRODUCTS[1],
  },
]

export const demoOrders = [
  {
    id: 'demo-order-1',
    status: SESSION_STATUS.VERIFIED,
    total_amount: 420,
    item_count: 4,
    checked_out_at: new Date(Date.now() - 86400000).toISOString(),
    payment_transactions: [{ payment_method: 'wallet', payment_reference: 'WALLET-DEMO-001' }],
  },
]

export const demoNotifications = [
  {
    id: 'demo-note-1',
    title: 'Checkout ready',
    message: 'Your active basket is synced and ready for payment.',
    type: 'info',
    created_at: new Date().toISOString(),
  },
]
