import { Camera, MapPin, Mic, Route, Search, Sparkles } from 'lucide-react'
import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import ProductCard from '../components/catalog/ProductCard'
import BarcodeScanner from '../components/scanner/BarcodeScanner'
import { useApp } from '../hooks/useApp'
import { useTheme } from '../hooks/useTheme'

const SHOPPING_MODE_OPTIONS = [
  { value: 'balanced', label: 'Quick Trip' },
  { value: 'focused', label: 'Work Mode' },
  { value: 'healthy', label: 'Healthy Basket' },
  { value: 'comfort', label: 'Comfort Picks' },
  { value: 'family', label: 'Family Shopping' },
  { value: 'premium', label: 'Premium Picks' },
]

export default function CatalogPage() {
  const { products, addProductToCart, addProductByBarcode, loading, recommendations, saveSubscription, scanHistory, setShoppingMood, shoppingMood, storeNavigation } = useApp()
  const { isDark } = useTheme()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [voiceListening, setVoiceListening] = useState(false)
  const recognitionRef = useRef(null)
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop?.()
    }
  }, [])

  const safeProducts = useMemo(
    () =>
      Array.isArray(products)
        ? products.filter((product) => product && typeof product === 'object')
        : [],
    [products],
  )

  const safeRecommendations = useMemo(
    () =>
      Array.isArray(recommendations)
        ? recommendations.filter((product) => product && typeof product === 'object')
        : [],
    [recommendations],
  )

  const safeStoreNavigation = useMemo(() => {
    if (!storeNavigation || typeof storeNavigation !== 'object') return []
    return Object.values(storeNavigation).filter((stop) => stop && Array.isArray(stop.items))
  }, [storeNavigation])

  const categories = useMemo(() => {
    const dynamicCategories = Array.from(new Set(safeProducts.map((product) => product.category).filter(Boolean))).sort()
    return ['All', ...dynamicCategories]
  }, [safeProducts])

  const filteredProducts = useMemo(() => {
    const search = deferredQuery.toLowerCase().trim()
    return safeProducts.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category
      const matchesSearch =
        !search ||
        [product.name, product.category, product.barcode, product.description]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(search))
      return matchesCategory && matchesSearch
    })
  }, [safeProducts, category, deferredQuery])

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.error('Voice shopping is not supported in this browser')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.interimResults = false
    recognition.maxAlternatives = 1
    recognitionRef.current = recognition
    setVoiceListening(true)
    recognition.onresult = async (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || ''
      setQuery(transcript)
      const normalized = transcript.toLowerCase().trim()
      const matchedProduct = safeProducts.find((product) => product.name?.toLowerCase().includes(normalized))
      if (matchedProduct) {
        await addProductToCart(matchedProduct, 'voice')
        toast.success(`Voice shopping added ${matchedProduct.name}`)
      } else {
        toast.message(`Heard "${transcript}". Search updated for you.`)
      }
    }
    recognition.onerror = () => {
      toast.error('Voice shopping could not understand that request')
      setVoiceListening(false)
    }
    recognition.onend = () => setVoiceListening(false)
    recognition.start()
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className={`rounded-[2rem] p-7 ${shellCard}`}>
          <div className="space-y-6">
            <div className="min-w-0 max-w-5xl">
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Product catalog</p>
              <h2 className={`mt-2 max-w-4xl text-3xl font-semibold leading-tight lg:text-4xl ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Scan-ready inventory with smart suggestions, clearer stock signals, and voice-assisted shopping
              </h2>
              <p className={`mt-3 text-sm leading-7 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Browse {safeProducts.length} products, search by name or barcode, and let FlashCart guide repeat purchases and live scan decisions.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="relative min-w-[280px] flex-[1_1_340px]">
                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => startTransition(() => setQuery(event.target.value))}
                  placeholder="Type product name, brand, or barcode"
                  className="auth-input min-w-0 pl-11"
                />
              </label>
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="auth-input w-full min-w-[220px] flex-[0_1_240px]">
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item === 'All' ? 'All categories' : item}
                  </option>
                ))}
              </select>
              <select value={shoppingMood} onChange={(event) => setShoppingMood(event.target.value)} className="auth-input w-full min-w-[200px] flex-[0_1_220px]">
                {SHOPPING_MODE_OPTIONS.map((mood) => (
                  <option key={mood.value} value={mood.value}>
                    {mood.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={startVoiceSearch} className="secondary-button min-w-[180px] flex-[0_1_190px] justify-center whitespace-nowrap">
                <Mic size={18} className={voiceListening ? 'animate-pulse text-rose-400' : ''} />
                <span>{voiceListening ? 'Listening...' : 'Voice add'}</span>
              </button>
            </div>

            {safeRecommendations.length ? (
              <div className={`rounded-[1.75rem] p-5 ${innerCard}`}>
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-cyan-400" />
                  <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>People also bought</p>
                </div>
                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  {safeRecommendations.slice(0, 4).map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addProductToCart(product, 'suggestion')}
                      className={`rounded-[1.25rem] border p-4 text-left transition ${isDark ? 'border-white/10 bg-slate-900/70 hover:border-cyan-400/30' : 'border-amber-200 bg-white hover:-translate-y-0.5 hover:border-amber-400/60'}`}
                    >
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{product.name}</p>
                      <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{product.reason}</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAdd={addProductToCart} onSubscribe={(nextProduct) => saveSubscription(nextProduct, 14)} />
            ))}
          </div>

          {!filteredProducts.length && !loading.products ? (
            <div className={`mt-8 rounded-[1.75rem] border border-dashed p-8 text-center text-sm ${isDark ? 'border-white/10 bg-white/5 text-slate-400' : 'border-amber-200 bg-[#fffaf3] text-slate-500'}`}>
              {safeProducts.length
                ? 'No products matched your current filters. Try clearing the search or switching back to All categories.'
                : 'No products are loaded yet. Import the dataset or add products from the admin panel, then refresh the catalog.'}
            </div>
          ) : null}
        </div>

        <div className="space-y-6">
          <BarcodeScanner onDetected={addProductByBarcode} />

          <div className={`rounded-[2rem] p-5 ${shellCard}`}>
            <div className="flex items-center gap-2">
              <Camera size={16} className="text-cyan-400" />
              <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Image-based detection</p>
            </div>
            <p className={`mt-3 text-sm leading-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Use `Scan from image` for barcode photos, product package snapshots, or saved camera frames. FlashCart will try to decode the image and add the matched product instantly.
            </p>
          </div>

          <div className={`rounded-[2rem] p-5 ${shellCard}`}>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Manual barcode entry</p>
            <form
              className="mt-4 flex flex-col gap-3 sm:flex-row"
              onSubmit={async (event) => {
                event.preventDefault()
                const formData = new FormData(event.currentTarget)
                const barcode = formData.get('barcode')?.toString() || ''
                const added = await addProductByBarcode(barcode)
                if (added) {
                  toast.success('Barcode processed')
                  event.currentTarget.reset()
                }
              }}
            >
              <input name="barcode" className="auth-input flex-1" placeholder="8901000000012" />
              <button type="submit" className="primary-button">
                Add
              </button>
            </form>
          </div>

          <div className={`rounded-[2rem] p-5 ${shellCard}`}>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Scan history</p>
            <div className="mt-4 space-y-3">
              {scanHistory.length ? (
                scanHistory.slice(0, 6).map((entry) => (
                  <div key={entry.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{entry.name}</p>
                        <p className={`mt-1 text-xs uppercase tracking-[0.18em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{entry.source}</p>
                      </div>
                      <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{entry.barcode}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Your recent scans will appear here to help avoid duplicate mistakes.</p>
              )}
            </div>
          </div>

          <div className={`rounded-[2rem] p-5 ${shellCard}`}>
            <div className="flex items-center gap-2">
              <Route size={16} className="text-cyan-400" />
              <p className={`text-xs uppercase tracking-[0.25em] text-cyan-300`}>Store navigation</p>
            </div>
            <div className="mt-4 space-y-3">
              {safeStoreNavigation.length ? (
                safeStoreNavigation.map((stop) => (
                  <div key={`${stop.storeName}-${stop.zone}-${stop.aisle}`} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-cyan-400" />
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{stop.storeName}</p>
                    </div>
                    <p className={`mt-2 text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>{stop.zone} / {stop.aisle}</p>
                    <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {stop.items.map((item) => `${item.productName}${item.shelf ? ` (Shelf ${item.shelf})` : ''}`).join(', ')}
                    </p>
                  </div>
                ))
              ) : (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Store route cards will appear here after products have aisle and shelf data.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
