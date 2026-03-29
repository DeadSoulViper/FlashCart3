import { AlertCircle, CheckCircle, Info, AlertTriangle, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

function Toast({ id, message, type = 'info', onDismiss }) {
  const colors = {
    success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-500' },
    error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-500' },
    info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-500' },
    warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', icon: 'text-yellow-500' },
  }

  const color = colors[type] || colors.info

  const IconComponent = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  }[type]

  return (
    <motion.div
      initial={{ opacity: 0, x: 400, y: 0 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 400, y: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className={`flex items-start gap-3 ${color.bg} border ${color.border} rounded-lg p-4 shadow-lg max-w-md`}
    >
      <IconComponent className={`${color.icon} flex-shrink-0 w-5 h-5 mt-0.5`} />
      <div className="flex-1">
        <p className={`${color.text} font-medium`}>{message}</p>
      </div>
      <button
        onClick={() => onDismiss(id)}
        className={`flex-shrink-0 ${color.text} hover:opacity-70 transition-opacity`}
      >
        <X size={18} />
      </button>
    </motion.div>
  )
}

export default Toast
