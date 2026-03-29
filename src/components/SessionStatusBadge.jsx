import { CheckCircle, Clock, AlertCircle } from 'lucide-react'

export default function SessionStatusBadge({ status = 'ACTIVE' }) {
  const statusConfig = {
    ACTIVE: {
      bg: 'bg-blue-100',
      text: 'text-blue-800',
      label: 'Active',
      icon: Clock,
    },
    PAID: {
      bg: 'bg-yellow-100',
      text: 'text-yellow-800',
      label: 'Payment Complete',
      icon: CheckCircle,
    },
    VERIFIED: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      label: 'Verified',
      icon: CheckCircle,
    },
  }

  const config = statusConfig[status] || statusConfig.ACTIVE
  const Icon = config.icon

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bg}`}>
      <Icon className={`${config.text} w-4 h-4`} />
      <span className={`${config.text} text-sm font-medium`}>{config.label}</span>
    </div>
  )
}
