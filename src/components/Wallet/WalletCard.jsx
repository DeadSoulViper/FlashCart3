import { Wallet as WalletIcon, CreditCard as CreditCardIcon, Plus } from 'lucide-react'
import { useState } from 'react'
import { useAppContext } from '../../hooks/useAppContext'
import { useToast } from '../../hooks/useToast'
import walletService from '../../services/walletService'

export default function WalletCard() {
  const { wallet, updateWallet } = useAppContext()
  const { success, error } = useToast()
  const [showAddMoney, setShowAddMoney] = useState(false)
  const [amount, setAmount] = useState('')

  if (!wallet) {
    return <div className="text-center py-8">Loading wallet...</div>
  }

  const handleAddMoney = () => {
    const addAmount = parseFloat(amount)
    if (!addAmount || addAmount <= 0) {
      error('Please enter a valid amount')
      return
    }

    const updatedWallet = walletService.addMoney(addAmount)
    updateWallet(updatedWallet)
    success(`₹${addAmount} added to wallet`)
    setAmount('')
    setShowAddMoney(false)
  }

  const formattedBalance = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(wallet.balance)

  return (
    <div className="bg-gradient-to-br from-primary-500 to-primary-600 text-white rounded-xl p-8 shadow-lg">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <WalletIcon size={28} />
          <div>
            <p className="text-primary-100 text-sm">Available Balance</p>
            <p className="text-3xl font-heading font-bold">{formattedBalance}</p>
          </div>
        </div>
        <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
          <CreditCardIcon size={24} />
        </div>
      </div>

      {!showAddMoney ? (
        <button
          onClick={() => setShowAddMoney(true)}
          className="w-full flex items-center justify-center gap-2 bg-white/20 hover:bg-white/30 text-white font-semibold py-2 rounded-lg transition-all"
        >
          <Plus size={20} />
          Add Money
        </button>
      ) : (
        <div className="bg-white/10 rounded-lg p-4 space-y-3">
          <input
            type="number"
            placeholder="Enter amount (₹)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-white/20 border border-white/30 px-3 py-2 rounded-lg text-white placeholder-white/50 focus:outline-none focus:border-white"
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddMoney}
              className="flex-1 bg-white text-primary-600 font-semibold py-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Add
            </button>
            <button
              onClick={() => setShowAddMoney(false)}
              className="flex-1 bg-white/20 text-white font-semibold py-2 rounded-lg hover:bg-white/30 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <p className="text-primary-100 text-xs mt-4 text-center">
        Last updated: {new Date(wallet.lastUpdated).toLocaleTimeString()}
      </p>
    </div>
  )
}
