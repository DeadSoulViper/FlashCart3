import { useState } from 'react'
import { CheckCircle2, AlertCircle, Clock } from 'lucide-react'
import { useToast } from '../hooks/useToast'
import sessionService from '../services/sessionService'
import SessionStatusBadge from '../components/SessionStatusBadge'

export default function StoreVerification() {
  const [sessionId, setSessionId] = useState('')
  const [verifiedSession, setVerifiedSession] = useState(null)
  const [isVerifying, setIsVerifying] = useState(false)
  const { success, error, warning } = useToast()

  const handleVerifySession = async () => {
    if (!sessionId.trim()) {
      warning('Please enter a session ID')
      return
    }

    setIsVerifying(true)
    try {
      const result = await sessionService.verifySession(sessionId)
      if (result.valid) {
        const verifiedSessionData = {
          id: sessionId,
          status: 'VERIFIED',
          verifiedAt: result.verifiedAt,
          message: 'Session verified successfully!',
        }
        setVerifiedSession(verifiedSessionData)
        success('Session verified successfully! Customer can complete their purchase.')
        setSessionId('')
      }
    } catch (err) {
      error('Session verification failed. Please check the ID.')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleReset = () => {
    setVerifiedSession(null)
    setSessionId('')
  }

  return (
    <div className="min-h-screen bg-background pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="container-safe">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl sm:text-5xl font-heading font-bold text-dark-text mb-2">
            Store Verification
          </h1>
          <p className="text-secondary-text text-lg">
            Verify customer shopping sessions
          </p>
        </div>

        <div className="max-w-2xl mx-auto">
          {/* Verification Form */}
          <div className="bg-white rounded-xl border border-border p-8 mb-8">
            <h2 className="text-2xl font-heading font-bold text-dark-text mb-6">
              Verify Session
            </h2>

            <div className="space-y-4">
              {/* Session ID Input */}
              <div>
                <label className="block text-sm font-semibold text-dark-text mb-2">
                  Session ID
                </label>
                <input
                  type="text"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  placeholder="Paste session ID or scan QR code"
                  className="w-full px-4 py-2.5 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  disabled={isVerifying}
                />
                <p className="text-secondary-text text-xs mt-2">
                  Format: FlashCart_UUIDV4 or scan from the app
                </p>
              </div>

              {/* Verify Button */}
              <button
                onClick={handleVerifySession}
                disabled={isVerifying || !sessionId.trim()}
                className="w-full px-6 py-3 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {isVerifying ? (
                  <>
                    <Clock size={18} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    Verify Session
                  </>
                )}
              </button>
            </div>

            {/* Info Box */}
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-800 text-sm">
                ℹ️ <strong>Staff Instructions:</strong> Scan the QR code from the customer's
                app or manually enter their session ID to verify the shopping session and
                complete the transaction.
              </p>
            </div>
          </div>

          {/* Verified Session Display */}
          {verifiedSession && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200 p-8">
              <div className="flex items-start gap-4 mb-6">
                <CheckCircle2 className="w-8 h-8 text-green-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="text-2xl font-heading font-bold text-green-900 mb-2">
                    Session Verified
                  </h3>
                  <p className="text-green-700">
                    The customer session has been successfully verified and is ready for
                    checkout.
                  </p>
                </div>
              </div>

              {/* Verified Session Details */}
              <div className="space-y-3 mb-6 bg-white rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <span className="text-secondary-text font-semibold">Session ID</span>
                  <span className="font-mono text-dark-text text-sm font-bold">
                    {verifiedSession.id}
                  </span>
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-secondary-text font-semibold">Status</span>
                  <SessionStatusBadge status={verifiedSession.status} />
                </div>
                <div className="flex justify-between items-start">
                  <span className="text-secondary-text font-semibold">Verified At</span>
                  <span className="text-dark-text text-sm">
                    {new Date(verifiedSession.verifiedAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Success Message */}
              <div className="bg-green-100 border border-green-300 rounded-lg p-4 mb-6">
                <p className="text-green-800 font-semibold text-center">
                  ✓ Customer can now complete their purchase
                </p>
              </div>

              {/* Reset Button */}
              <button
                onClick={handleReset}
                className="w-full px-6 py-2.5 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors"
              >
                Verify Another Session
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
