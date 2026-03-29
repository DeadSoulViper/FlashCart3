import { useAppContext } from '../hooks/useAppContext'
import walletService from '../services/walletService'
import WalletCard from '../components/Wallet/WalletCard'
import TransactionList from '../components/Wallet/TransactionList'

export default function Wallet() {
  const { wallet } = useAppContext()
  const transactions = walletService.getTransactions()

  return (
    <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="container-safe">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-heading font-bold text-dark-text mb-2">
            My Wallet
          </h1>
          <p className="text-secondary-text text-lg">
            Manage your balance and view transaction history
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Wallet Card */}
          <div className="lg:col-span-1">
            <WalletCard />
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-border p-8">
              <h2 className="text-2xl font-heading font-bold text-dark-text mb-6">
                Transaction History
              </h2>
              <TransactionList transactions={transactions} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
