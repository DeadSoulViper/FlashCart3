import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { QRCodeCanvas } from 'qrcode.react'
import { Copy, Check } from 'lucide-react'
import PaymentSelection from '../components/PaymentSelection'
import SessionStatusBadge from '../components/SessionStatusBadge'
import { useAppContext } from '../hooks/useAppContext'
import { useToast } from '../hooks/useToast'
import walletService from '../services/walletService'
import { mockAPIService } from '../services/mockAPI'

export default function Checkout() {
  const { cart, currentSession, createSession, updateSessionStatus, clearCart, wallet, updateWallet, addOrder, getCartTotal } = useAppContext()
  const { success, error, info } = useToast()

  const [paymentMethod, setPaymentMethod] = useState('wallet')
  const [isProcessing, setIsProcessing] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [copiedSessionId, setCopiedSessionId] = useState(false)
  const [session, setSession] = useState(null)

  // Initialize session on component mount
  useEffect(() => {
    if (!currentSession) {
      const newSession = createSession()
      setSession(newSession)
      info('Shopping session created. Customer can scan the QR code in the store.')
    } else {
      setSession(currentSession)
    }
  }, [currentSession, createSession, info])

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8 pt-24">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-3xl font-bold text-neutral-900 mb-4">
            Your cart is empty
          </h1>
          <p className="text-neutral-600 mb-8">
            Add items to your cart before checking out
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-3 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    )
  }

  const cartTotal = getCartTotal()
  const formattedTotal = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(cartTotal)

  const handleCopySessionId = () => {
    navigator.clipboard.writeText(session?.id)
    setCopiedSessionId(true)
    success('Session ID copied to clipboard')
    setTimeout(() => setCopiedSessionId(false), 2000)
  }

  const handlePaymentProcess = async () => {
    setIsProcessing(true)

    try {
      // Process payment based on method
      const paymentResult = await walletService.processPayment(cartTotal, paymentMethod)

      if (paymentResult.success) {
        // Update session status to PAID
        updateSessionStatus('PAID')

        // Create order
        const order = await mockAPIService.createOrder(
          cart.map((item) => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            image: item.image,
          })),
          cartTotal,
          paymentMethod
        )

        // Save order
        addOrder(order)

        // Update wallet if needed
        if (paymentMethod === 'wallet') {
          const updatedWallet = walletService.getWallet()
          updateWallet(updatedWallet)
        }

        // Clear cart
        clearCart()

        // Show success
        success('Payment successful! Your order has been placed.')
        setOrderComplete(true)
      }
    } catch (err) {
      error('Payment failed. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Success State
  if (orderComplete) {
    return (
      <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="container-safe max-w-2xl mx-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-border p-12 text-center"
          >
            <div className="text-6xl mb-4">✅</div>
            <h1 className="text-3xl font-heading font-bold text-dark-text mb-2">
              Order Placed Successfully!
            </h1>
            <p className="text-secondary-text mb-8">
              Thank you for your purchase. Your order is being processed.
            </p>

            {session && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                <p className="text-blue-900 font-semibold mb-4">Session Verified</p>
                <SessionStatusBadge status="PAID" />
                <p className="text-blue-700 text-sm mt-4">
                  Session ID: <code className="font-mono">{session.id.slice(0, 12)}...</code>
                </p>
              </div>
            )}

            <div className="space-y-4">
              <Link
                to="/orders"
                className="inline-block px-8 py-3 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
              >
                View My Orders
              </Link>
              <br />
              <Link
                to="/"
                className="inline-block px-8 py-3 bg-gray-200 text-dark-text font-semibold rounded-lg hover:bg-gray-300 transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white py-12 px-4 sm:px-6 lg:px-8 pt-24">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-2">
          Checkout
        </h1>
        <p className="text-neutral-600 mb-8">
          Complete your purchase securely
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Checkout Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Session Information */}
            {session && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-primary-50 to-blue-50 border border-primary-200 rounded-lg p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-dark-text mb-2">
                      Shopping Session
                    </h3>
                    <p className="text-secondary-text text-sm">
                      Session ID: {session.id.split('-')[0]}...
                    </p>
                  </div>
                  <SessionStatusBadge status={session.status} />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleCopySessionId}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-primary-300 text-primary-600 rounded hover:bg-primary-50 transition-colors"
                  >
                    {copiedSessionId ? (
                      <>
                        <Check size={16} />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy size={16} />
                        Copy ID
                      </>
                    )}
                  </button>
                </div>

                {/* QR Code */}
                <div className="mt-4 flex justify-center p-4 bg-white rounded-lg border border-primary-200">
                  <QRCodeCanvas
                    value={session.qrData}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <p className="text-center text-xs text-secondary-text mt-2">
                  Share or scan at store for verification
                </p>
              </motion.div>
            )}

            {/* Payment Method Selection */}
            <div className="bg-white border border-neutral-200 rounded-lg p-6">
              <PaymentSelection selected={paymentMethod} onSelect={setPaymentMethod} />
            </div>

            {/* Payment Info */}
            {paymentMethod === 'wallet' && wallet && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-blue-800 text-sm">
                  <strong>Available Balance:</strong>{' '}
                  {new Intl.NumberFormat('en-IN', {
                    style: 'currency',
                    currency: 'INR',
                  }).format(wallet.balance)}
                </p>
                {wallet.balance < cartTotal && (
                  <p className="text-orange-600 text-sm mt-2">
                    ⚠️ Insufficient balance. Please add money to your wallet.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div>
            <div className="bg-stone-50 rounded-lg p-6 border border-neutral-200 sticky top-24">
              <h2 className="text-xl font-semibold text-neutral-900 mb-6">
                Order Summary
              </h2>

              {/* Items */}
              <div className="mb-6 pb-6 border-b border-neutral-300">
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-neutral-600">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-medium text-neutral-900">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-neutral-600">
                  <span>Subtotal</span>
                  <span>{formattedTotal}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Shipping</span>
                  <span className="text-green-600 font-semibold">Free</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Tax</span>
                  <span>Included</span>
                </div>
                <div className="border-t border-neutral-300 pt-3 mt-3">
                  <div className="flex justify-between font-semibold text-neutral-900 text-lg">
                    <span>Total</span>
                    <span>{formattedTotal}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={handlePaymentProcess}
                  disabled={
                    isProcessing ||
                    (paymentMethod === 'wallet' && wallet && wallet.balance < cartTotal)
                  }
                  className="w-full px-4 py-3 text-white rounded-lg hover:transition-colors font-semibold bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {isProcessing ? 'Processing...' : 'Complete Payment'}
                </button>
                <Link
                  to="/cart"
                  className="w-full px-4 py-3 text-dark-text rounded-lg hover:bg-gray-100 font-semibold bg-white border border-neutral-200 text-center transition-colors"
                >
                  Back to Cart
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
