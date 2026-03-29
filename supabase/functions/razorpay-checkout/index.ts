import { createClient } from 'npm:@supabase/supabase-js@2'
import { createHmac } from 'node:crypto'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const razorpayKeyId = Deno.env.get('RAZORPAY_KEY_ID') ?? ''
const razorpayKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET') ?? ''

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function getAuthClient(req: Request) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: req.headers.get('Authorization') ?? '',
      },
    },
  })
}

function getServiceClient() {
  return createClient(supabaseUrl, supabaseServiceRoleKey)
}

async function createRazorpayOrder(amount: number, receipt: string, sessionId: string) {
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${razorpayKeyId}:${razorpayKeySecret}`)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount,
      currency: 'INR',
      receipt,
      notes: {
        session_id: sessionId,
      },
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error?.description || 'Unable to create Razorpay order')
  }
  return data
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      throw new Error('Supabase function secrets are incomplete')
    }
    if (!razorpayKeyId || !razorpayKeySecret) {
      throw new Error('Razorpay secrets are missing')
    }

    const authClient = getAuthClient(req)
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser()

    if (authError || !user) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const serviceClient = getServiceClient()
    const body = await req.json()

    if (body.action === 'create-order') {
      const sessionId = body.sessionId as string
      const { data: session, error: sessionError } = await serviceClient
        .from('shopping_sessions')
        .select('id, status, total_amount, item_count, gateway_order_id, user_id')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (sessionError) throw sessionError
      if (!session) throw new Error('Shopping session not found')
      if (session.status !== 'ACTIVE') throw new Error('Only active sessions can be paid')

      const { data: cartItems, error: cartError } = await serviceClient
        .from('cart_items')
        .select('quantity, unit_price')
        .eq('session_id', sessionId)

      if (cartError) throw cartError

      const computedAmount = Math.round(
        (cartItems || []).reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0) * 100,
      )

      if (!computedAmount) throw new Error('Your cart is empty')

      if (session.gateway_order_id) {
        const { data: profile } = await serviceClient
          .from('profiles')
          .select('full_name, phone')
          .eq('id', user.id)
          .maybeSingle()

        return json({
          orderId: session.gateway_order_id,
          amount: computedAmount,
          currency: 'INR',
          keyId: razorpayKeyId,
          prefill: {
            name: profile?.full_name || user.user_metadata?.full_name || '',
            email: user.email || '',
            contact: profile?.phone || user.user_metadata?.phone || '',
          },
        })
      }

      const receipt = `fc_${sessionId.replaceAll('-', '').slice(0, 24)}`
      const order = await createRazorpayOrder(computedAmount, receipt, sessionId)

      const { error: updateError } = await serviceClient
        .from('shopping_sessions')
        .update({
          payment_provider: 'razorpay',
          gateway_order_id: order.id,
        })
        .eq('id', sessionId)
        .eq('user_id', user.id)

      if (updateError) throw updateError

      const { data: profile } = await serviceClient
        .from('profiles')
        .select('full_name, phone')
        .eq('id', user.id)
        .maybeSingle()

      return json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayKeyId,
        prefill: {
          name: profile?.full_name || user.user_metadata?.full_name || '',
          email: user.email || '',
          contact: profile?.phone || user.user_metadata?.phone || '',
        },
      })
    }

    if (body.action === 'verify-payment') {
      const sessionId = body.sessionId as string
      const razorpayOrderId = body.razorpayOrderId as string
      const razorpayPaymentId = body.razorpayPaymentId as string
      const razorpaySignature = body.razorpaySignature as string

      if (!sessionId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        throw new Error('Payment verification payload is incomplete')
      }

      const { data: session, error: sessionError } = await serviceClient
        .from('shopping_sessions')
        .select('id, user_id, status, total_amount, gateway_order_id')
        .eq('id', sessionId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (sessionError) throw sessionError
      if (!session) throw new Error('Shopping session not found')
      if (session.gateway_order_id !== razorpayOrderId) throw new Error('Razorpay order mismatch')

      const signature = createHmac('sha256', razorpayKeySecret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest('hex')

      if (signature !== razorpaySignature) {
        throw new Error('Razorpay signature verification failed')
      }

      const { data: existingPayment, error: paymentLookupError } = await serviceClient
        .from('payment_transactions')
        .select('id, payment_reference, gateway_payment_id')
        .eq('session_id', sessionId)
        .maybeSingle()

      if (paymentLookupError) throw paymentLookupError

      if (existingPayment) {
        if (
          existingPayment.payment_reference === razorpayPaymentId ||
          existingPayment.gateway_payment_id === razorpayPaymentId
        ) {
          return json({
            verified: true,
            sessionId,
            paymentReference: razorpayPaymentId,
          })
        }
        throw new Error('This shopping session has already been paid')
      }

      const { error: insertPaymentError } = await serviceClient.from('payment_transactions').insert({
        session_id: sessionId,
        user_id: user.id,
        payment_method: 'razorpay',
        payment_provider: 'razorpay',
        payment_reference: razorpayPaymentId,
        gateway_order_id: razorpayOrderId,
        gateway_payment_id: razorpayPaymentId,
        gateway_signature: razorpaySignature,
        amount: session.total_amount,
        status: 'completed',
      })

      if (insertPaymentError) throw insertPaymentError

      const { error: updateSessionError } = await serviceClient
        .from('shopping_sessions')
        .update({
          status: 'PAID',
          payment_provider: 'razorpay',
          payment_reference: razorpayPaymentId,
          checked_out_at: new Date().toISOString(),
        })
        .eq('id', sessionId)
        .eq('user_id', user.id)

      if (updateSessionError) throw updateSessionError

      await serviceClient.from('notifications').insert({
        user_id: user.id,
        title: 'Payment successful',
        message: `Razorpay payment ${razorpayPaymentId} was verified successfully.`,
        type: 'success',
      })

      return json({
        verified: true,
        sessionId,
        paymentReference: razorpayPaymentId,
      })
    }

    return json({ error: 'Unsupported action' }, 400)
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 400)
  }
})
