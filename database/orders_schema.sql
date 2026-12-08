-- ============================================================
-- MediCart – Orders & Payment Schema
-- Run this in Supabase SQL Editor AFTER schema.sql
-- ============================================================

-- ── orders ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.orders (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','awaiting_payment','paid','failed','cancelled')),
  subtotal        NUMERIC(10,2) NOT NULL,
  discount_pct    NUMERIC(5,2)  NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  delivery_fee    NUMERIC(10,2) NOT NULL DEFAULT 0,
  total           NUMERIC(10,2) NOT NULL,
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ── order_items ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.order_items (
  id          UUID    PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID    NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  medicine_id INTEGER NOT NULL REFERENCES public.medicines(id),
  name        TEXT    NOT NULL,
  unit_price  NUMERIC(10,2) NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  item_total  NUMERIC(10,2) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── payment_sessions ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.payment_sessions (
  id          UUID    PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id    UUID    NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount      NUMERIC(10,2) NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'active'
                CHECK (status IN ('active','expired','completed','failed')),
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ─────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_orders_user_id      ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order   ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_order       ON public.payment_sessions(order_id);

-- ── updated_at triggers ─────────────────────────────────────
DROP TRIGGER IF EXISTS set_orders_updated_at ON public.orders;
CREATE TRIGGER set_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_payment_sessions_updated_at ON public.payment_sessions;
CREATE TRIGGER set_payment_sessions_updated_at
  BEFORE UPDATE ON public.payment_sessions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ── RLS ─────────────────────────────────────────────────────
ALTER TABLE public.orders           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users see own orders" ON public.orders;
CREATE POLICY "Users see own orders"
  ON public.orders FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users see own order items" ON public.order_items;
CREATE POLICY "Users see own order items"
  ON public.order_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()));

DROP POLICY IF EXISTS "Users see own payment sessions" ON public.payment_sessions;
CREATE POLICY "Users see own payment sessions"
  ON public.payment_sessions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = payment_sessions.order_id AND orders.user_id = auth.uid()));

GRANT ALL ON public.orders           TO service_role;
GRANT ALL ON public.order_items      TO service_role;
GRANT ALL ON public.payment_sessions TO service_role;
