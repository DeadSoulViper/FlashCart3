// Mock wallet service with local storage persistence
class WalletService {
  constructor() {
    this.storageKey = 'flashcart_wallet'
    this.transactionKey = 'flashcart_transactions'
  }

  getWallet() {
    const stored = localStorage.getItem(this.storageKey)
    return stored ? JSON.parse(stored) : this.initializeWallet()
  }

  initializeWallet() {
    const wallet = {
      balance: 5000, // Starting balance
      currency: 'INR',
      lastUpdated: new Date().toISOString(),
    }
    localStorage.setItem(this.storageKey, JSON.stringify(wallet))
    return wallet
  }

  addMoney(amount) {
    const wallet = this.getWallet()
    wallet.balance += amount
    wallet.lastUpdated = new Date().toISOString()
    localStorage.setItem(this.storageKey, JSON.stringify(wallet))
    
    // Record transaction
    this.addTransaction({
      type: 'CREDIT',
      amount,
      description: 'Added money to wallet',
      status: 'COMPLETED',
    })

    return wallet
  }

  deductMoney(amount, transactionId) {
    const wallet = this.getWallet()
    if (wallet.balance >= amount) {
      wallet.balance -= amount
      wallet.lastUpdated = new Date().toISOString()
      localStorage.setItem(this.storageKey, JSON.stringify(wallet))

      // Record transaction
      this.addTransaction({
        type: 'DEBIT',
        amount,
        description: `Payment - Transaction ${transactionId.slice(0, 8)}`,
        status: 'COMPLETED',
      })

      return { success: true, wallet }
    }
    return { success: false, error: 'Insufficient balance' }
  }

  getTransactions() {
    const stored = localStorage.getItem(this.transactionKey)
    return stored ? JSON.parse(stored) : []
  }

  addTransaction(transaction) {
    const transactions = this.getTransactions()
    const newTransaction = {
      id: `txn_${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...transaction,
    }
    transactions.unshift(newTransaction)
    localStorage.setItem(this.transactionKey, JSON.stringify(transactions))
    return newTransaction
  }

  // Mock async payment
  async processPayment(amount, paymentMethod = 'wallet') {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (paymentMethod === 'wallet') {
          const result = this.deductMoney(amount, `txn_${Date.now()}`)
          resolve(result)
        } else {
          // Mock success for UPI and Card
          resolve({
            success: true,
            transactionId: `${paymentMethod}_${Date.now()}`,
            timestamp: new Date().toISOString(),
          })
        }
      }, 1000)
    })
  }
}

export default new WalletService()
