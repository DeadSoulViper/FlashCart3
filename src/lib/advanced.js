const DAY_MS = 24 * 60 * 60 * 1000

export function normalizeBarcode(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export function toNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

export function getReferencePrice(product) {
  const metadata = product?.metadata || {}
  return toNumber(metadata.compare_price || metadata.market_price || metadata.mrp || product?.price)
}

export function getProductSavings(product) {
  const reference = getReferencePrice(product)
  const current = toNumber(product?.price)
  return Math.max(reference - current, 0)
}

export function getQuantitySafeStock(product) {
  return Math.max(0, Number(product?.stock || 0))
}

export function buildLocationMetadata(productForm) {
  return {
    ...(productForm.metadata || {}),
    compare_price: toNumber(productForm.compare_price || productForm.metadata?.compare_price),
    store_name: productForm.store_name?.trim() || productForm.metadata?.store_name || '',
    zone: productForm.zone?.trim() || productForm.metadata?.zone || '',
    aisle: productForm.aisle?.trim() || productForm.metadata?.aisle || '',
    shelf: productForm.shelf?.trim() || productForm.metadata?.shelf || '',
  }
}

export function buildStoreNavigation(cartItems) {
  const route = cartItems
    .map((item) => {
      const metadata = item.products?.metadata || {}
      return {
        id: item.id,
        productName: item.products?.name,
        quantity: item.quantity,
        storeName: metadata.store_name || 'Main store',
        zone: metadata.zone || '',
        aisle: metadata.aisle || '',
        shelf: metadata.shelf || '',
      }
    })
    .filter((item) => item.aisle || item.shelf || item.zone)
    .sort((a, b) => `${a.storeName}-${a.zone}-${a.aisle}-${a.shelf}`.localeCompare(`${b.storeName}-${b.zone}-${b.aisle}-${b.shelf}`))

  return route.reduce((groups, item) => {
    const key = `${item.storeName}::${item.zone || 'General'}::${item.aisle || 'Aisle pending'}`
    if (!groups[key]) {
      groups[key] = {
        storeName: item.storeName,
        zone: item.zone || 'General',
        aisle: item.aisle || 'Aisle pending',
        items: [],
      }
    }
    groups[key].items.push(item)
    return groups
  }, {})
}

export function groupCartItemsByCategory(cartItems) {
  return cartItems.reduce((groups, item) => {
    const key = item.products?.category || 'Uncategorized'
    if (!groups[key]) groups[key] = []
    groups[key].push(item)
    return groups
  }, {})
}

export function buildFrequencyMap(sessions = []) {
  const counts = new Map()
  for (const session of sessions) {
    for (const item of session.cart_items || []) {
      const product = item.products
      if (!product?.id) continue
      const current = counts.get(product.id) || { product, score: 0, quantity: 0 }
      current.score += 1
      current.quantity += Number(item.quantity || 0)
      counts.set(product.id, current)
    }
  }
  return counts
}

function getMoodCategories(mood) {
  const map = {
    focused: ['Beverages', 'Electronics'],
    healthy: ['Groceries', 'Personal Care'],
    comfort: ['Snacks', 'Beverages'],
    family: ['Groceries', 'Household'],
    premium: ['Electronics', 'Personal Care'],
  }
  return map[mood] || []
}

export function buildSuggestions(products, cartItems, orders, mood = 'balanced', profile = null) {
  const currentIds = new Set(cartItems.map((item) => item.product_id))
  const preferredCategories = new Set(getMoodCategories(mood))
  const orderFrequency = [...buildFrequencyMap(orders).values()]
    .filter((entry) => !currentIds.has(entry.product.id))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4)
    .map((entry) => ({
      ...entry.product,
      reason: preferredCategories.has(entry.product.category)
        ? `Matches your ${mood} shopping mood and previous purchases`
        : 'Based on your previous purchases',
    }))

  if (orderFrequency.length) return orderFrequency

  const cartCategories = new Set(cartItems.map((item) => item.products?.category).filter(Boolean))
  const interestCategories = new Set([...cartCategories, ...preferredCategories])
  const shopperName = profile?.full_name?.split(' ')[0] || 'You'

  return products
    .filter((product) => !currentIds.has(product.id) && interestCategories.has(product.category))
    .slice(0, 4)
    .map((product) => ({
      ...product,
      reason: preferredCategories.has(product.category)
        ? `${shopperName}'s ${mood} mode suggests this aisle next`
        : 'People also buy similar items in this category',
    }))
}

export function buildAnalytics(orders = [], heatmapEvents = []) {
  const byMonth = new Map()
  const byWeekday = new Map()
  const byZone = new Map()

  for (const order of orders) {
    const amount = toNumber(order.total_amount)
    const date = new Date(order.checked_out_at || order.updated_at || order.created_at || Date.now())
    const month = new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date)
    const day = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date)
    byMonth.set(month, (byMonth.get(month) || 0) + amount)
    byWeekday.set(day, (byWeekday.get(day) || 0) + amount)
  }

  for (const event of heatmapEvents) {
    const zone = event?.metadata?.zone || event?.metadata?.aisle || event?.event_type || 'General'
    byZone.set(zone, (byZone.get(zone) || 0) + 1)
  }

  return {
    monthly: [...byMonth.entries()].map(([label, amount]) => ({ label, amount })),
    weekly: [...byWeekday.entries()].map(([label, amount]) => ({ label, amount })),
    heatmap: [...byZone.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
  }
}

export function getFavoriteProducts(orders = []) {
  return [...buildFrequencyMap(orders).values()]
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
    .map((entry) => ({
      ...entry.product,
      purchases: entry.quantity,
    }))
}

export function buildExpenseInsights(orders = [], totals = { totalAmount: 0 }, budgetLimit = 0) {
  const recentOrders = orders.slice(0, 8)
  const averageOrder = recentOrders.length
    ? recentOrders.reduce((sum, order) => sum + toNumber(order.total_amount), 0) / recentOrders.length
    : 0
  const categorySpend = new Map()
  for (const order of orders) {
    for (const item of order.cart_items || []) {
      const key = item.products?.category || 'Uncategorized'
      categorySpend.set(key, (categorySpend.get(key) || 0) + toNumber(item.unit_price) * toNumber(item.quantity))
    }
  }
  const topCategory = [...categorySpend.entries()].sort((a, b) => b[1] - a[1])[0]
  const cartPressure = budgetLimit > 0 ? (totals.totalAmount / budgetLimit) * 100 : 0

  return {
    averageOrder,
    topCategory: topCategory?.[0] || 'Groceries',
    topCategorySpend: topCategory?.[1] || 0,
    cartPressure,
    summary:
      cartPressure > 100
        ? 'Your current basket is above your normal spending rhythm. Consider reviewing premium or duplicate items.'
        : cartPressure > 80
          ? 'You are close to your planned spend. FlashCart recommends using savings indicators before checkout.'
          : averageOrder > 0
            ? `You usually spend around INR ${averageOrder.toFixed(0)} per trip, mostly in ${topCategory?.[0] || 'Groceries'}.`
            : 'Complete a few orders and FlashCart will generate expense coaching automatically.',
  }
}

export function buildAchievements(orders = [], rewardPoints = 0, scanHistory = []) {
  const totalSavings = orders.reduce(
    (sum, order) =>
      sum +
      (order.cart_items || []).reduce((itemSum, item) => itemSum + getProductSavings(item.products) * toNumber(item.quantity), 0),
    0,
  )

  const definitions = [
    {
      id: 'first-order',
      title: 'First frictionless checkout',
      description: 'Complete your first FlashCart payment.',
      current: orders.length,
      target: 1,
      reward: '+25 starter points',
      formatter: (value) => `${Math.min(value, 1)}/1 checkout`,
    },
    {
      id: 'scanner-pro',
      title: 'Scanner pro',
      description: 'Scan 10 products using camera, barcode, or image.',
      current: scanHistory.length,
      target: 10,
      reward: '+40 scanner points',
      formatter: (value) => `${Math.min(value, 10)}/10 scans`,
    },
    {
      id: 'saver',
      title: 'Savings hunter',
      description: 'Save INR 500 or more across your trips.',
      current: totalSavings,
      target: 500,
      reward: '+50 savings points',
      formatter: (value) => `Saved INR ${Math.min(value, 500).toFixed(0)} / 500`,
    },
    {
      id: 'rewards',
      title: 'Reward runner',
      description: 'Earn 100 Flash points.',
      current: rewardPoints,
      target: 100,
      reward: 'Unlock loyalty tier 1',
      formatter: (value) => `${Math.min(value, 100)} / 100 points`,
    },
  ]

  return definitions.map((achievement) => {
    const progress = achievement.target > 0 ? Math.min((achievement.current / achievement.target) * 100, 100) : 0
    return {
      ...achievement,
      unlocked: achievement.current >= achievement.target,
      progress,
      progressLabel: achievement.formatter(achievement.current),
    }
  })
}

export function buildRestockReminders(orders = [], subscriptions = []) {
  const reminders = []
  const latestByProduct = new Map()
  for (const order of orders) {
    const orderDate = new Date(order.checked_out_at || order.updated_at || order.created_at || Date.now())
    for (const item of order.cart_items || []) {
      const previous = latestByProduct.get(item.product_id)
      if (!previous || previous.date < orderDate) {
        latestByProduct.set(item.product_id, {
          product: item.products,
          date: orderDate,
          quantity: toNumber(item.quantity),
        })
      }
    }
  }

  for (const [productId, entry] of latestByProduct.entries()) {
    const daysSince = Math.floor((Date.now() - entry.date.getTime()) / DAY_MS)
    const cadenceDays = subscriptions.find((item) => item.product_id === productId)?.cadence_days || Math.max(7, 14 - Math.min(entry.quantity, 5))
    if (daysSince >= cadenceDays - 2) {
      reminders.push({
        id: productId,
        product: entry.product,
        dueInDays: Math.max(cadenceDays - daysSince, 0),
        cadenceDays,
      })
    }
  }

  return reminders.slice(0, 6)
}

export function parseReceiptText(text, products = []) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  return lines
    .map((line, index) => {
      const priceMatch = line.match(/(\d+[.,]\d{2})/)
      const barcodeMatch = line.match(/\b\d{8,14}\b/)
      const normalizedLine = line.toLowerCase()
      const matchedProduct =
        products.find((product) => barcodeMatch && normalizeBarcode(product.barcode) === normalizeBarcode(barcodeMatch[0])) ||
        products.find((product) => normalizedLine.includes(product.name?.toLowerCase()))
      return {
        id: `receipt-line-${index}`,
        raw: line,
        price: priceMatch ? toNumber(priceMatch[1].replace(',', '.')) : matchedProduct?.price || 0,
        barcode: barcodeMatch?.[0] || matchedProduct?.barcode || '',
        product: matchedProduct || null,
      }
    })
    .filter((entry) => entry.product || entry.barcode || entry.price)
}

export function buildHeatmapSummary(events = []) {
  const zoneMap = new Map()
  const productMap = new Map()
  for (const event of events) {
    const zone = event?.metadata?.zone || event?.metadata?.aisle || event?.event_type || 'General'
    zoneMap.set(zone, (zoneMap.get(zone) || 0) + 1)
    const productName = event?.metadata?.product_name
    if (productName) productMap.set(productName, (productMap.get(productName) || 0) + 1)
  }

  return {
    hotZones: [...zoneMap.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 6),
    hotProducts: [...productMap.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count).slice(0, 6),
  }
}

export function mergeOfflineCart(cartItems = [], offlineItems = []) {
  const merged = [...cartItems]
  for (const offlineItem of offlineItems) {
    const existing = merged.find((item) => item.product_id === offlineItem.product_id)
    if (existing) {
      existing.quantity = toNumber(existing.quantity) + toNumber(offlineItem.quantity)
    } else {
      merged.push({ ...offlineItem })
    }
  }
  return merged
}

export function buildTheftCheck(expectedItems = [], exitScans = []) {
  const expectedMap = new Map()
  const scannedMap = new Map()

  for (const item of expectedItems) {
    expectedMap.set(item.product_id, (expectedMap.get(item.product_id) || 0) + toNumber(item.quantity))
  }
  for (const entry of exitScans) {
    scannedMap.set(entry.productId, (scannedMap.get(entry.productId) || 0) + 1)
  }

  const mismatches = []
  for (const [productId, expected] of expectedMap.entries()) {
    const scanned = scannedMap.get(productId) || 0
    if (scanned !== expected) {
      mismatches.push({ productId, expected, scanned })
    }
  }

  return {
    mismatches,
    expectedCount: [...expectedMap.values()].reduce((sum, value) => sum + value, 0),
    scannedCount: [...scannedMap.values()].reduce((sum, value) => sum + value, 0),
    clean: mismatches.length === 0,
  }
}
