// Mock product data
export const mockProducts = [
  {
    id: 1,
    name: 'Wireless Headphones',
    price: 2999,
    stock: 15,
    image: '🎧',
    category: 'Electronics',
  },
  {
    id: 2,
    name: 'USB-C Cable',
    price: 499,
    stock: 50,
    image: '🔌',
    category: 'Accessories',
  },
  {
    id: 3,
    name: 'Portable Charger',
    price: 1999,
    stock: 8,
    image: '🔋',
    category: 'Electronics',
  },
  {
    id: 4,
    name: 'Phone Stand',
    price: 799,
    stock: 25,
    image: '📱',
    category: 'Accessories',
  },
  {
    id: 5,
    name: 'Screen Protector',
    price: 299,
    stock: 0, // Out of stock
    image: '💎',
    category: 'Accessories',
  },
  {
    id: 6,
    name: 'Wireless Mouse',
    price: 1299,
    stock: 12,
    image: '🖱️',
    category: 'Electronics',
  },
]

// Mock API functions
export const mockAPIService = {
  getProducts: async () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(mockProducts), 300)
    })
  },

  getProduct: async (id) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const product = mockProducts.find((p) => p.id === parseInt(id))
        product
          ? resolve(product)
          : reject(new Error('Product not found'))
      }, 300)
    })
  },

  updateProductStock: async (productId, newStock) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const product = mockProducts.find((p) => p.id === productId)
        if (product) {
          product.stock = newStock
        }
        resolve(product)
      }, 300)
    })
  },

  createOrder: async (items, totalAmount, paymentMethod) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const order = {
          id: `ORD_${Date.now()}`,
          items,
          totalAmount,
          paymentMethod,
          status: 'COMPLETED',
          createdAt: new Date().toISOString(),
          estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        }
        resolve(order)
      }, 500)
    })
  },

  getOrders: async () => {
    const stored = localStorage.getItem('flashcart_orders')
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(stored ? JSON.parse(stored) : [])
      }, 300)
    })
  },

  saveOrder: async (order) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const orders = JSON.parse(localStorage.getItem('flashcart_orders') || '[]')
        orders.push(order)
        localStorage.setItem('flashcart_orders', JSON.stringify(orders))
        resolve(order)
      }, 300)
    })
  },
}
