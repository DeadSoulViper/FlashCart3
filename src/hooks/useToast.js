import { useEffect, useState } from 'react'
import toastService from '../services/toastService'

export function useToast() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    const unsubscribe = toastService.subscribe(setToasts)
    return unsubscribe
  }, [])

  return {
    toasts,
    show: (message, type, duration) => toastService.show(message, type, duration),
    success: (message, duration) => toastService.success(message, duration),
    error: (message, duration) => toastService.error(message, duration),
    info: (message, duration) => toastService.info(message, duration),
    warning: (message, duration) => toastService.warning(message, duration),
    dismiss: (id) => toastService.dismiss(id),
  }
}
