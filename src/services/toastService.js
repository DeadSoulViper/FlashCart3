// Toast service for managing notifications
class ToastService {
  constructor() {
    this.listeners = []
    this.toasts = {}
    this.counter = 0
  }

  subscribe(callback) {
    this.listeners.push(callback)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== callback)
    }
  }

  show(message, type = 'info', duration = 3000) {
    const id = `toast_${++this.counter}`
    const toast = {
      id,
      message,
      type, // 'success', 'error', 'info', 'warning'
      duration,
    }

    this.toasts[id] = toast
    this.listeners.forEach((callback) => callback(this.getToasts()))

    if (duration > 0) {
      setTimeout(() => {
        this.dismiss(id)
      }, duration)
    }

    return id
  }

  dismiss(id) {
    delete this.toasts[id]
    this.listeners.forEach((callback) => callback(this.getToasts()))
  }

  getToasts() {
    return Object.values(this.toasts)
  }

  success(message, duration) {
    return this.show(message, 'success', duration)
  }

  error(message, duration) {
    return this.show(message, 'error', duration)
  }

  info(message, duration) {
    return this.show(message, 'info', duration)
  }

  warning(message, duration) {
    return this.show(message, 'warning', duration)
  }
}

export default new ToastService()
