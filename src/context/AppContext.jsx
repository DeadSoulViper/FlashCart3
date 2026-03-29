import { createContext, useReducer, useCallback, useEffect } from 'react'
import walletService from '../services/walletService'
import sessionService from '../services/sessionService'
import { mockAPIService } from '../services/mockAPI'

export const AppContext = createContext()

const initialState = {
  products: [],
  cart: [],
  orders: [],
  wallet: null,
  currentSession: null,
  isDarkMode: false,
  isAdminLoggedIn: false,
  user: {
    id: 'user_001',
    name: 'Guest User',
    email: 'guest@example.com',
  },
}

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_PRODUCTS':
      return { ...state, products: action.payload }

    case 'ADD_TO_CART':
      const existingItem = state.cart.find((item) => item.id === action.payload.id)
      if (existingItem) {
        return {
          ...state,
          cart: state.cart.map((item) =>
            item.id === action.payload.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ),
        }
      }
      return { ...state, cart: [...state.cart, { ...action.payload, quantity: 1 }] }

    case 'REMOVE_FROM_CART':
      return {
        ...state,
        cart: state.cart.filter((item) => item.id !== action.payload),
      }

    case 'UPDATE_CART_QUANTITY':
      return {
        ...state,
        cart: state.cart.map((item) =>
          item.id === action.payload.id
            ? { ...item, quantity: action.payload.quantity }
            : item
        ),
      }

    case 'CLEAR_CART':
      return { ...state, cart: [] }

    case 'SET_WALLET':
      return { ...state, wallet: action.payload }

    case 'UPDATE_WALLET':
      return { ...state, wallet: action.payload }

    case 'CREATE_SESSION':
      return { ...state, currentSession: action.payload }

    case 'UPDATE_SESSION':
      return { ...state, currentSession: action.payload }

    case 'SET_ORDERS':
      return { ...state, orders: action.payload }

    case 'ADD_ORDER':
      return { ...state, orders: [...state.orders, action.payload] }

    case 'TOGGLE_DARK_MODE':
      return { ...state, isDarkMode: !state.isDarkMode }

    case 'SET_DARK_MODE':
      return { ...state, isDarkMode: action.payload }

    case 'SET_ADMIN_LOGIN':
      return { ...state, isAdminLoggedIn: action.payload }

    case 'SET_USER':
      return { ...state, user: action.payload }

    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  // Initialize on mount
  useEffect(() => {
    const wallet = walletService.getWallet()
    dispatch({ type: 'SET_WALLET', payload: wallet })

    // Load dark mode preference
    const savedDarkMode = localStorage.getItem('flashcart_darkMode')
    if (savedDarkMode) {
      dispatch({ type: 'SET_DARK_MODE', payload: JSON.parse(savedDarkMode) })
    }

    // Load products
    mockAPIService.getProducts().then((products) => {
      dispatch({ type: 'SET_PRODUCTS', payload: products })
    })

    // Load orders
    mockAPIService.getOrders().then((orders) => {
      dispatch({ type: 'SET_ORDERS', payload: orders })
    })
  }, [])

  // Persist dark mode
  useEffect(() => {
    localStorage.setItem('flashcart_darkMode', JSON.stringify(state.isDarkMode))
    if (state.isDarkMode) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [state.isDarkMode])

  const addToCart = useCallback(
    (product) => {
      if (product.stock > 0) {
        dispatch({ type: 'ADD_TO_CART', payload: product })
      }
    },
    []
  )

  const removeFromCart = useCallback((productId) => {
    dispatch({ type: 'REMOVE_FROM_CART', payload: productId })
  }, [])

  const updateCartQuantity = useCallback((productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId)
    } else {
      dispatch({ type: 'UPDATE_CART_QUANTITY', payload: { id: productId, quantity } })
    }
  }, [removeFromCart])

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR_CART' })
  }, [])

  const createSession = useCallback(() => {
    const session = sessionService.createSession()
    dispatch({ type: 'CREATE_SESSION', payload: session })
    return session
  }, [])

  const updateSessionStatus = useCallback((newStatus) => {
    if (state.currentSession) {
      const updated = sessionService.updateSessionStatus(state.currentSession, newStatus)
      dispatch({ type: 'UPDATE_SESSION', payload: updated })
      return updated
    }
  }, [state.currentSession])

  const updateWallet = useCallback((updatedWallet) => {
    dispatch({ type: 'UPDATE_WALLET', payload: updatedWallet })
  }, [])

  const addOrder = useCallback((order) => {
    dispatch({ type: 'ADD_ORDER', payload: order })
    mockAPIService.saveOrder(order)
  }, [])

  const toggleDarkMode = useCallback(() => {
    dispatch({ type: 'TOGGLE_DARK_MODE' })
  }, [])

  const getCartTotal = useCallback(() => {
    return state.cart.reduce((total, item) => total + item.price * item.quantity, 0)
  }, [state.cart])

  const getCartItemsCount = useCallback(() => {
    return state.cart.reduce((count, item) => count + item.quantity, 0)
  }, [state.cart])

  const value = {
    // State
    products: state.products,
    cart: state.cart,
    orders: state.orders,
    wallet: state.wallet,
    currentSession: state.currentSession,
    isDarkMode: state.isDarkMode,
    isAdminLoggedIn: state.isAdminLoggedIn,
    user: state.user,

    // Actions
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    createSession,
    updateSessionStatus,
    updateWallet,
    addOrder,
    toggleDarkMode,
    getCartTotal,
    getCartItemsCount,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
