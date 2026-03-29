export default function TransactionList({ transactions = [] }) {
  if (transactions.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg">
        <p className="text-secondary-text">No transactions yet</p>
      </div>
    )
  }

  const getTransactionStyle = (type) => {
    return type === 'CREDIT'
      ? { color: 'text-green-600', symbol: '+' }
      : { color: 'text-red-600', symbol: '-' }
  }

  const getRelativeTime = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const seconds = Math.floor((now - date) / 1000)
    
    if (seconds < 60) return 'just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  return (
    <div className="space-y-3">
      {transactions.map((txn) => {
        const style = getTransactionStyle(txn.type)
        const formattedAmount = new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          minimumFractionDigits: 0,
        }).format(txn.amount)

        return (
          <div
            key={txn.id}
            className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="flex-1">
              <p className="font-medium text-dark-text">{txn.description}</p>
              <p className="text-sm text-secondary-text">
                {getRelativeTime(txn.timestamp)}
              </p>
            </div>
            <div className="text-right">
              <p className={`font-semibold ${style.color}`}>
                {style.symbol}₹{txn.amount}
              </p>
              <p className="text-xs text-secondary-text">{txn.status}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
