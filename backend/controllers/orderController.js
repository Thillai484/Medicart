const supabase = require('../config/supabase');
const { processCartCalculation } = require('../services/billingService');

const SESSION_TTL_SECONDS = 60;

/* ------------------------------------------------------------------ */
/* GET /api/orders  — list all orders for the current user            */
/* ------------------------------------------------------------------ */
async function listOrders(req, res) {
  try {
    const { status } = req.query; // optional: paid | awaiting_payment | failed | cancelled
    let query = supabase
      .from('orders')
      .select(`
        id, status, subtotal, discount_pct, discount_amount,
        delivery_fee, total, created_at,
        order_items ( id, name, unit_price, quantity, item_total )
      `)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (status && status !== 'all') query = query.eq('status', status);

    const { data: orders, error } = await query;
    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, orders: orders || [] });
  } catch (err) {
    console.error('listOrders error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* POST /api/orders  — create order from current cart                  */
/* ------------------------------------------------------------------ */
async function createOrder(req, res) {
  try {
    const userId = req.user.id;

    // 1. Load the user's cart items
    const { data: cart, error: cartErr } = await supabase
      .from('carts').select('id').eq('user_id', userId).single();

    if (cartErr || !cart) {
      return res.status(400).json({ success: false, error: 'No cart found' });
    }

    const { data: cartItems, error: itemsErr } = await supabase
      .from('cart_items')
      .select('medicine_id, quantity')
      .eq('cart_id', cart.id);

    if (itemsErr) throw new Error(itemsErr.message);
    if (!cartItems || cartItems.length === 0) {
      return res.status(400).json({ success: false, error: 'Cart is empty' });
    }

    // 2. Calculate billing (server-side, DB prices only)
    const billingInput = cartItems.map(i => ({
      medicineId: i.medicine_id,
      quantity:   i.quantity,
    }));

    const billing = await processCartCalculation(billingInput);

    // 3. Create the order record
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert({
        user_id:         userId,
        status:          'awaiting_payment',
        subtotal:        billing.subtotal,
        discount_pct:    billing.discountPercent,
        discount_amount: billing.discountAmount,
        delivery_fee:    billing.deliveryFee,
        total:           billing.total,
      })
      .select('id, total, status')
      .single();

    if (orderErr) throw new Error(orderErr.message);

    // 4. Insert order items
    const orderItemRows = billing.itemBreakdown.map(item => ({
      order_id:   order.id,
      medicine_id: item.medicineId,
      name:        item.name,
      unit_price:  item.unitPrice,
      quantity:    item.quantity,
      item_total:  item.itemTotal,
    }));

    const { error: oiErr } = await supabase.from('order_items').insert(orderItemRows);
    if (oiErr) throw new Error(oiErr.message);

    return res.status(201).json({
      success: true,
      orderId:  order.id,
      total:    billing.total,
      billing,
    });
  } catch (err) {
    console.error('createOrder error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* GET /api/orders/:orderId                                            */
/* ------------------------------------------------------------------ */
async function getOrder(req, res) {
  try {
    const { orderId } = req.params;

    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        id, status, subtotal, discount_pct, discount_amount, delivery_fee, total, created_at,
        order_items ( id, medicine_id, name, unit_price, quantity, item_total )
      `)
      .eq('id', orderId)
      .eq('user_id', req.user.id)
      .single();

    if (error || !order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    return res.status(200).json({ success: true, order });
  } catch (err) {
    console.error('getOrder error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* POST /api/orders/payment-session  — create/renew payment session   */
/* ------------------------------------------------------------------ */
async function createPaymentSession(req, res) {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ success: false, error: 'orderId is required' });

    // Verify order belongs to this user
    const { data: order, error: oe } = await supabase
      .from('orders')
      .select('id, total, status')
      .eq('id', orderId)
      .eq('user_id', req.user.id)
      .single();

    if (oe || !order) return res.status(404).json({ success: false, error: 'Order not found' });
    if (order.status === 'paid') return res.status(400).json({ success: false, error: 'Order already paid' });

    // Expire any existing active session for this order
    await supabase
      .from('payment_sessions')
      .update({ status: 'expired' })
      .eq('order_id', orderId)
      .eq('status', 'active');

    // Create new session with TTL
    const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

    const { data: session, error: se } = await supabase
      .from('payment_sessions')
      .insert({
        order_id:   orderId,
        amount:     order.total,
        status:     'active',
        expires_at: expiresAt,
      })
      .select('id, amount, expires_at, status')
      .single();

    if (se) throw new Error(se.message);

    // Build a demo QR data payload (in production: Razorpay order_id or UPI string)
    const qrPayload = `upi://pay?pa=medicart@demo&pn=MediCart&am=${order.total}&tn=Order-${orderId.slice(0,8)}&cu=INR`;

    return res.status(201).json({
      success: true,
      session: {
        sessionId:  session.id,
        orderId,
        amount:     session.amount,
        expiresAt:  session.expires_at,
        expiresInSeconds: SESSION_TTL_SECONDS,
        qrPayload,
        demoMode: true,
      },
    });
  } catch (err) {
    console.error('createPaymentSession error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* POST /api/orders/verify-payment  — simulate/verify payment         */
/* ------------------------------------------------------------------ */
async function verifyPayment(req, res) {
  try {
    const { sessionId, action } = req.body;
    // action: 'simulate_success' | 'simulate_fail'

    if (!sessionId) return res.status(400).json({ success: false, error: 'sessionId required' });

    const { data: session, error: se } = await supabase
      .from('payment_sessions')
      .select('id, order_id, amount, status, expires_at')
      .eq('id', sessionId)
      .single();

    if (se || !session) return res.status(404).json({ success: false, error: 'Session not found' });

    // Check expiry
    if (new Date(session.expires_at) < new Date()) {
      await supabase.from('payment_sessions').update({ status: 'expired' }).eq('id', sessionId);
      return res.status(400).json({ success: false, error: 'Payment session expired. Please generate a new QR code.' });
    }

    if (session.status !== 'active') {
      return res.status(400).json({ success: false, error: `Session is ${session.status}` });
    }

    // Verify order belongs to requesting user
    const { data: order } = await supabase
      .from('orders').select('id, user_id').eq('id', session.order_id).single();

    if (!order || order.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    if (action === 'simulate_success') {
      // Mark session complete and order paid
      await supabase.from('payment_sessions').update({ status: 'completed' }).eq('id', sessionId);
      await supabase.from('orders').update({ status: 'paid' }).eq('id', session.order_id);

      // Clear the user's cart after successful payment
      const { data: cart } = await supabase.from('carts').select('id').eq('user_id', req.user.id).single();
      if (cart) await supabase.from('cart_items').delete().eq('cart_id', cart.id);

      return res.status(200).json({
        success: true,
        message: 'Payment confirmed (demo)',
        orderId: session.order_id,
        amount:  session.amount,
        demoMode: true,
      });
    } else {
      await supabase.from('payment_sessions').update({ status: 'failed' }).eq('id', sessionId);
      await supabase.from('orders').update({ status: 'failed' }).eq('id', session.order_id);
      return res.status(200).json({ success: false, message: 'Payment failed (demo)', demoMode: true });
    }
  } catch (err) {
    console.error('verifyPayment error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { listOrders, createOrder, getOrder, createPaymentSession, verifyPayment };
