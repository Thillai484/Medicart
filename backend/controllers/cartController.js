const supabase = require('../config/supabase');
const { processCartCalculation } = require('../services/billingService');

/* ------------------------------------------------------------------ */
/* Helpers                                                              */
/* ------------------------------------------------------------------ */

/** Find the user's cart; create one if it does not exist. */
async function getOrCreateCart(userId) {
  let { data: cart, error } = await supabase
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (error && error.code === 'PGRST116') {
    const { data: newCart, error: ce } = await supabase
      .from('carts')
      .insert({ user_id: userId })
      .select('id')
      .single();
    if (ce) throw new Error(ce.message);
    return newCart;
  }
  if (error) throw new Error(error.message);
  return cart;
}

/* ------------------------------------------------------------------ */
/* POST /api/cart/calculate  (public – no auth required)               */
/* ------------------------------------------------------------------ */
async function calculateCart(req, res) {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Request body must contain a non-empty "items" array' });
    }

    for (const item of items) {
      if (typeof item.medicineId !== 'number' || item.medicineId <= 0) {
        return res.status(400).json({ success: false, error: `Invalid medicineId: ${item.medicineId}` });
      }
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        return res.status(400).json({ success: false, error: `Invalid quantity for medicineId ${item.medicineId}` });
      }
    }

    const billing = await processCartCalculation(items);
    return res.status(200).json({ success: true, ...billing });
  } catch (err) {
    console.error('calculateCart error:', err.message);
    return res.status(400).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* GET /api/cart                                                        */
/* ------------------------------------------------------------------ */
async function getCart(req, res) {
  try {
    const cart = await getOrCreateCart(req.user.id);

    const { data: items, error } = await supabase
      .from('cart_items')
      .select(`
        id,
        quantity,
        medicine_id,
        medicines (
          id, name, description, category, brand,
          image_url, price, stock, prescription_required
        )
      `)
      .eq('cart_id', cart.id)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, cartId: cart.id, items: items || [] });
  } catch (err) {
    console.error('getCart error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* POST /api/cart/items                                                 */
/* ------------------------------------------------------------------ */
async function addCartItem(req, res) {
  try {
    const { medicineId, quantity = 1 } = req.body;

    if (!Number.isInteger(medicineId) || medicineId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid medicineId' });
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ success: false, error: 'Quantity must be a positive integer' });
    }

    const { data: medicine, error: medErr } = await supabase
      .from('medicines')
      .select('id, name, stock')
      .eq('id', medicineId)
      .single();

    if (medErr || !medicine) return res.status(404).json({ success: false, error: 'Medicine not found' });
    if (medicine.stock < quantity) {
      return res.status(400).json({ success: false, error: `Insufficient stock. Available: ${medicine.stock}` });
    }

    const cart = await getOrCreateCart(req.user.id);

    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cart.id)
      .eq('medicine_id', medicineId)
      .maybeSingle();

    if (existing) {
      const newQty = existing.quantity + quantity;
      if (newQty > medicine.stock) {
        return res.status(400).json({
          success: false,
          error: `Cannot add ${quantity} more. Only ${medicine.stock - existing.quantity} units available.`,
        });
      }
      const { error: ue } = await supabase.from('cart_items').update({ quantity: newQty }).eq('id', existing.id);
      if (ue) throw new Error(ue.message);
    } else {
      const { error: ie } = await supabase
        .from('cart_items')
        .insert({ cart_id: cart.id, medicine_id: medicineId, quantity });
      if (ie) throw new Error(ie.message);
    }

    return res.status(200).json({ success: true, message: 'Item added to cart' });
  } catch (err) {
    console.error('addCartItem error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* PUT /api/cart/items/:itemId                                          */
/* ------------------------------------------------------------------ */
async function updateCartItem(req, res) {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    // Strict integer validation
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ success: false, error: 'Quantity must be a positive integer' });
    }

    const { data: item, error: ie } = await supabase
      .from('cart_items')
      .select('id, medicine_id, carts!inner(user_id), medicines(stock, name)')
      .eq('id', itemId)
      .single();

    if (ie || !item) return res.status(404).json({ success: false, error: 'Cart item not found' });
    if (item.carts.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });

    const stock = item.medicines?.stock ?? 0;
    if (quantity > stock) {
      return res.status(400).json({ success: false, error: `Only ${stock} units of ${item.medicines?.name} available` });
    }

    const { error: ue } = await supabase.from('cart_items').update({ quantity }).eq('id', itemId);
    if (ue) throw new Error(ue.message);

    return res.status(200).json({ success: true, message: 'Cart item updated' });
  } catch (err) {
    console.error('updateCartItem error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* DELETE /api/cart/items/:itemId                                       */
/* ------------------------------------------------------------------ */
async function removeCartItem(req, res) {
  try {
    const { itemId } = req.params;

    // Verify item exists and belongs to the requesting user
    const { data: item, error: ie } = await supabase
      .from('cart_items')
      .select('id, carts!inner(user_id)')
      .eq('id', itemId)
      .single();

    if (ie || !item) return res.status(404).json({ success: false, error: 'Cart item not found' });
    if (item.carts.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Forbidden' });

    const { error: de } = await supabase.from('cart_items').delete().eq('id', itemId);
    if (de) throw new Error(de.message);  // ← Bug fix: was not checked before

    return res.status(200).json({ success: true, message: 'Item removed from cart' });
  } catch (err) {
    console.error('removeCartItem error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

/* ------------------------------------------------------------------ */
/* DELETE /api/cart                                                     */
/* ------------------------------------------------------------------ */
async function clearCart(req, res) {
  try {
    const { data: cart } = await supabase
      .from('carts').select('id').eq('user_id', req.user.id).single();

    if (!cart) return res.status(200).json({ success: true, message: 'Cart already empty' });

    const { error: de } = await supabase.from('cart_items').delete().eq('cart_id', cart.id);
    if (de) throw new Error(de.message);  // ← Bug fix: was silently ignored before

    return res.status(200).json({ success: true, message: 'Cart cleared' });
  } catch (err) {
    console.error('clearCart error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { calculateCart, getCart, addCartItem, updateCartItem, removeCartItem, clearCart };
