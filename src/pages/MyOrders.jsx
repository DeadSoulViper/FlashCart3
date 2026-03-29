import { ShoppingBag, Calendar, Package, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { useAppContext } from '../hooks/useAppContext'

export default function MyOrders() {
  const { orders } = useAppContext()

  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="container-safe">
          <div className="mb-12">
            <h1 className="text-4xl sm:text-5xl font-heading font-bold text-dark-text mb-2">
              My Orders
            </h1>
            <p className="text-secondary-text text-lg">
              Track your purchases and order history
            </p>
          </div>

          <div className="bg-white rounded-xl border border-dashed border-border p-12 text-center">
            <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-heading font-bold text-dark-text mb-2">
              No Orders Yet
            </h2>
            <p className="text-secondary-text mb-6">
              Start shopping to see your orders here
            </p>
            <a
              href="/"
              className="inline-block px-6 py-2.5 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 transition-colors"
            >
              Continue Shopping
            </a>
          </div>
        </div>
      </div>
    )
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  const formatPrice = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount)

  return (
    <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="container-safe">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-heading font-bold text-dark-text mb-2">
            My Orders
          </h1>
          <p className="text-secondary-text text-lg">
            You have {orders.length} order{orders.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Orders Grid */}
        <motion.div
          className="grid gap-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {orders.map((order) => (
            <motion.div
              key={order.id}
              variants={itemVariants}
              className="bg-white rounded-xl border border-border p-6 hover:shadow-lg transition-shadow"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Order ID & Date */}
                <div>
                  <p className="text-secondary-text text-sm font-semibold uppercase">
                    Order ID
                  </p>
                  <p className="text-dark-text font-mono text-sm font-bold mt-1">
                    {order.id}
                  </p>
                  <p className="text-secondary-text text-xs mt-2 flex items-center gap-1">
                    <Calendar size={14} />
                    {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {/* Items */}
                <div>
                  <p className="text-secondary-text text-sm font-semibold uppercase">
                    Items
                  </p>
                  <div className="mt-2 space-y-1">
                    {order.items.slice(0, 2).map((item, idx) => (
                      <p key={idx} className="text-dark-text text-sm">
                        {item.quantity}x {item.name}
                      </p>
                    ))}
                    {order.items.length > 2 && (
                      <p className="text-secondary-text text-xs">
                        +{order.items.length - 2} more items
                      </p>
                    )}
                  </div>
                </div>

                {/* Payment Method & Amount */}
                <div>
                  <p className="text-secondary-text text-sm font-semibold uppercase">
                    Payment
                  </p>
                  <p className="text-dark-text font-semibold mt-1">
                    {formatPrice(order.totalAmount)}
                  </p>
                  <p className="text-secondary-text text-xs mt-1 capitalize">
                    via {order.paymentMethod}
                  </p>
                </div>

                {/* Status */}
                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-secondary-text text-sm font-semibold uppercase">
                      Status
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1 px-3 py-1 bg-green-100 rounded-full">
                      <Package size={14} className="text-green-600" />
                      <span className="text-green-700 text-sm font-medium">
                        {order.status}
                      </span>
                    </div>
                  </div>
                  <button className="text-primary-500 hover:text-primary-600 font-semibold text-sm flex items-center gap-1 mt-2">
                    View Details <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
