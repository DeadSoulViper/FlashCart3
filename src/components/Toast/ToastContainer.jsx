import { AnimatePresence } from 'framer-motion'
import Toast from './Toast'
import { useToast } from '../../hooks/useToast'

export default function ToastContainer() {
  const { toasts, dismiss } = useToast()

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <Toast
              id={toast.id}
              message={toast.message}
              type={toast.type}
              onDismiss={dismiss}
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  )
}
