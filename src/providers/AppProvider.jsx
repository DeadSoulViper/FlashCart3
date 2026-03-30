import { createContext, startTransition, useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { demoCartItems, demoNotifications, demoOrders, demoSession, demoWallet } from '../data/demo'
import { LEGACY_SCANNER_SAMPLE_ID_MAP, SCANNER_SAMPLE_PRODUCTS } from '../data/scannerSamples'
import {
  buildAchievements,
  buildAnalytics,
  buildExpenseInsights,
  buildHeatmapSummary,
  buildLocationMetadata,
  buildRestockReminders,
  buildStoreNavigation,
  buildSuggestions,
  buildTheftCheck,
  getFavoriteProducts,
  getProductSavings,
  getQuantitySafeStock,
  groupCartItemsByCategory,
  mergeOfflineCart,
  normalizeBarcode,
  parseReceiptText,
  toNumber,
} from '../lib/advanced'
import { DEMO_PRODUCTS, RAZORPAY_KEY_ID, SESSION_STATUS, isRazorpayConfigured } from '../lib/config'
import { loadRazorpayScript } from '../lib/razorpay'
import { isSupabaseConfigured, supabase, supabaseAnonKey, supabaseUrl } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'

export const AppContext = createContext(null)

const SCAN_HISTORY_LIMIT = 25
const RECEIPT_HISTORY_LIMIT = 8
const HEATMAP_EVENT_LIMIT = 120
const OFFLINE_CART_LIMIT = 50

function mapCartItems(rows = []) {
  return rows.map((item) => ({
    ...item,
    products: item.products || {},
  }))
}

function getBudgetStorageKey(userId) {
  return `flashcart-budget-${userId || 'guest'}`
}

function getScanHistoryStorageKey(userId) {
  return `flashcart-scan-history-${userId || 'guest'}`
}

function getOfflineCartStorageKey(userId) {
  return `flashcart-offline-cart-${userId || 'guest'}`
}

function getMoodStorageKey(userId) {
  return `flashcart-shopping-mood-${userId || 'guest'}`
}

function appendUniqueById(items = []) {
  const seen = new Set()
  return items.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

function mergeScannerSampleProducts(items = []) {
  const seenBarcodes = new Set(items.map((item) => normalizeBarcode(item?.barcode)))
  return [
    ...items,
    ...SCANNER_SAMPLE_PRODUCTS.filter((sample) => !seenBarcodes.has(normalizeBarcode(sample.barcode))),
  ]
}

function isBuiltinScannerSampleProduct(product) {
  return Boolean(product?.metadata?.builtin_sample)
}

function isSyncableOfflineItem(item, remoteIds = []) {
  if (!item) return false
  if (!isBuiltinScannerSampleProduct(item.products)) return true
  return remoteIds.includes(item.product_id)
}

function migrateLegacyScannerSampleItem(item) {
  if (!item || typeof item !== 'object') return item
  const nextProductId = LEGACY_SCANNER_SAMPLE_ID_MAP[item.product_id] || item.product_id
  const nextProduct =
    item.products && LEGACY_SCANNER_SAMPLE_ID_MAP[item.products.id]
      ? SCANNER_SAMPLE_PRODUCTS.find((sample) => sample.id === LEGACY_SCANNER_SAMPLE_ID_MAP[item.products.id]) || item.products
      : item.products

  if (nextProductId === item.product_id && nextProduct === item.products) {
    return item
  }

  return {
    ...item,
    id: String(item.id || '').startsWith('offline-') && LEGACY_SCANNER_SAMPLE_ID_MAP[item.product_id]
      ? `offline-${nextProductId}`
      : item.id,
    product_id: nextProductId,
    products: nextProduct,
  }
}

async function getInvokeErrorMessage(error, fallbackMessage) {
  if (!error) return fallbackMessage
  if (error?.message && !String(error.message).includes('non-2xx status code')) {
    return error.message
  }

  try {
    const response = error?.context
    if (response?.json) {
      const payload = await response.json()
      if (payload?.error) return payload.error
      if (payload?.message) return payload.message
    }
  } catch {
    // Ignore parsing failures and fall back to the generic message.
  }

  return error?.message || fallbackMessage
}

async function invokeFunctionWithFreshJwt(functionName, payload, fallbackMessage = 'Unable to contact the secure function') {
  if (!supabase) {
    throw new Error(fallbackMessage)
  }

  async function getFreshSession(forceRefresh = false) {
    let {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) throw sessionError

    const expiresSoon = !session?.expires_at || session.expires_at * 1000 <= Date.now() + 60_000
    if (forceRefresh || expiresSoon) {
      const refreshResult = await supabase.auth.refreshSession()
      if (refreshResult.error) throw refreshResult.error
      session = refreshResult.data.session
    }

    if (!session?.access_token) {
      throw new Error('Your login session expired. Please sign in again and retry the payment.')
    }

    const userCheck = await supabase.auth.getUser(session.access_token)
    if (userCheck.error || !userCheck.data.user) {
      throw new Error('Your login session is no longer valid. Please sign in again and retry the payment.')
    }

    return session
  }

  async function invokeWithSession(session) {
    const response = await fetch(`${supabaseUrl}/functions/v1/${functionName}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    let responseBody = null
    try {
      responseBody = await response.json()
    } catch {
      responseBody = null
    }

    if (!response.ok) {
      return {
        data: null,
        error: {
          message: responseBody?.error || responseBody?.message || fallbackMessage,
          status: response.status,
        },
      }
    }

    return {
      data: responseBody,
      error: null,
    }
  }

  let session = await getFreshSession(false)
  let result = await invokeWithSession(session)

  if (result.error) {
    const initialMessage = await getInvokeErrorMessage(result.error, fallbackMessage)
    if (String(initialMessage).toLowerCase().includes('invalid jwt')) {
      session = await getFreshSession(true)
      result = await invokeWithSession(session)
    }
  }

  if (result.error) {
    const message = await getInvokeErrorMessage(result.error, fallbackMessage)
    if (String(message).toLowerCase().includes('invalid jwt')) {
      throw new Error('Your login session is invalid for this Supabase project. Please sign in again and retry the payment.')
    }
    throw new Error(message)
  }

  return result
}

async function fetchSharedSessionForUser(userId) {
  const { data, error } = await supabase
    .from('shopping_session_members')
    .select('session_id, shopping_sessions!inner(*)')
    .eq('user_id', userId)
    .eq('shopping_sessions.status', SESSION_STATUS.ACTIVE)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data?.shopping_sessions || null
}

export function AppProvider({ children }) {
  const { user, profile } = useAuth()
  const [products, setProducts] = useState(DEMO_PRODUCTS)
  const [remoteProductIds, setRemoteProductIds] = useState([])
  const [activeSession, setActiveSession] = useState(isSupabaseConfigured ? null : demoSession)
  const [serverCartItems, setServerCartItems] = useState(isSupabaseConfigured ? [] : demoCartItems)
  const [orders, setOrders] = useState(isSupabaseConfigured ? [] : demoOrders)
  const [wallet, setWallet] = useState(isSupabaseConfigured ? null : demoWallet)
  const [walletTransactions, setWalletTransactions] = useState([])
  const [notifications, setNotifications] = useState(isSupabaseConfigured ? [] : demoNotifications)
  const [adminUsers, setAdminUsers] = useState([])
  const [adminSessions, setAdminSessions] = useState([])
  const [adminWalletActivity, setAdminWalletActivity] = useState([])
  const [adminPaymentActivity, setAdminPaymentActivity] = useState([])
  const [sharedMembers, setSharedMembers] = useState([])
  const [rewardLedger, setRewardLedger] = useState([])
  const [subscriptions, setSubscriptions] = useState([])
  const [receiptScans, setReceiptScans] = useState([])
  const [heatmapEvents, setHeatmapEvents] = useState([])
  const [scanHistory, setScanHistory] = useState([])
  const [offlineCartItems, setOfflineCartItems] = useState([])
  const [exitScanHistory, setExitScanHistory] = useState([])
  const [budgetLimit, setBudgetLimitState] = useState(0)
  const [shoppingMood, setShoppingMoodState] = useState('balanced')
  const [faceVerification, setFaceVerification] = useState({ verified: false, at: null, method: null, stableFrames: 0 })
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false)
  const [loading, setLoading] = useState({
    boot: isSupabaseConfigured,
    products: false,
    cart: false,
    checkout: false,
    admin: false,
    sync: false,
  })

  const visibleCartItems = useMemo(() => mergeOfflineCart(mapCartItems(serverCartItems), offlineCartItems), [serverCartItems, offlineCartItems])

  const persistBudgetLimit = useCallback(
    (value) => {
      const numericValue = Math.max(0, toNumber(value))
      setBudgetLimitState(numericValue)
      localStorage.setItem(getBudgetStorageKey(user?.id), String(numericValue))
    },
    [user?.id],
  )

  const persistShoppingMood = useCallback(
    (value) => {
      const mood = value || 'balanced'
      setShoppingMoodState(mood)
      localStorage.setItem(getMoodStorageKey(user?.id), mood)
    },
    [user?.id],
  )

  const recordScanHistory = useCallback(
    (product, source = 'scanner') => {
      if (!product) return
      setScanHistory((current) => {
        const next = [
          {
            id: crypto.randomUUID(),
            productId: product.id,
            name: product.name,
            barcode: product.barcode,
            category: product.category,
            scannedAt: new Date().toISOString(),
            source,
          },
          ...current,
        ].slice(0, SCAN_HISTORY_LIMIT)
        localStorage.setItem(getScanHistoryStorageKey(user?.id), JSON.stringify(next))
        return next
      })
    },
    [user?.id],
  )

  const saveOfflineCart = useCallback(
    (items) => {
      const next = items.slice(0, OFFLINE_CART_LIMIT)
      setOfflineCartItems(next)
      localStorage.setItem(getOfflineCartStorageKey(user?.id), JSON.stringify(next))
    },
    [user?.id],
  )

  const pushNotification = useCallback(
    async ({ title, message, type = 'info', userId = user?.id }) => {
      if (!supabase || !userId) return
      await supabase.from('notifications').insert({ user_id: userId, title, message, type })
    },
    [user?.id],
  )

  const recordHeatmapEvent = useCallback(
    async (eventType, metadata = {}) => {
      const entry = {
        id: crypto.randomUUID(),
        user_id: user?.id || null,
        session_id: activeSession?.id || null,
        event_type: eventType,
        metadata,
        created_at: new Date().toISOString(),
      }
      setHeatmapEvents((current) => [entry, ...current].slice(0, HEATMAP_EVENT_LIMIT))
      if (supabase && user) {
        await supabase.from('heatmap_events').insert({
          user_id: user.id,
          session_id: activeSession?.id || null,
          event_type: eventType,
          metadata,
        })
      }
    },
    [activeSession?.id, user],
  )

  const fetchProducts = useCallback(async () => {
    if (!supabase) {
      setProducts(DEMO_PRODUCTS)
      setRemoteProductIds([])
      return
    }
    setLoading((current) => ({ ...current, products: true }))
    const { data, error } = await supabase.from('products').select('*').eq('is_active', true).order('created_at', { ascending: false })
    setLoading((current) => ({ ...current, products: false }))
    if (error) throw error
    setRemoteProductIds((data || []).map((product) => product.id))
    startTransition(() => setProducts(mergeScannerSampleProducts(data || [])))
  }, [])

  const fetchWallet = useCallback(async () => {
    if (!supabase || !user) return
    const [{ data: account, error: walletError }, { data: txns, error: txnError }, { data: rewards, error: rewardError }] = await Promise.all([
      supabase.from('wallet_accounts').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('wallet_transactions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
      supabase.from('reward_points_ledger').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
    ])
    if (walletError) throw walletError
    if (txnError) throw txnError
    if (rewardError) throw rewardError
    setWallet(account || { id: `wallet-${user.id}`, user_id: user.id, balance: 0 })
    setWalletTransactions(txns || [])
    setRewardLedger(rewards || [])
  }, [user])

  const fetchOrders = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error } = await supabase
      .from('shopping_sessions')
      .select('*, payment_transactions(*), cart_items(*, products(*))')
      .eq('user_id', user.id)
      .in('status', [SESSION_STATUS.PAID, SESSION_STATUS.VERIFIED])
      .order('updated_at', { ascending: false })
    if (error) throw error
    setOrders(data || [])
  }, [user])

  const fetchNotifications = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(8)
    if (error) throw error
    setNotifications(data || [])
  }, [user])

  const fetchSubscriptions = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error } = await supabase
      .from('subscriptions')
      .select('*, products(*)')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('next_due_at', { ascending: true })
    if (error) throw error
    setSubscriptions(data || [])
  }, [user])

  const fetchReceiptScans = useCallback(async () => {
    if (!supabase || !user) return
    const { data, error } = await supabase.from('receipt_scans').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(RECEIPT_HISTORY_LIMIT)
    if (error) throw error
    setReceiptScans(data || [])
  }, [user])

  const clearActiveCartState = useCallback(() => {
    setActiveSession(null)
    setServerCartItems([])
    setSharedMembers([])
    saveOfflineCart([])
  }, [saveOfflineCart])

  const fetchSessionMembers = useCallback(async (sessionId) => {
    if (!supabase || !sessionId) {
      setSharedMembers([])
      return
    }
    const { data, error } = await supabase
      .from('shopping_session_members')
      .select('*, profiles(full_name, phone, role)')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
    if (error) throw error
    setSharedMembers(data || [])
  }, [])

  const fetchActiveSession = useCallback(async () => {
    if (!supabase || !user) return null
    let session = null
    const ownSessionResult = await supabase
      .from('shopping_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', SESSION_STATUS.ACTIVE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (ownSessionResult.error) throw ownSessionResult.error
    session = ownSessionResult.data

    if (!session) {
      try {
        session = await fetchSharedSessionForUser(user.id)
      } catch {
        session = null
      }
    }

    setActiveSession(session)
    if (!session) {
      setServerCartItems([])
      setSharedMembers([])
      return null
    }

    const { data: items, error: itemsError } = await supabase
      .from('cart_items')
      .select('*, products(*)')
      .eq('session_id', session.id)
      .order('created_at', { ascending: true })
    if (itemsError) throw itemsError
    setServerCartItems(mapCartItems(items))
    await fetchSessionMembers(session.id)
    return session
  }, [fetchSessionMembers, user])

  const ensureActiveSession = useCallback(async () => {
    if (!supabase || !user) return demoSession
    const existing = await fetchActiveSession()
    if (existing) return existing
    const rpcResult = await supabase.rpc('create_active_shopping_session')
    if (rpcResult.error) {
      const { error } = await supabase.from('shopping_sessions').insert({ user_id: user.id, status: SESSION_STATUS.ACTIVE })
      if (error) throw error
    }
    const createdSession = await fetchActiveSession()
    if (!createdSession) {
      throw new Error('Shopping session was created but could not be restored. Re-run the Supabase schema and try again.')
    }
    return createdSession
  }, [fetchActiveSession, user])

  const syncOfflineQueue = useCallback(async () => {
    if (!supabase || !user || !offlineCartItems.length || isOffline) return
    const syncableOfflineItems = offlineCartItems.filter((item) => isSyncableOfflineItem(item, remoteProductIds))
    if (!syncableOfflineItems.length) return
    setLoading((current) => ({ ...current, sync: true }))
    try {
      const session = await ensureActiveSession()
      const { data: existingItems, error: existingError } = await supabase.from('cart_items').select('*, products(*)').eq('session_id', session.id)
      if (existingError) throw existingError

      for (const offlineItem of syncableOfflineItems) {
        const existing = (existingItems || []).find((item) => item.product_id === offlineItem.product_id)
        if (existing) {
          const { error } = await supabase.from('cart_items').update({ quantity: Number(existing.quantity || 0) + Number(offlineItem.quantity || 0) }).eq('id', existing.id)
          if (error) throw error
        } else {
          const { error } = await supabase.from('cart_items').insert({
            session_id: session.id,
            product_id: offlineItem.product_id,
            quantity: offlineItem.quantity,
            unit_price: offlineItem.unit_price,
          })
          if (error) throw error
        }
      }

      const preservedBuiltinSamples = offlineCartItems.filter(
        (item) => isBuiltinScannerSampleProduct(item.products) && !remoteProductIds.includes(item.product_id),
      )
      saveOfflineCart(preservedBuiltinSamples)
      await fetchActiveSession()
      toast.success('Offline cart synced successfully')
    } finally {
      setLoading((current) => ({ ...current, sync: false }))
    }
  }, [ensureActiveSession, fetchActiveSession, isOffline, offlineCartItems, remoteProductIds, saveOfflineCart, user])

  const addProductToCart = useCallback(
    async (product, source = 'catalog') => {
      if (!product) return false

      const isBuiltinSample = Boolean(product?.metadata?.builtin_sample)
      const isBuiltinSampleLocalOnly = isBuiltinSample && !remoteProductIds.includes(product.id)

      if (isOffline || isBuiltinSampleLocalOnly) {
        const existing = visibleCartItems.find((item) => item.product_id === product.id)
        const nextQuantity = (existing?.quantity || 0) + 1
        if (nextQuantity > getQuantitySafeStock(product)) {
          toast.error(`Only ${product.stock} units are available right now`)
          return false
        }
        const existingOffline = offlineCartItems.find((item) => item.product_id === product.id)
        const nextOffline = existingOffline
          ? offlineCartItems.map((item) => (item.product_id === product.id ? { ...item, quantity: Number(item.quantity || 0) + 1 } : item))
          : appendUniqueById([
              {
                id: `offline-${product.id}`,
                product_id: product.id,
                quantity: 1,
                unit_price: product.price,
                products: product,
              },
              ...offlineCartItems,
            ])
        saveOfflineCart(nextOffline)
        recordScanHistory(product, isBuiltinSampleLocalOnly ? `${source}-builtin-sample` : `${source}-offline`)
        toast.success(
          isBuiltinSampleLocalOnly
            ? `${product.name} added to cart from built-in scanner samples`
            : `${product.name} saved offline and will sync automatically`,
        )
        return true
      }

      if (!supabase) {
        toast.success(`${product.name} added to your demo cart`)
        return true
      }
      if (product.stock <= 0) {
        toast.error('This product is out of stock')
        return false
      }
      setLoading((current) => ({ ...current, cart: true }))
      try {
        const session = await ensureActiveSession()
        const existing = visibleCartItems.find((item) => item.product_id === product.id)
        const nextQuantity = existing ? existing.quantity + 1 : 1
        if (nextQuantity > getQuantitySafeStock(product)) {
          toast.error(`Only ${product.stock} units are available right now`)
          return false
        }

        if (existing && !String(existing.id).startsWith('offline-')) {
          const { error } = await supabase.from('cart_items').update({ quantity: nextQuantity }).eq('id', existing.id)
          if (error) throw error
          toast.message(`You already added ${product.name}. Quantity increased to ${nextQuantity}.`)
        } else {
          const { error } = await supabase.from('cart_items').insert({
            session_id: session.id,
            product_id: product.id,
            quantity: 1,
            unit_price: product.price,
          })
          if (error) throw error
          toast.success(`${product.name} added to cart`)
        }

        recordScanHistory(product, source)
        await Promise.all([
          pushNotification({
            title: 'Cart updated',
            message: `${product.name} was added to your self-checkout session.`,
          }),
          recordHeatmapEvent('product_scan', {
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            zone: product.metadata?.zone || '',
            aisle: product.metadata?.aisle || '',
          }),
        ])
        await fetchActiveSession()
        return true
      } catch (error) {
        toast.error(error.message || 'Unable to add this product to the cart')
        throw error
      } finally {
        setLoading((current) => ({ ...current, cart: false }))
      }
    },
    [ensureActiveSession, fetchActiveSession, isOffline, offlineCartItems, pushNotification, recordHeatmapEvent, recordScanHistory, remoteProductIds, saveOfflineCart, visibleCartItems],
  )

  const addProductByBarcode = useCallback(
    async (barcode) => {
      const code = barcode.trim()
      const normalizedCode = normalizeBarcode(code)
      if (!code) return false

      const inMemoryMatch = products.find((item) => normalizeBarcode(item.barcode) === normalizedCode)
      if (inMemoryMatch) {
        return addProductToCart(inMemoryMatch, 'scanner')
      }

      if (!supabase) {
        toast.error('Barcode not found in demo catalog')
        return false
      }

      const { data, error } = await supabase.from('products').select('*').eq('is_active', true).limit(500)
      if (error) throw error
      const matchedProduct =
        (data || []).find((item) => normalizeBarcode(item.barcode) === normalizedCode) ||
        SCANNER_SAMPLE_PRODUCTS.find((item) => normalizeBarcode(item.barcode) === normalizedCode)
      if (!matchedProduct) {
        toast.error('No product found for that barcode')
        return false
      }
      return addProductToCart(matchedProduct, 'scanner')
    },
    [addProductToCart, products],
  )

  const removeCartItem = useCallback(
    async (itemId) => {
      const item = visibleCartItems.find((entry) => entry.id === itemId)
      if (String(itemId).startsWith('offline-')) {
        saveOfflineCart(offlineCartItems.filter((entry) => entry.id !== itemId))
        return
      }
      if (isOffline || !supabase) {
        toast.error('Removing synced items is unavailable while offline')
        return
      }
      const { error } = await supabase.from('cart_items').delete().eq('id', itemId)
      if (error) throw error
      if (item) {
        await pushNotification({
          title: 'Cart updated',
          message: `${item.products?.name || 'Item'} was removed from your cart.`,
        })
      }
      await fetchActiveSession()
    },
    [fetchActiveSession, isOffline, offlineCartItems, pushNotification, saveOfflineCart, visibleCartItems],
  )

  const updateCartQuantity = useCallback(
    async (itemId, quantity) => {
      const item = visibleCartItems.find((entry) => entry.id === itemId)
      if (!item) return
      if (quantity <= 0) {
        await removeCartItem(itemId)
        return
      }
      if (item?.products && quantity > getQuantitySafeStock(item.products)) {
        toast.error(`Only ${item.products.stock} units are available right now`)
        return
      }

      if (String(itemId).startsWith('offline-')) {
        saveOfflineCart(offlineCartItems.map((entry) => (entry.id === itemId ? { ...entry, quantity } : entry)))
        return
      }

      if (isOffline || !supabase) {
        toast.error('Quantity changes for synced items need an internet connection')
        return
      }
      const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', itemId)
      if (error) throw error
      await fetchActiveSession()
    },
    [fetchActiveSession, isOffline, offlineCartItems, removeCartItem, saveOfflineCart, visibleCartItems],
  )

  const topUpWallet = useCallback(
    async (amount) => {
      const numericAmount = Number(amount)
      if (!supabase || !user) return
      if (!numericAmount || numericAmount <= 0) throw new Error('Enter a valid top-up amount')
      const { error } = await supabase.rpc('top_up_wallet', {
        amount_in: numericAmount,
        reference_in: `TOPUP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      })
      if (error) throw error
      await fetchWallet()
      await pushNotification({
        title: 'Wallet topped up',
        message: `Your wallet received ${numericAmount.toFixed(2)} INR.`,
      })
      toast.success(`Wallet topped up with ${numericAmount.toFixed(2)} INR`)
    },
    [fetchWallet, pushNotification, user],
  )

  const generateInvoice = useCallback((order) => {
    if (!order) return
    const items = order.cart_items || []
    const popup = window.open('', '_blank', 'width=980,height=720')
    if (!popup) {
      toast.error('Allow popups to generate the invoice')
      return
    }
    popup.document.write(`
      <html>
        <head>
          <title>FlashCart Invoice</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            h1, h2 { margin: 0 0 12px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th, td { border-bottom: 1px solid #e2e8f0; padding: 12px 8px; text-align: left; }
            .meta { margin-top: 20px; color: #475569; }
            .total { margin-top: 24px; font-size: 20px; font-weight: 700; }
          </style>
        </head>
        <body>
          <h1>FlashCart Invoice</h1>
          <p class="meta">Session: ${order.id}</p>
          <p class="meta">Date: ${new Date(order.checked_out_at || order.updated_at || Date.now()).toLocaleString('en-IN')}</p>
          <p class="meta">Payment: ${order.payment_transactions?.[0]?.payment_method || order.payment_provider || 'payment'}</p>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${items
                .map(
                  (item) => `
                <tr>
                  <td>${item.products?.name || 'Product'}</td>
                  <td>${item.quantity}</td>
                  <td>${Number(item.unit_price || 0).toFixed(2)}</td>
                  <td>${(Number(item.unit_price || 0) * Number(item.quantity || 0)).toFixed(2)}</td>
                </tr>`,
                )
                .join('')}
            </tbody>
          </table>
          <p class="total">Total paid: INR ${Number(order.total_amount || 0).toFixed(2)}</p>
        </body>
      </html>
    `)
    popup.document.close()
    popup.focus()
    popup.print()
  }, [])

  const resetFaceVerification = useCallback(() => {
    setFaceVerification({ verified: false, at: null, method: null, stableFrames: 0 })
  }, [])

  const completeFaceVerification = useCallback((details = {}) => {
    setFaceVerification({
      verified: true,
      at: new Date().toISOString(),
      method: details.method || 'live-face',
      stableFrames: Number(details.stableFrames || 0),
    })
    toast.success('Live face verification approved')
  }, [])

  const checkout = useCallback(
    async ({ paymentMethod, requireFaceVerification = false }) => {
      if (!activeSession) throw new Error('Your cart is empty')
      if (requireFaceVerification && !faceVerification.verified) {
        throw new Error('Complete face verification before paying')
      }
      if (!supabase) {
        toast.success('Demo checkout completed')
        return
      }

      const checkoutItemCount = visibleCartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0)

      if (paymentMethod === 'razorpay') {
        if (!isRazorpayConfigured) {
          throw new Error('Add VITE_RAZORPAY_KEY_ID to your .env file to enable Razorpay checkout')
        }

        setLoading((current) => ({ ...current, checkout: true }))
        try {
          await loadRazorpayScript()
          const { data } = await invokeFunctionWithFreshJwt(
            'razorpay-checkout',
            {
              action: 'create-order',
              sessionId: activeSession.id,
            },
            'Unable to create the Razorpay order',
          )

          return await new Promise((resolve, reject) => {
            const razorpay = new window.Razorpay({
              key: data.keyId || RAZORPAY_KEY_ID,
              amount: data.amount,
              currency: data.currency,
              name: 'FlashCart',
              description: `FlashCart session ${activeSession.id}`,
              order_id: data.orderId,
              image: `${window.location.origin}/favicon.ico`,
              prefill: {
                name: data.prefill?.name,
                email: data.prefill?.email,
                contact: data.prefill?.contact,
              },
              notes: {
                session_id: activeSession.id,
                item_count: String(checkoutItemCount),
              },
              theme: { color: '#22d3ee' },
              config: {
                display: {
                  language: 'en',
                },
              },
              modal: {
                backdropclose: false,
                escape: true,
                handleback: true,
                ondismiss: () => {
                  setLoading((current) => ({ ...current, checkout: false }))
                  toast.message('Razorpay checkout closed')
                  resolve(null)
                },
              },
              handler: async (response) => {
                try {
                  const verification = await invokeFunctionWithFreshJwt(
                    'razorpay-checkout',
                    {
                      action: 'verify-payment',
                      sessionId: activeSession.id,
                      razorpayOrderId: response.razorpay_order_id,
                      razorpayPaymentId: response.razorpay_payment_id,
                      razorpaySignature: response.razorpay_signature,
                    },
                    'Unable to verify the Razorpay payment',
                  )
                  clearActiveCartState()
                  resetFaceVerification()
                  await Promise.all([fetchActiveSession(), fetchOrders(), fetchWallet(), fetchNotifications(), fetchSubscriptions()])
                  toast.success('Razorpay payment verified successfully')
                  resolve(verification.data)
                } catch (verificationError) {
                  reject(verificationError)
                } finally {
                  setLoading((current) => ({ ...current, checkout: false }))
                }
              },
            })

            razorpay.on('payment.failed', (response) => {
              setLoading((current) => ({ ...current, checkout: false }))
              reject(new Error(response.error?.description || 'Payment failed'))
            })

            razorpay.open()
          })
        } catch (error) {
          setLoading((current) => ({ ...current, checkout: false }))
          throw error
        }
      }

      setLoading((current) => ({ ...current, checkout: true }))
      try {
        const { data, error } = await supabase.rpc('process_flashcart_checkout', {
          session_id_in: activeSession.id,
          payment_method_in: paymentMethod,
          payment_reference_in: null,
        })
        if (error) throw error
        clearActiveCartState()
        resetFaceVerification()
        await Promise.all([fetchActiveSession(), fetchOrders(), fetchWallet(), fetchNotifications(), fetchSubscriptions()])
        toast.success(data?.message || 'Payment completed')
        return data
      } finally {
        setLoading((current) => ({ ...current, checkout: false }))
      }
    },
    [activeSession, clearActiveCartState, faceVerification.verified, fetchActiveSession, fetchNotifications, fetchOrders, fetchSubscriptions, fetchWallet, resetFaceVerification, visibleCartItems],
  )

  const verifySession = useCallback(
    async (sessionCode, exitScans = []) => {
      if (!supabase) return null
      const { data, error } = await supabase.rpc('verify_paid_session', { session_lookup_in: sessionCode })
      if (error) throw error

      const { data: sessionDetails, error: sessionError } = await supabase
        .from('shopping_sessions')
        .select('*, payment_transactions(*), cart_items(*, products(*))')
        .eq('id', data.session_id)
        .maybeSingle()
      if (sessionError) throw sessionError

      const theftCheck = buildTheftCheck(sessionDetails?.cart_items || [], exitScans)

      if (exitScans.length) {
        await supabase.from('exit_verification_logs').insert({
          session_id: data.session_id,
          staff_id: user?.id,
          scanned_items: exitScans,
          mismatch_count: theftCheck.mismatches.length,
          notes: theftCheck.clean ? 'No mismatch detected' : 'Mismatch detected during exit scan',
        })
      }

      toast.success('Session verified for exit gate')
      return {
        ...data,
        items: sessionDetails?.cart_items || [],
        payment_method: sessionDetails?.payment_transactions?.[0]?.payment_method || sessionDetails?.payment_provider,
        flaggedMismatch: !theftCheck.clean,
        scannedCount: theftCheck.scannedCount,
        expectedCount: theftCheck.expectedCount,
        theftCheck,
      }
    },
    [user?.id],
  )

  const saveProduct = useCallback(async (productForm, imageFile) => {
    if (!supabase || !user) return
    let imageUrl = productForm.image_url || null
    if (imageFile) {
      const filePath = `${user.id}/${Date.now()}-${imageFile.name}`.replace(/\s+/g, '-')
      const { error: uploadError } = await supabase.storage.from('product-images').upload(filePath, imageFile, { upsert: true })
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('product-images').getPublicUrl(filePath)
      imageUrl = data.publicUrl
    }
    const metadata = buildLocationMetadata(productForm)
    const payload = {
      image_url: imageUrl,
      name: productForm.name,
      description: productForm.description,
      barcode: productForm.barcode,
      category: productForm.category,
      created_by: user.id,
      stock: Number(productForm.stock),
      price: Number(productForm.price),
      metadata,
      is_active: true,
    }
    const query = productForm.id ? supabase.from('products').update(payload).eq('id', productForm.id) : supabase.from('products').insert(payload)
    const { error } = await query
    if (error) throw error
    await fetchProducts()
    toast.success(productForm.id ? 'Product updated' : 'Product created')
  }, [fetchProducts, user])

  const deleteProduct = useCallback(async (productId) => {
    if (!supabase) return
    const { error } = await supabase.from('products').update({ is_active: false }).eq('id', productId)
    if (error) throw error
    await fetchProducts()
    toast.success('Product archived')
  }, [fetchProducts])

  const fetchAdminData = useCallback(async () => {
    if (!supabase || !profile || profile.role !== 'admin') return
    setLoading((current) => ({ ...current, admin: true }))
    const [usersResult, productsResult, ordersResult, sessionsResult, walletActivityResult, paymentActivityResult, heatmapResult] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('shopping_sessions').select('*, cart_items(*, products(*)), payment_transactions(*)').in('status', [SESSION_STATUS.PAID, SESSION_STATUS.VERIFIED]).order('updated_at', { ascending: false }),
      supabase
        .from('shopping_sessions')
        .select('*, profiles!shopping_sessions_user_id_fkey(full_name, phone, role), payment_transactions(*), cart_items(*, products(*)), verifier:profiles!shopping_sessions_verified_by_fkey(full_name, role)')
        .order('updated_at', { ascending: false }),
      supabase.from('wallet_transactions').select('*, profiles!wallet_transactions_user_id_fkey(full_name, role), wallet_accounts(balance)').order('created_at', { ascending: false }).limit(100),
      supabase.from('payment_transactions').select('*, profiles!payment_transactions_user_id_fkey(full_name, role), shopping_sessions(status, checked_out_at, verified_at)').order('created_at', { ascending: false }).limit(100),
      supabase.from('heatmap_events').select('*').order('created_at', { ascending: false }).limit(200),
    ])
    setLoading((current) => ({ ...current, admin: false }))
    if (usersResult.error) throw usersResult.error
    if (productsResult.error) throw productsResult.error
    if (ordersResult.error) throw ordersResult.error
    if (sessionsResult.error) throw sessionsResult.error
    if (walletActivityResult.error) throw walletActivityResult.error
    if (paymentActivityResult.error) throw paymentActivityResult.error
    if (heatmapResult.error) throw heatmapResult.error
    setAdminUsers(usersResult.data || [])
    setRemoteProductIds((productsResult.data || []).map((product) => product.id))
    setProducts(mergeScannerSampleProducts(productsResult.data || []))
    setOrders(ordersResult.data || [])
    setAdminSessions(sessionsResult.data || [])
    setAdminWalletActivity(walletActivityResult.data || [])
    setAdminPaymentActivity(paymentActivityResult.data || [])
    setHeatmapEvents(heatmapResult.data || [])
  }, [profile])

  const updateUserAccess = useCallback(async ({ userId, role, isBlocked }) => {
    if (!supabase || !profile || profile.role !== 'admin') return
    const payload = {}
    if (role) payload.role = role
    if (typeof isBlocked === 'boolean') {
      payload.is_blocked = isBlocked
      payload.blocked_at = isBlocked ? new Date().toISOString() : null
      payload.blocked_by = isBlocked ? user?.id || null : null
    }
    const { error } = await supabase.from('profiles').update(payload).eq('id', userId)
    if (error) throw error
    await fetchAdminData()
    toast.success('User access updated')
  }, [fetchAdminData, profile, user?.id])

  const exportAdminCsv = useCallback((rows, filename) => {
    if (!rows?.length) {
      toast.error('No data available to export')
      return
    }
    const headers = Object.keys(rows[0])
    const csv = [
      headers.join(','),
      ...rows.map((row) =>
        headers
          .map((header) => {
            const value = row[header]
            const normalized = typeof value === 'object' ? JSON.stringify(value) : String(value ?? '')
            return `"${normalized.replace(/"/g, '""')}"`
          })
          .join(','),
      ),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }, [])

  const markNotificationRead = useCallback(async (id) => {
    if (!supabase) return
    const { error } = await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id)
    if (error) throw error
    await fetchNotifications()
  }, [fetchNotifications])

  const joinSharedSession = useCallback(async (sessionCode) => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('join_shared_session', { session_lookup_in: sessionCode })
    if (error) throw error
    await fetchActiveSession()
    await pushNotification({
      title: 'Group shopping enabled',
      message: 'You joined a shared FlashCart session successfully.',
    })
    return data
  }, [fetchActiveSession, pushNotification])

  const saveSubscription = useCallback(async (product, cadenceDays = 14) => {
    if (!supabase || !user || !product?.id) return
    const nextDue = new Date(Date.now() + cadenceDays * 24 * 60 * 60 * 1000).toISOString()
    const { error } = await supabase.from('subscriptions').upsert({
      user_id: user.id,
      product_id: product.id,
      cadence_days: cadenceDays,
      is_active: true,
      next_due_at: nextDue,
    })
    if (error) throw error
    await fetchSubscriptions()
    toast.success(`${product.name} added to recurring shopping`)
  }, [fetchSubscriptions, user])

  const cancelSubscription = useCallback(async (subscriptionId) => {
    if (!supabase) return
    const { error } = await supabase.from('subscriptions').update({ is_active: false }).eq('id', subscriptionId)
    if (error) throw error
    await fetchSubscriptions()
    toast.success('Subscription paused')
  }, [fetchSubscriptions])

  const scanReceiptText = useCallback(async (text) => {
    const parsed = parseReceiptText(text, products)
    const record = {
      id: crypto.randomUUID(),
      source_text: text,
      parsed_items: parsed,
      created_at: new Date().toISOString(),
    }
    setReceiptScans((current) => [record, ...current].slice(0, RECEIPT_HISTORY_LIMIT))
    if (supabase && user) {
      const { error } = await supabase.from('receipt_scans').insert({
        user_id: user.id,
        source_text: text,
        parsed_items: parsed,
      })
      if (error) throw error
    }
    if (!parsed.length) {
      toast.error('No recognizable receipt lines were found')
    } else {
      toast.success(`Receipt converted into ${parsed.length} digital line items`)
    }
    return parsed
  }, [products, user])

  const addExitScan = useCallback(async (barcode) => {
    const normalized = normalizeBarcode(barcode)
    const product = products.find((item) => normalizeBarcode(item.barcode) === normalized)
    const entry = {
      id: crypto.randomUUID(),
      barcode,
      productId: product?.id || null,
      productName: product?.name || 'Unknown item',
      scannedAt: new Date().toISOString(),
    }
    setExitScanHistory((current) => [entry, ...current])
    return entry
  }, [products])

  const clearExitScans = useCallback(() => {
    setExitScanHistory([])
  }, [])

  useEffect(() => {
    setBudgetLimitState(toNumber(localStorage.getItem(getBudgetStorageKey(user?.id))))
    try {
      const rawHistory = localStorage.getItem(getScanHistoryStorageKey(user?.id))
      const rawOffline = localStorage.getItem(getOfflineCartStorageKey(user?.id))
      setScanHistory(rawHistory ? JSON.parse(rawHistory) : [])
      const parsedOffline = rawOffline ? JSON.parse(rawOffline).map(migrateLegacyScannerSampleItem) : []
      setOfflineCartItems(parsedOffline)
      localStorage.setItem(getOfflineCartStorageKey(user?.id), JSON.stringify(parsedOffline))
    } catch {
      setScanHistory([])
      setOfflineCartItems([])
    }
    setShoppingMoodState(localStorage.getItem(getMoodStorageKey(user?.id)) || 'balanced')
  }, [user?.id])

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    if (!user) {
      setActiveSession(null)
      setServerCartItems([])
      setOrders([])
      setWallet(null)
      setNotifications([])
      setSharedMembers([])
      setRewardLedger([])
      setSubscriptions([])
      setReceiptScans([])
      setLoading((current) => ({ ...current, boot: false }))
      return
    }

    let active = true

    Promise.all([fetchProducts(), fetchWallet(), fetchOrders(), fetchNotifications(), fetchActiveSession(), fetchSubscriptions(), fetchReceiptScans()])
      .catch((error) => toast.error(error.message || 'Unable to load workspace data'))
      .finally(() => {
        if (active) setLoading((current) => ({ ...current, boot: false }))
      })

    const channel = supabase
      .channel(`flashcart-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_sessions', filter: `user_id=eq.${user.id}` }, () => {
        fetchActiveSession().catch(() => {})
        fetchOrders().catch(() => {})
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wallet_transactions', filter: `user_id=eq.${user.id}` }, () => {
        fetchWallet().catch(() => {})
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
        fetchNotifications().catch(() => {})
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => {
        fetchProducts().catch(() => {})
      })
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [fetchActiveSession, fetchNotifications, fetchOrders, fetchProducts, fetchReceiptScans, fetchSubscriptions, fetchWallet, user])

  useEffect(() => {
    if (!isOffline && offlineCartItems.length && user) {
      syncOfflineQueue().catch((error) => toast.error(error.message || 'Offline sync failed'))
    }
  }, [isOffline, offlineCartItems.length, syncOfflineQueue, user])

  useEffect(() => {
    if (!activeSession?.id) return
    recordHeatmapEvent('page_active_session', {
      zone: activeSession?.status,
      aisle: 'workspace',
    }).catch(() => {})
  }, [activeSession?.id, activeSession?.status, recordHeatmapEvent])

  const totals = useMemo(() => {
    const totalAmount = visibleCartItems.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0), 0)
    const itemCount = visibleCartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
    const savingsAmount = visibleCartItems.reduce((sum, item) => sum + getProductSavings(item.products) * Number(item.quantity || 0), 0)
    return { totalAmount, itemCount, savingsAmount }
  }, [visibleCartItems])

  const groupedCartItems = useMemo(() => groupCartItemsByCategory(visibleCartItems), [visibleCartItems])
  const storeNavigation = useMemo(() => buildStoreNavigation(visibleCartItems), [visibleCartItems])
  const favoriteProducts = useMemo(() => getFavoriteProducts(orders), [orders])
  const recommendations = useMemo(() => buildSuggestions(products, visibleCartItems, orders, shoppingMood, profile), [products, visibleCartItems, orders, shoppingMood, profile])
  const analytics = useMemo(() => buildAnalytics(orders, heatmapEvents), [orders, heatmapEvents])
  const rewardPoints = useMemo(() => rewardLedger.reduce((sum, entry) => sum + Number(entry.points || 0), 0), [rewardLedger])
  const achievements = useMemo(() => buildAchievements(orders, rewardPoints, scanHistory), [orders, rewardPoints, scanHistory])
  const expenseInsights = useMemo(() => buildExpenseInsights(orders, totals, budgetLimit), [orders, totals, budgetLimit])
  const restockReminders = useMemo(() => buildRestockReminders(orders, subscriptions), [orders, subscriptions])
  const heatmapSummary = useMemo(() => buildHeatmapSummary(heatmapEvents), [heatmapEvents])

  const budgetInsights = useMemo(() => {
    const remaining = Math.max(budgetLimit - totals.totalAmount, 0)
    const usage = budgetLimit > 0 ? Math.min((totals.totalAmount / budgetLimit) * 100, 999) : 0
    return {
      budgetLimit,
      remaining,
      usage,
      nearLimit: budgetLimit > 0 && totals.totalAmount >= budgetLimit * 0.8 && totals.totalAmount < budgetLimit,
      overLimit: budgetLimit > 0 && totals.totalAmount > budgetLimit,
    }
  }, [budgetLimit, totals.totalAmount])

  const expressExitEligible = useMemo(() => totals.itemCount > 0 && totals.itemCount <= 5 && totals.totalAmount <= 1500, [totals.itemCount, totals.totalAmount])

  const smartAlerts = useMemo(() => {
    const alerts = []
    if (budgetInsights.overLimit) {
      alerts.push({ id: 'budget-over', tone: 'danger', title: 'Budget exceeded', message: 'Your cart total has crossed the budget you set.' })
    } else if (budgetInsights.nearLimit) {
      alerts.push({ id: 'budget-near', tone: 'warning', title: 'You are near your limit', message: 'Your total is close to the budget cap for this trip.' })
    }
    if (wallet && totals.totalAmount > Number(wallet.balance || 0)) {
      alerts.push({ id: 'wallet-low', tone: 'warning', title: 'Low wallet balance', message: 'Top up your wallet or choose Razorpay at checkout.' })
    }
    if (visibleCartItems.some((item) => Number(item.quantity || 0) >= getQuantitySafeStock(item.products) && getQuantitySafeStock(item.products) > 0)) {
      alerts.push({ id: 'stock-limit', tone: 'warning', title: 'Stock limit reached', message: 'One or more items in your cart have hit the live stock cap.' })
    }
    if (isOffline) {
      alerts.push({ id: 'offline-mode', tone: 'info', title: 'Offline mode active', message: 'Scans are being stored locally and will sync when internet returns.' })
    }
    if (expressExitEligible) {
      alerts.push({ id: 'express-exit', tone: 'info', title: 'Express exit available', message: 'Your cart qualifies for the fast verification lane.' })
    }
    return alerts
  }, [budgetInsights, expressExitEligible, isOffline, visibleCartItems, totals.totalAmount, wallet])

  const fraudAlerts = useMemo(() => {
    return adminSessions
      .map((session) => {
        const itemCount = Number(session.item_count || 0)
        const cartCount = (session.cart_items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)
        const ageHours = (Date.now() - new Date(session.created_at).getTime()) / 36e5
        if (session.status === 'PAID' && !session.verified_at && ageHours > 2) {
          return { id: `${session.id}-verification-delay`, severity: 'warning', title: 'Paid session waiting on verification', message: `Session ${session.id.slice(0, 8)} has been paid but not verified for over two hours.` }
        }
        if (itemCount !== cartCount) {
          return { id: `${session.id}-item-mismatch`, severity: 'danger', title: 'Cart total mismatch', message: `Session ${session.id.slice(0, 8)} has ${itemCount} items in summary but ${cartCount} items in cart rows.` }
        }
        if (session.status === 'ACTIVE' && Number(session.total_amount || 0) > 5000 && ageHours > 1) {
          return { id: `${session.id}-high-value-active`, severity: 'warning', title: 'High-value active basket', message: `Session ${session.id.slice(0, 8)} is still active with a high basket value.` }
        }
        return null
      })
      .filter(Boolean)
  }, [adminSessions])

  const value = useMemo(
    () => ({
      products,
      activeSession,
      cartItems: visibleCartItems,
      groupedCartItems,
      storeNavigation,
      orders,
      wallet,
      walletTransactions,
      notifications,
      adminUsers,
      adminSessions,
      adminWalletActivity,
      adminPaymentActivity,
      sharedMembers,
      rewardLedger,
      rewardPoints,
      subscriptions,
      receiptScans,
      heatmapEvents,
      heatmapSummary,
      scanHistory,
      exitScanHistory,
      shoppingMood,
      achievements,
      expenseInsights,
      restockReminders,
      budgetLimit,
      budgetInsights,
      smartAlerts,
      recommendations,
      favoriteProducts,
      analytics,
      fraudAlerts,
      expressExitEligible,
      isOffline,
      faceVerification,
      loading,
      totals,
      fetchProducts,
      fetchAdminData,
      updateUserAccess,
      exportAdminCsv,
      addProductToCart,
      addProductByBarcode,
      updateCartQuantity,
      removeCartItem,
      checkout,
      verifySession,
      topUpWallet,
      saveProduct,
      deleteProduct,
      markNotificationRead,
      generateInvoice,
      setBudgetLimit: persistBudgetLimit,
      setShoppingMood: persistShoppingMood,
      joinSharedSession,
      saveSubscription,
      cancelSubscription,
      scanReceiptText,
      addExitScan,
      clearExitScans,
      completeFaceVerification,
      resetFaceVerification,
      syncOfflineQueue,
      recordHeatmapEvent,
      isRazorpayConfigured,
    }),
    [
      products,
      activeSession,
      visibleCartItems,
      groupedCartItems,
      storeNavigation,
      orders,
      wallet,
      walletTransactions,
      notifications,
      adminUsers,
      adminSessions,
      adminWalletActivity,
      adminPaymentActivity,
      sharedMembers,
      rewardLedger,
      rewardPoints,
      subscriptions,
      receiptScans,
      heatmapEvents,
      heatmapSummary,
      scanHistory,
      exitScanHistory,
      shoppingMood,
      achievements,
      expenseInsights,
      restockReminders,
      budgetLimit,
      budgetInsights,
      smartAlerts,
      recommendations,
      favoriteProducts,
      analytics,
      fraudAlerts,
      expressExitEligible,
      isOffline,
      faceVerification,
      loading,
      totals,
      fetchProducts,
      fetchAdminData,
      updateUserAccess,
      exportAdminCsv,
      addProductToCart,
      addProductByBarcode,
      updateCartQuantity,
      removeCartItem,
      checkout,
      verifySession,
      topUpWallet,
      saveProduct,
      deleteProduct,
      markNotificationRead,
      generateInvoice,
      persistBudgetLimit,
      persistShoppingMood,
      joinSharedSession,
      saveSubscription,
      cancelSubscription,
      scanReceiptText,
      addExitScan,
      clearExitScans,
      completeFaceVerification,
      resetFaceVerification,
      syncOfflineQueue,
      recordHeatmapEvent,
      isRazorpayConfigured,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
