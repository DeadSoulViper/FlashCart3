import { SCANNER_SAMPLE_PRODUCTS } from '../data/scannerSamples'

export const APP_NAME = 'FlashCart'
export const RAZORPAY_KEY_ID = import.meta.env.VITE_RAZORPAY_KEY_ID || ''
export const isRazorpayConfigured = Boolean(RAZORPAY_KEY_ID)

export const SESSION_STATUS = {
  ACTIVE: 'ACTIVE',
  PAID: 'PAID',
  VERIFIED: 'VERIFIED',
}

export const PAYMENT_METHODS = [
  {
    id: 'wallet',
    label: 'Flash Wallet',
    description: 'Instant checkout with wallet balance and transaction history.',
  },
  {
    id: 'razorpay',
    label: 'Razorpay Test Mode',
    description: 'Hosted Razorpay checkout with secure server-side signature verification.',
  },
]

export const CATEGORIES = ['Groceries', 'Beverages', 'Snacks', 'Electronics', 'Household', 'Personal Care']

export const DEMO_PRODUCTS = [
  {
    id: 'demo-1',
    name: 'Cold Brew Coffee',
    description: 'Single-origin cold brew with a smooth finish.',
    category: 'Beverages',
    barcode: '8901000000012',
    price: 180,
    stock: 24,
    image_url:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'demo-2',
    name: 'Protein Bar',
    description: 'Chocolate almond protein bar for quick energy.',
    category: 'Snacks',
    barcode: '8901000000013',
    price: 95,
    stock: 31,
    image_url:
      'https://images.unsplash.com/photo-1621939514649-280e2ee25f60?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'demo-3',
    name: 'Organic Bananas',
    description: 'Fresh produce sourced from local farms.',
    category: 'Groceries',
    barcode: '8901000000014',
    price: 60,
    stock: 52,
    image_url:
      'https://images.unsplash.com/photo-1574226516831-e1dff420e37f?auto=format&fit=crop&w=900&q=80',
  },
  ...SCANNER_SAMPLE_PRODUCTS,
]
