-- Checkout records the pending order and its item snapshots only.
-- A payment row must be created only when a real provider is integrated.
CREATE OR REPLACE FUNCTION public.create_pending_order(p_product_ids text[], p_coupon_code text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_order_id text := gen_random_uuid()::text;
  v_subtotal_vnd numeric(14,0);
  v_subtotal_usd numeric(12,2);
  v_discount_vnd numeric(14,0) := 0;
  v_discount_usd numeric(12,2) := 0;
  v_coupon_id text;
  v_code text;
  v_coupon public.coupons%ROWTYPE;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = v_user_id AND NOT p.is_locked
  ) THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_product_ids IS NULL OR cardinality(p_product_ids) = 0 OR cardinality(p_product_ids) > 50 THEN
    RAISE EXCEPTION 'Invalid cart' USING ERRCODE = '22023';
  END IF;

  WITH requested AS (
    SELECT id AS product_id, count(*)::integer AS quantity
    FROM unnest(p_product_ids) id
    GROUP BY id
  ), valid AS (
    SELECT p.*, r.quantity
    FROM requested r
    JOIN public.products p ON p.id = r.product_id
    WHERE p.status = 'published' AND NOT p.is_free
  )
  SELECT coalesce(sum(price_vnd * quantity), 0), coalesce(sum(price_usd * quantity), 0)
  INTO v_subtotal_vnd, v_subtotal_usd
  FROM valid;

  IF EXISTS (
    SELECT 1
    FROM unnest(p_product_ids) requested(id)
    LEFT JOIN public.products p ON p.id = requested.id AND p.status = 'published' AND NOT p.is_free
    WHERE p.id IS NULL
  ) THEN
    RAISE EXCEPTION 'Product is unavailable' USING ERRCODE = 'P0002';
  END IF;

  IF p_coupon_code IS NOT NULL AND length(btrim(p_coupon_code)) > 0 THEN
    SELECT * INTO v_coupon
    FROM public.coupons c
    WHERE upper(c.code) = upper(btrim(p_coupon_code))
      AND c.is_active
      AND (c.expires_at IS NULL OR c.expires_at > now())
      AND (c.usage_limit IS NULL OR c.used_count < c.usage_limit)
    FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Coupon is invalid or expired' USING ERRCODE = '22023';
    END IF;
    IF v_subtotal_vnd < coalesce(v_coupon.min_order_value_vnd, 0)
      OR v_subtotal_usd < coalesce(v_coupon.min_order_value_usd, 0) THEN
      RAISE EXCEPTION 'Minimum order value not met' USING ERRCODE = '22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id = v_coupon.id)
      AND NOT EXISTS (SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id = v_coupon.id AND cu.user_id = v_user_id) THEN
      RAISE EXCEPTION 'Coupon is not available for this account' USING ERRCODE = '42501';
    END IF;

    IF v_coupon.discount_type = 'percent' THEN
      v_discount_vnd := round(v_subtotal_vnd * v_coupon.percent_value / 100);
      v_discount_usd := round(v_subtotal_usd * v_coupon.percent_value / 100, 2);
    ELSE
      v_discount_vnd := least(v_subtotal_vnd, coalesce(v_coupon.fixed_value_vnd, 0));
      v_discount_usd := least(v_subtotal_usd, coalesce(v_coupon.fixed_value_usd, 0));
    END IF;
    v_discount_vnd := least(v_discount_vnd, coalesce(v_coupon.max_discount_vnd, v_discount_vnd));
    v_discount_usd := least(v_discount_usd, coalesce(v_coupon.max_discount_usd, v_discount_usd));
    v_coupon_id := v_coupon.id;
    v_code := v_coupon.code;
  END IF;

  INSERT INTO public.orders (
    id, user_id, currency, subtotal_vnd, subtotal_usd, discount_vnd, discount_usd,
    total_vnd, total_usd, coupon_id, coupon_code, payment_method, status, payment_status
  ) VALUES (
    v_order_id, v_user_id, 'VND', v_subtotal_vnd, v_subtotal_usd, v_discount_vnd, v_discount_usd,
    v_subtotal_vnd - v_discount_vnd, v_subtotal_usd - v_discount_usd,
    v_coupon_id, v_code, 'unconfigured', 'pending', 'pending'
  );

  INSERT INTO public.order_items (
    order_id, product_id, seller_id, quantity, title_snapshot, thumbnail_url_snapshot,
    unit_price_vnd, unit_price_usd, license_snapshot, download_path_snapshot
  )
  SELECT v_order_id, p.id, p.seller_id, r.quantity, p.title, p.thumbnail_url,
    p.price_vnd, p.price_usd, p.license, p.download_path
  FROM (
    SELECT id AS product_id, count(*)::integer AS quantity
    FROM unnest(p_product_ids) id
    GROUP BY id
  ) r
  JOIN public.products p ON p.id = r.product_id;

  -- Coupon use is not consumed while the order has no payment attempt.
  RETURN jsonb_build_object(
    'id', v_order_id,
    'user_id', v_user_id,
    'currency', 'VND',
    'subtotal_vnd', v_subtotal_vnd,
    'subtotal_usd', v_subtotal_usd,
    'discount_vnd', v_discount_vnd,
    'discount_usd', v_discount_usd,
    'total_vnd', v_subtotal_vnd - v_discount_vnd,
    'total_usd', v_subtotal_usd - v_discount_usd,
    'coupon_id', v_coupon_id,
    'coupon_code', v_code,
    'status', 'pending',
    'payment_status', 'pending',
    'payment_method', 'unconfigured',
    'created_at', now()
  );
END;
$$;
REVOKE ALL ON FUNCTION public.create_pending_order(text[], text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_pending_order(text[], text) TO authenticated;
