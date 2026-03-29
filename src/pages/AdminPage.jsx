import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Download, Search, ShieldCheck, UserCog, Users, WalletCards } from 'lucide-react'
import { toast } from 'sonner'
import StatCard from '../components/common/StatCard'
import { useApp } from '../hooks/useApp'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { formatCurrency, formatDateTime } from '../lib/format'

const initialProduct = {
  id: '',
  name: '',
  description: '',
  barcode: '',
  category: 'Groceries',
  price: '',
  stock: '',
  image_url: '',
  compare_price: '',
  store_name: 'Main store',
  zone: '',
  aisle: '',
  shelf: '',
}

const tabs = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'products', label: 'Products' },
  { id: 'sessions', label: 'Sessions' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'staff', label: 'Store staff' },
]

const PAGE_SIZE = 8

function mapProductToForm(product) {
  const metadata = product?.metadata || {}
  return {
    id: product?.id || '',
    name: product?.name || '',
    description: product?.description || '',
    barcode: product?.barcode || '',
    category: product?.category || 'Groceries',
    price: product?.price ?? '',
    stock: product?.stock ?? '',
    image_url: product?.image_url || '',
    compare_price: metadata.compare_price ?? '',
    store_name: metadata.store_name || 'Main store',
    zone: metadata.zone || '',
    aisle: metadata.aisle || '',
    shelf: metadata.shelf || '',
    metadata,
  }
}

function paginate(items, page) {
  const start = (page - 1) * PAGE_SIZE
  return items.slice(start, start + PAGE_SIZE)
}

export default function AdminPage() {
  const { profile } = useAuth()
  const {
    adminPaymentActivity,
    adminSessions,
    adminUsers,
    adminWalletActivity,
    analytics,
    heatmapSummary,
    exportAdminCsv,
    favoriteProducts,
    fetchAdminData,
    fraudAlerts,
    loading,
    orders,
    products,
    saveProduct,
    deleteProduct,
    updateUserAccess,
  } = useApp()
  const { isDark } = useTheme()
  const [productForm, setProductForm] = useState(initialProduct)
  const [imageFile, setImageFile] = useState(null)
  const [tab, setTab] = useState('overview')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchAdminData().catch((error) => {
      toast.error(error.message || 'Unable to load admin data')
    })
  }, [fetchAdminData])

  useEffect(() => {
    setPage(1)
  }, [tab, search, roleFilter, statusFilter])

  const grossRevenue = orders.reduce((sum, order) => sum + Number(order.total_amount || 0), 0)
  const activeProducts = products.filter((item) => item.is_active !== false).length
  const activeSessions = adminSessions.filter((session) => session.status === 'ACTIVE').length
  const blockedUsers = adminUsers.filter((account) => account.is_blocked).length

  const shellCard = isDark ? 'border border-white/10 bg-slate-950/65' : 'border border-amber-200 bg-white/90 shadow-[0_18px_60px_rgba(180,83,9,0.10)]'
  const innerCard = isDark ? 'border border-white/10 bg-white/5' : 'border border-amber-100 bg-[#fffaf3]'

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase().trim()
    return adminUsers.filter((user) => {
      const matchesSearch =
        !query ||
        [user.full_name, user.phone, user.role]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      const matchesRole = roleFilter === 'all' || user.role === roleFilter
      return matchesSearch && matchesRole
    })
  }, [adminUsers, roleFilter, search])

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim()
    return products.filter((product) => {
      const matchesSearch =
        !query ||
        [product.name, product.barcode, product.category]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      return matchesSearch
    })
  }, [products, search])

  const filteredSessions = useMemo(() => {
    const query = search.toLowerCase().trim()
    return adminSessions.filter((session) => {
      const matchesSearch =
        !query ||
        [session.id, session.qr_code_value, session.profiles?.full_name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      const matchesStatus = statusFilter === 'all' || session.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [adminSessions, search, statusFilter])

  const filteredWalletActivity = useMemo(() => {
    const query = search.toLowerCase().trim()
    return adminWalletActivity.filter((entry) =>
      !query ||
      [entry.reference, entry.description, entry.profiles?.full_name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    )
  }, [adminWalletActivity, search])

  const pagedUsers = paginate(filteredUsers, page)
  const pagedProducts = paginate(filteredProducts, page)
  const pagedSessions = paginate(filteredSessions, page)
  const pagedWallets = paginate(filteredWalletActivity, page)

  const pageCount = Math.max(
    1,
    Math.ceil(
      (
        {
          users: filteredUsers.length,
          products: filteredProducts.length,
          sessions: filteredSessions.length,
          wallets: filteredWalletActivity.length,
          staff: filteredUsers.filter((item) => item.role !== 'customer').length,
          overview: 1,
        }[tab] || 1
      ) / PAGE_SIZE,
    ),
  )

  function renderPagination() {
    if (tab === 'overview' || pageCount <= 1) return null
    return (
      <div className="mt-4 flex items-center justify-between">
        <p className={isDark ? 'text-sm text-slate-400' : 'text-sm text-slate-500'}>
          Page {page} of {pageCount}
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} className="secondary-button" disabled={page === 1}>
            Previous
          </button>
          <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="secondary-button" disabled={page === pageCount}>
            Next
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-5">
        <StatCard label="Admin role" value={profile?.role || 'admin'} hint="Full platform access" accent="violet" />
        <StatCard label="Users" value={adminUsers.length} hint={`${blockedUsers} blocked accounts`} accent="cyan" />
        <StatCard label="Revenue" value={formatCurrency(grossRevenue)} hint="From paid sessions" accent="amber" />
        <StatCard label="Active sessions" value={activeSessions} hint="Needs monitoring or checkout" accent="emerald" />
        <StatCard label="Fraud alerts" value={fraudAlerts.length} hint="Basic suspicious activity rules" accent="rose" />
      </section>

      <section className={`rounded-[2rem] p-6 ${shellCard}`}>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Admin control center</p>
            <h1 className={`mt-2 text-3xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Enterprise dashboard for FlashCart operations</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => exportAdminCsv(filteredUsers, 'flashcart-users.csv')} className="secondary-button">
              <Download size={16} />
              <span>Export users CSV</span>
            </button>
            <button type="button" onClick={() => exportAdminCsv(filteredSessions, 'flashcart-sessions.csv')} className="secondary-button">
              <Download size={16} />
              <span>Export sessions CSV</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-full px-4 py-2 text-sm transition ${tab === item.id ? (isDark ? 'bg-cyan-400/15 text-cyan-100' : 'bg-slate-900 text-white') : isDark ? 'border border-white/10 bg-white/5 text-slate-300' : 'border border-amber-200 bg-[#fffaf3] text-slate-700'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className={`rounded-[2rem] p-6 ${shellCard}`}>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Search and filters</p>
          <div className="mt-4 space-y-4">
            <label className="relative block">
              <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records" className="auth-input pl-10" />
            </label>
            <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="auth-input">
              <option value="all">All roles</option>
              <option value="customer">Customers</option>
              <option value="staff">Staff</option>
              <option value="admin">Admins</option>
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="auth-input">
              <option value="all">All session states</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="PAID">PAID</option>
              <option value="VERIFIED">VERIFIED</option>
            </select>
          </div>

          <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} className="text-amber-400" />
              <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Suspicious activity</p>
            </div>
            <div className="mt-3 space-y-3">
              {fraudAlerts.length ? (
                fraudAlerts.slice(0, 4).map((alert) => (
                  <div key={alert.id} className={`rounded-[1rem] border p-3 ${alert.severity === 'danger' ? (isDark ? 'border-rose-400/20 bg-rose-400/10 text-rose-100' : 'border-rose-200 bg-rose-50 text-rose-900') : isDark ? 'border-amber-400/20 bg-amber-400/10 text-amber-100' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
                    <p className="font-medium">{alert.title}</p>
                    <p className="mt-1 text-xs leading-6">{alert.message}</p>
                  </div>
                ))
              ) : (
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>No suspicious activity detected right now.</p>
              )}
            </div>
          </div>

          <div className={`mt-6 rounded-[1.5rem] p-4 ${innerCard}`}>
            <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Verification monitoring</p>
            <div className="mt-3 space-y-2 text-sm">
              {adminSessions.slice(0, 4).map((session) => (
                <div key={session.id} className="flex items-center justify-between">
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{session.status}</span>
                  <span className={isDark ? 'text-slate-500' : 'text-slate-500'}>{session.verifier?.full_name || 'Pending'}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          {tab === 'overview' ? (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                  <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Revenue graph</p>
                  <div className="mt-4 space-y-3">
                    {(analytics.monthly.length ? analytics.monthly : [{ label: 'Now', amount: 0 }]).map((point) => (
                      <div key={point.label} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                        <div className="flex items-center justify-between">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{point.label}</span>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>{formatCurrency(point.amount)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                  <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Product performance</p>
                  <div className="mt-4 space-y-3">
                    {favoriteProducts.slice(0, 5).map((product) => (
                      <div key={product.id} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                        <div className="flex items-center justify-between">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{product.name}</span>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>{product.purchases} sold</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Store heatmap analytics</p>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Hot zones</p>
                    <div className="mt-3 space-y-3">
                      {(heatmapSummary.hotZones.length ? heatmapSummary.hotZones : [{ label: 'Catalog', count: 0 }]).map((zone) => (
                        <div key={zone.label} className="flex items-center justify-between text-sm">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{zone.label}</span>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{zone.count} touches</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Popular products by movement</p>
                    <div className="mt-3 space-y-3">
                      {(heatmapSummary.hotProducts.length ? heatmapSummary.hotProducts : [{ label: 'No tracked products yet', count: 0 }]).map((product) => (
                        <div key={product.label} className="flex items-center justify-between text-sm">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{product.label}</span>
                          <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{product.count} events</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                  <div className="flex items-center gap-2">
                    <WalletCards size={18} className="text-cyan-400" />
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Recent wallet activity</p>
                  </div>
                  <div className="mt-4 space-y-3">
                    {adminWalletActivity.slice(0, 6).map((entry) => (
                      <div key={entry.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                        <div className="flex items-center justify-between">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{entry.profiles?.full_name || 'User'}</span>
                          <span className={entry.amount >= 0 ? 'text-emerald-500' : 'text-rose-500'}>{formatCurrency(entry.amount)}</span>
                        </div>
                        <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{entry.description}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={18} className="text-cyan-400" />
                    <p className={`text-sm font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>Payment monitoring</p>
                  </div>
                  <div className="mt-4 space-y-3">
                    {adminPaymentActivity.slice(0, 6).map((payment) => (
                      <div key={payment.id} className={`rounded-[1.25rem] p-4 ${innerCard}`}>
                        <div className="flex items-center justify-between">
                          <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>{payment.payment_method}</span>
                          <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>{formatCurrency(payment.amount)}</span>
                        </div>
                        <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{payment.profiles?.full_name || 'User'} / {payment.status}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : null}

          {tab === 'users' ? (
            <div className={`rounded-[2rem] p-6 ${shellCard}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-cyan-400" />
                  <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>User management</h2>
                </div>
              </div>
              <div className="mt-6 space-y-3">
                {pagedUsers.map((account) => (
                  <div key={account.id} className={`flex flex-col gap-4 rounded-[1.5rem] p-4 lg:flex-row lg:items-center lg:justify-between ${innerCard}`}>
                    <div>
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{account.full_name || 'Unnamed user'}</p>
                      <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{account.phone || 'No phone'} / {account.role} / {account.is_blocked ? 'Blocked' : 'Active'}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <select
                        value={account.role}
                        onChange={async (event) => updateUserAccess({ userId: account.id, role: event.target.value })}
                        className="auth-input min-w-[130px]"
                      >
                        <option value="customer">customer</option>
                        <option value="staff">staff</option>
                        <option value="admin">admin</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => updateUserAccess({ userId: account.id, isBlocked: !account.is_blocked })}
                        className={`rounded-2xl px-4 py-3 text-sm ${account.is_blocked ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
                      >
                        {account.is_blocked ? 'Unblock' : 'Block'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {renderPagination()}
            </div>
          ) : null}

          {tab === 'products' ? (
            <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
              <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Product manager</p>
                <form
                  className="mt-6 space-y-4"
                  onSubmit={async (event) => {
                    event.preventDefault()
                    await saveProduct(productForm, imageFile)
                    setProductForm(initialProduct)
                    setImageFile(null)
                  }}
                >
                  {['name', 'description', 'barcode', 'image_url'].map((field) => (
                    <input
                      key={field}
                      value={productForm[field]}
                      onChange={(event) => setProductForm((current) => ({ ...current, [field]: event.target.value }))}
                      placeholder={field.replace('_', ' ')}
                      className="auth-input"
                    />
                  ))}
                  <div className="grid grid-cols-3 gap-3">
                    <select value={productForm.category} onChange={(event) => setProductForm((current) => ({ ...current, category: event.target.value }))} className="auth-input">
                      {['Groceries', 'Beverages', 'Snacks', 'Electronics', 'Household', 'Personal Care'].map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                    <input value={productForm.price} onChange={(event) => setProductForm((current) => ({ ...current, price: event.target.value }))} placeholder="Price" className="auth-input" />
                    <input value={productForm.stock} onChange={(event) => setProductForm((current) => ({ ...current, stock: event.target.value }))} placeholder="Stock" className="auth-input" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input value={productForm.store_name} onChange={(event) => setProductForm((current) => ({ ...current, store_name: event.target.value }))} placeholder="Store name" className="auth-input" />
                    <input value={productForm.compare_price} onChange={(event) => setProductForm((current) => ({ ...current, compare_price: event.target.value }))} placeholder="Compare price" className="auth-input" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input value={productForm.zone} onChange={(event) => setProductForm((current) => ({ ...current, zone: event.target.value }))} placeholder="Zone" className="auth-input" />
                    <input value={productForm.aisle} onChange={(event) => setProductForm((current) => ({ ...current, aisle: event.target.value }))} placeholder="Aisle" className="auth-input" />
                    <input value={productForm.shelf} onChange={(event) => setProductForm((current) => ({ ...current, shelf: event.target.value }))} placeholder="Shelf" className="auth-input" />
                  </div>
                  <input type="file" accept="image/*" onChange={(event) => setImageFile(event.target.files?.[0] || null)} className="auth-input" />
                  <button type="submit" className="primary-button w-full">
                    {productForm.id ? 'Update product' : 'Create product'}
                  </button>
                </form>
              </div>

              <div className={`rounded-[2rem] p-6 ${shellCard}`}>
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Product management</h2>
                <div className="mt-6 space-y-3">
                  {pagedProducts.map((product) => (
                    <div key={product.id} className={`flex flex-col gap-4 rounded-[1.5rem] p-4 lg:flex-row lg:items-center lg:justify-between ${innerCard}`}>
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{product.name}</p>
                        <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{product.category} / {product.barcode} / {product.stock} units / {formatCurrency(product.price)}</p>
                        {product.metadata?.aisle ? (
                          <p className={`mt-1 text-sm ${isDark ? 'text-cyan-300' : 'text-cyan-700'}`}>{[product.metadata?.store_name, product.metadata?.zone, product.metadata?.aisle, product.metadata?.shelf ? `Shelf ${product.metadata.shelf}` : ''].filter(Boolean).join(' / ')}</p>
                        ) : null}
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setProductForm(mapProductToForm(product))} className="secondary-button">
                          Edit
                        </button>
                        <button type="button" onClick={() => deleteProduct(product.id)} className="rounded-2xl bg-rose-500 px-4 py-3 text-sm text-white">
                          Archive
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {renderPagination()}
              </div>
            </div>
          ) : null}

          {tab === 'sessions' ? (
            <div className={`rounded-[2rem] p-6 ${shellCard}`}>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Order and session management</h2>
              <div className="mt-6 space-y-3">
                {pagedSessions.map((session) => (
                  <div key={session.id} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className={`font-mono text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{session.id}</p>
                        <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{session.profiles?.full_name || 'Unknown shopper'} / {session.status} / {formatCurrency(session.total_amount)}</p>
                        <p className={`mt-1 text-sm ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Verified by {session.verifier?.full_name || 'Pending'} / {formatDateTime(session.updated_at)}</p>
                      </div>
                      <div className="text-sm">
                        <p className={isDark ? 'text-slate-300' : 'text-slate-700'}>{session.payment_transactions?.[0]?.payment_method || 'payment pending'}</p>
                        <p className={isDark ? 'text-slate-500' : 'text-slate-500'}>{session.qr_code_value}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {renderPagination()}
            </div>
          ) : null}

          {tab === 'wallets' ? (
            <div className={`rounded-[2rem] p-6 ${shellCard}`}>
              <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Wallet and transaction monitoring</h2>
              <div className="mt-6 space-y-3">
                {pagedWallets.map((entry) => (
                  <div key={entry.id} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{entry.profiles?.full_name || 'User'}</p>
                        <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{entry.description}</p>
                        <p className={`mt-1 text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{entry.reference} / {formatDateTime(entry.created_at)}</p>
                      </div>
                      <div className="text-right">
                        <p className={entry.amount >= 0 ? 'font-semibold text-emerald-500' : 'font-semibold text-rose-500'}>{formatCurrency(entry.amount)}</p>
                        <p className={isDark ? 'text-sm text-slate-500' : 'text-sm text-slate-500'}>{entry.status}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {renderPagination()}
            </div>
          ) : null}

          {tab === 'staff' ? (
            <div className={`rounded-[2rem] p-6 ${shellCard}`}>
              <div className="flex items-center gap-2">
                <UserCog size={18} className="text-cyan-400" />
                <h2 className={`text-xl font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>Store management and staff permissions</h2>
              </div>
              <div className="mt-6 space-y-3">
                {pagedUsers
                  .filter((account) => account.role !== 'customer')
                  .map((account) => (
                    <div key={account.id} className={`rounded-[1.5rem] p-4 ${innerCard}`}>
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <p className={`font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>{account.full_name || 'Unnamed staff'}</p>
                          <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{account.phone || 'No phone'} / {account.role}</p>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => updateUserAccess({ userId: account.id, role: account.role === 'staff' ? 'customer' : 'staff' })} className="secondary-button">
                            {account.role === 'staff' ? 'Remove staff' : 'Make staff'}
                          </button>
                          <button type="button" onClick={() => updateUserAccess({ userId: account.id, role: 'admin' })} className="secondary-button">
                            Promote to admin
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
              {renderPagination()}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  )
}
