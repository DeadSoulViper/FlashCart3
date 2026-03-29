import { Link } from 'react-router-dom'
import { Trash2, Plus, Minus, AlertCircle } from 'lucide-react'
import { useAppContext } from '../hooks/useAppContext'
import { useToast } from '../hooks/useToast'

export default function Cart() {
  const { cart, products, removeFromCart, updateCartQuantity, getCartTotal } = useAppContext()
  const { error } = useToast()

  const handleQuantityChange = (productId, newQuantity) => {
    const product = products.find((p) => p.id === productId)
    if (product && newQuantity > product.stock) {
      error(`Only ${product.stock} items available in stock`)
      return
    }
    updateCartQuantity(productId, newQuantity)
  }

  const cartTotal = getCartTotal()

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8 pt-24">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-2">
            Your Cart
          </h1>
          <p className="text-neutral-600 mb-8">
            Review and manage your items before checkout
          </p>

          {/* Empty Cart State */}
          <div className="bg-stone-50 rounded-xl border-2 border-dashed border-neutral-300 p-12 text-center">
            <svg
              className="w-16 h-16 text-neutral-400 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
              />
            </svg>
            <h2 className="text-lg font-semibold text-neutral-700 mb-2">
              Your cart is empty
            </h2>
            <p className="text-neutral-500 text-sm mb-6">
              Start adding items from the home page to see them here
            </p>
            <Link
              to="/"
              className="inline-block px-6 py-2 text-white rounded-lg font-medium bg-primary-500 hover:bg-primary-600 transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(cartTotal)

  return (
    <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8 pt-24">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-2">
          Your Cart
        </h1>
        <p className="text-neutral-600 mb-8">
          {cart.length} item{cart.length !== 1 ? 's' : ''} in your cart
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => {
              const product = products.find((p) => p.id === item.id)
              const isOutOfStock = product?.stock === 0

              return (
                <div
                  key={item.id}
                  className={`bg-white border rounded-lg p-6 flex gap-6 ${
                    isOutOfStock ? 'opacity-60' : ''
                  }`}
                >
                  <div className="text-4xl">{item.image}</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-neutral-900">{item.name}</h3>
                    <p className="text-neutral-600 text-sm mb-4">
                      ₹{item.price.toLocaleString('en-IN')}
                    </p>

                    {isOutOfStock && (
                      <div className="flex items-center gap-2 text-red-600 mb-4">
                        <AlertCircle size={16} />
                        <span className="text-sm font-medium">Out of stock</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                        className="p-1 hover:bg-neutral-100 rounded transition-colors"
                      >
                        <Minus size={18} className="text-neutral-600" />
                      </button>
                      <span className="w-8 text-center font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                        disabled={product?.stock <= item.quantity}
                        className="p-1 hover:bg-neutral-100 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus size={18} className="text-neutral-600" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-bold text-neutral-900 mb-4">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </p>
                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-red-600 hover:text-red-700 font-medium text-sm flex items-center gap-1 ml-auto"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Cart Summary */}
          <div className="lg:col-span-1">
            <div className="bg-stone-50 rounded-lg p-6 border border-neutral-200 sticky top-24">
              <h2 className="text-lg font-semibold text-neutral-900 mb-4">
                Order Summary
              </h2>
              <div className="space-y-4 mb-6 pb-6 border-b border-neutral-300">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between text-neutral-600 text-sm">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span>₹{(item.price * item.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formattedTotal}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Shipping</span>
                  <span>Free</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Tax</span>
                  <span>Calculated at checkout</span>
                </div>
                <div className="border-t border-neutral-300 pt-2 mt-2">
                  <div className="flex justify-between font-semibold text-neutral-900 text-lg">
                    <span>Total</span>
                    <span>{formattedTotal}</span>
                  </div>
                </div>
              </div>

              <Link
                to="/checkout"
                className="w-full px-6 py-3 text-white rounded-lg hover:transition-colors font-semibold text-center block bg-primary-500 hover:bg-primary-600 transition-colors"
              >
                Proceed to Checkout
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
