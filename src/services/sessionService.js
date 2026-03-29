import { v4 as uuidv4 } from 'uuid'

class SessionService {
  generateSessionId() {
    return uuidv4()
  }

  generateQRCodeData(sessionId) {
    // Format: FlashCart_SESSION_ID_TIMESTAMP
    const timestamp = new Date().toISOString()
    return `FlashCart:${sessionId}:${timestamp}`
  }

  createSession(sessionId = null) {
    const id = sessionId || this.generateSessionId()
    return {
      id,
      status: 'ACTIVE',
      qrData: this.generateQRCodeData(id),
      createdAt: new Date().toISOString(),
      paidAt: null,
      verifiedAt: null,
      items: [],
      totalAmount: 0,
    }
  }

  updateSessionStatus(session, newStatus) {
    const updated = { ...session, status: newStatus }
    if (newStatus === 'PAID') {
      updated.paidAt = new Date().toISOString()
    }
    if (newStatus === 'VERIFIED') {
      updated.verifiedAt = new Date().toISOString()
    }
    return updated
  }

  // Mock async function for real backend compatibility
  async verifySession(sessionId) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          valid: true,
          sessionId,
          verifiedAt: new Date().toISOString(),
        })
      }, 500)
    })
  }
}

export default new SessionService()
