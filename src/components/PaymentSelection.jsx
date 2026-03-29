import { CreditCard, Smartphone, Wallet as WalletIcon, Check } from 'lucide-react'
import { motion } from 'framer-motion'

export default function PaymentSelection({ selected, onSelect }) {
  const methods = [
    {
      id: 'wallet',
      name: 'Wallet',
      description: 'Use your FlashCart wallet',
      icon: WalletIcon,
      color: 'from-primary-500 to-primary-600',
    },
    {
      id: 'upi',
      name: 'UPI',
      description: 'Google Pay, PhonePe, etc.',
      icon: Smartphone,
      color: 'from-purple-500 to-purple-600',
    },
    {
      id: 'card',
      name: 'Credit/Debit Card',
      description: 'Visa, Mastercard, RuPay',
      icon: CreditCard,
      color: 'from-blue-500 to-blue-600',
    },
  ]

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-heading font-semibold text-dark-text mb-4">
        Select Payment Method
      </h3>
      <div className="grid gap-3">
        {methods.map((method) => {
          const Icon = method.icon
          const isSelected = selected === method.id

          return (
            <motion.button
              key={method.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(method.id)}
              className={`relative p-4 rounded-lg border-2 transition-all text-left ${
                isSelected
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-border bg-white hover:border-primary-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-lg bg-gradient-to-br ${method.color} flex items-center justify-center text-white flex-shrink-0`}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-dark-text">{method.name}</p>
                    <p className="text-sm text-secondary-text">{method.description}</p>
                  </div>
                </div>
                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-6 h-6 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0"
                  >
                    <Check size={16} className="text-white" />
                  </motion.div>
                )}
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
