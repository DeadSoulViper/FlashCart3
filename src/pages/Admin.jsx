import { useState } from 'react'
import { Settings, Plus, Edit2, Trash2, Users, BarChart3, Lock } from 'lucide-react'
import { useAppContext } from '../hooks/useAppContext'
import { mockAPIService } from '../services/mockAPI'

export default function Admin() {
  const { isAdminLoggedIn, products } = useAppContext()
  const [activeTab, setActiveTab] = useState('products')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    stock: '',
  })

  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="container-safe">
          <div className="max-w-md mx-auto">
            <div className="bg-white rounded-xl border border-border p-8 text-center">
              <Lock className="w-12 h-12 text-primary-500 mx-auto mb-4" />
              <h2 className="text-2xl font-heading font-bold text-dark-text mb-2">
                Admin Access Required
              </h2>
              <p className="text-secondary-text">
                This area is restricted to administrators only.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'products', label: 'Products', icon: Settings },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ]

  return (
    <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="container-safe">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl sm:text-5xl font-heading font-bold text-dark-text mb-2">
            Admin Dashboard
          </h1>
          <p className="text-secondary-text text-lg">Manage your store</p>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg border border-border mb-8 overflow-hidden">
          <div className="flex border-b border-border">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 px-6 py-4 font-medium flex items-center justify-center gap-2 transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-600 border-b-2 border-primary-500'
                      : 'text-secondary-text hover:text-dark-text'
                  }`}
                >
                  <Icon size={18} />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-heading font-bold text-dark-text">
                Product Management
              </h2>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
              >
                <Plus size={18} />
                Add Product
              </button>
            </div>

            {/* Add Product Form */}
            {showAddForm && (
              <div className="bg-white rounded-xl border border-border p-6">
                <h3 className="text-lg font-semibold text-dark-text mb-4">Add New Product</h3>
                <div className="grid gap-4">
                  <input
                    type="text"
                    placeholder="Product name"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <input
                    type="number"
                    placeholder="Price"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <input
                    type="number"
                    placeholder="Stock"
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                    className="px-4 py-2 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <div className="flex gap-2">
                    <button className="flex-1 px-4 py-2 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors">
                      Add Product
                    </button>
                    <button
                      onClick={() => setShowAddForm(false)}
                      className="flex-1 px-4 py-2 bg-gray-200 text-dark-text font-semibold rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Products Table */}
            <div className="bg-white rounded-xl border border-border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-border">
                    <tr>
                      <th className="px-6 py-3 text-left text-secondary-text font-semibold">
                        Product Name
                      </th>
                      <th className="px-6 py-3 text-left text-secondary-text font-semibold">
                        Price
                      </th>
                      <th className="px-6 py-3 text-left text-secondary-text font-semibold">
                        Stock
                      </th>
                      <th className="px-6 py-3 text-left text-secondary-text font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{product.image}</span>
                            <span className="font-medium text-dark-text">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-3 text-dark-text">₹{product.price}</td>
                        <td className="px-6 py-3">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-semibold ${
                              product.stock > 0
                                ? 'bg-green-100 text-green-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {product.stock} units
                          </span>
                        </td>
                        <td className="px-6 py-3 flex gap-2">
                          <button className="p-2 text-primary-500 hover:bg-primary-50 rounded-lg transition-colors">
                            <Edit2 size={18} />
                          </button>
                          <button className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-xl border border-border p-8">
            <h2 className="text-2xl font-heading font-bold text-dark-text mb-4">
              Registered Users
            </h2>
            <div className="space-y-3">
              {[
                { id: 1, name: 'John Doe', email: 'john@example.com', orders: 5 },
                { id: 2, name: 'Jane Smith', email: 'jane@example.com', orders: 12 },
                { id: 3, name: 'Mike Johnson', email: 'mike@example.com', orders: 3 },
              ].map((user) => (
                <div
                  key={user.id}
                  className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-semibold text-dark-text">{user.name}</p>
                    <p className="text-secondary-text text-sm">{user.email}</p>
                  </div>
                  <span className="text-dark-text font-medium">{user.orders} orders</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'Total Users', value: '1,234', icon: '👥' },
              { label: 'Total Sales', value: '₹2,45,000', icon: '💰' },
              { label: 'Active Sessions', value: '23', icon: '📱' },
            ].map((stat, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-border p-6 text-center"
              >
                <div className="text-4xl mb-2">{stat.icon}</div>
                <p className="text-secondary-text text-sm font-semibold mb-1">{stat.label}</p>
                <p className="text-3xl font-heading font-bold text-dark-text">{stat.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
