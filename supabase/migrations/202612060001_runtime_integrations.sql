-- Runtime integrations: profile quotas, safe checkout, free claims and downloads.
-- This migration is additive. It does not rewrite existing user or catalog rows.
INSERT INTO public.membership_plans(id,name,price_vnd,price_usd,download_limit,billing_interval,description,is_active)
VALUES
  ('free','Free',0,0,10,'month','Kích hoạt dùng thử 10 tài nguyên miễn phí',true),
  ('pro','Pro',99000,4,50,'month','Gói thành viên DesignVault Pro',true),
  ('studio','Studio',299000,12,200,'month','Gói thành viên DesignVault Studio',true)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.initialize_profile_quota() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.download_quotas (user_id, download_limit, downloads_used, period_start, period_end)
  VALUES (NEW.id, 10, 0, date_trunc('month', now()), date_trunc('month', now()) + interval '1 month')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.initialize_profile_quota() FROM PUBLIC;
CREATE TRIGGER profiles_initialize_quota AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.initialize_profile_quota();
INSERT INTO public.download_quotas(user_id,download_limit,downloads_used,period_start,period_end)
SELECT p.id,10,0,date_trunc('month',now()),date_trunc('month',now())+interval '1 month'
FROM public.profiles p ON CONFLICT(user_id) DO NOTHING;

-- No client can mark a payment paid. A real provider webhook must do that later.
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
  ) THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF p_product_ids IS NULL OR cardinality(p_product_ids) = 0 OR cardinality(p_product_ids) > 50 THEN
    RAISE EXCEPTION 'Invalid cart' USING ERRCODE = '22023';
  END IF;

  WITH requested AS (
    SELECT id AS product_id, count(*)::integer AS quantity
    FROM unnest(p_product_ids) id GROUP BY id
  ), valid AS (
    SELECT p.*, r.quantity FROM requested r JOIN public.products p ON p.id = r.product_id
    WHERE p.status = 'published' AND NOT p.is_free
  )
  SELECT coalesce(sum(price_vnd * quantity),0), coalesce(sum(price_usd * quantity),0)
  INTO v_subtotal_vnd, v_subtotal_usd FROM valid;
  IF EXISTS (
    SELECT 1 FROM unnest(p_product_ids) requested(id)
    LEFT JOIN public.products p ON p.id = requested.id AND p.status = 'published' AND NOT p.is_free
    WHERE p.id IS NULL
  ) THEN RAISE EXCEPTION 'Product is unavailable' USING ERRCODE = 'P0002'; END IF;

  IF p_coupon_code IS NOT NULL AND length(btrim(p_coupon_code)) > 0 THEN
    SELECT * INTO v_coupon FROM public.coupons c
    WHERE upper(c.code)=upper(btrim(p_coupon_code)) AND c.is_active
      AND (c.expires_at IS NULL OR c.expires_at>now())
      AND (c.usage_limit IS NULL OR c.used_count<c.usage_limit)
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Coupon is invalid or expired' USING ERRCODE='22023'; END IF;
    IF v_subtotal_vnd < coalesce(v_coupon.min_order_value_vnd,0) OR v_subtotal_usd < coalesce(v_coupon.min_order_value_usd,0) THEN
      RAISE EXCEPTION 'Minimum order value not met' USING ERRCODE='22023';
    END IF;
    IF EXISTS (SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id=v_coupon.id)
      AND NOT EXISTS (SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id=v_coupon.id AND cu.user_id=v_user_id) THEN
      RAISE EXCEPTION 'Coupon is not available for this account' USING ERRCODE='42501';
    END IF;
    IF v_coupon.discount_type='percent' THEN
      v_discount_vnd:=round(v_subtotal_vnd*v_coupon.percent_value/100);
      v_discount_usd:=round(v_subtotal_usd*v_coupon.percent_value/100,2);
    ELSE
      v_discount_vnd:=least(v_subtotal_vnd,coalesce(v_coupon.fixed_value_vnd,0));
      v_discount_usd:=least(v_subtotal_usd,coalesce(v_coupon.fixed_value_usd,0));
    END IF;
    v_discount_vnd:=least(v_discount_vnd,coalesce(v_coupon.max_discount_vnd,v_discount_vnd));
    v_discount_usd:=least(v_discount_usd,coalesce(v_coupon.max_discount_usd,v_discount_usd));
    v_coupon_id:=v_coupon.id; v_code:=v_coupon.code;
  END IF;

  INSERT INTO public.orders (id,user_id,currency,subtotal_vnd,subtotal_usd,discount_vnd,discount_usd,total_vnd,total_usd,coupon_id,coupon_code,payment_method,status,payment_status)
  VALUES (v_order_id,v_user_id,'VND',v_subtotal_vnd,v_subtotal_usd,v_discount_vnd,v_discount_usd,v_subtotal_vnd-v_discount_vnd,v_subtotal_usd-v_discount_usd,v_coupon_id,v_code,'unconfigured','pending','pending');
  INSERT INTO public.order_items (order_id,product_id,seller_id,quantity,title_snapshot,thumbnail_url_snapshot,unit_price_vnd,unit_price_usd,license_snapshot,download_path_snapshot)
  SELECT v_order_id,p.id,p.seller_id,r.quantity,p.title,p.thumbnail_url,p.price_vnd,p.price_usd,p.license,p.download_path
  FROM (SELECT id AS product_id,count(*)::integer AS quantity FROM unnest(p_product_ids) id GROUP BY id) r
  JOIN public.products p ON p.id=r.product_id;
  INSERT INTO public.payments (order_id,provider,amount_vnd,currency,status)
  VALUES (v_order_id,'unconfigured',v_subtotal_vnd-v_discount_vnd,'VND','pending');
  -- Coupon use is not consumed here: no payment provider/webhook exists yet.
  RETURN jsonb_build_object('id',v_order_id,'user_id',v_user_id,'currency','VND','subtotal_vnd',v_subtotal_vnd,
    'subtotal_usd',v_subtotal_usd,'discount_vnd',v_discount_vnd,'discount_usd',v_discount_usd,'total_vnd',v_subtotal_vnd-v_discount_vnd,
    'total_usd',v_subtotal_usd-v_discount_usd,'coupon_id',v_coupon_id,'coupon_code',v_code,'status','pending','payment_status','pending','payment_method','unconfigured',
    'created_at',now());
END;
$$;
REVOKE ALL ON FUNCTION public.create_pending_order(text[],text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_pending_order(text[],text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_pending_order(p_order_id text)
RETURNS public.orders
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user_id uuid := (SELECT auth.uid()); v_order public.orders;
BEGIN
  IF v_user_id IS NULL OR NOT public.is_active_profile() THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_order FROM public.orders
  WHERE id=p_order_id AND user_id=v_user_id AND status='pending' AND payment_status='pending'
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pending order not found' USING ERRCODE='P0002'; END IF;
  UPDATE public.payments SET status='failed',metadata=metadata||jsonb_build_object('cancelled_by_user',true),updated_at=now()
  WHERE order_id=v_order.id AND status='pending';
  UPDATE public.orders SET status='cancelled',payment_status='failed',updated_at=now()
  WHERE id=v_order.id RETURNING * INTO v_order;
  RETURN v_order;
END;
$$;
REVOKE ALL ON FUNCTION public.cancel_pending_order(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_pending_order(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text,p_subtotal_vnd numeric,p_subtotal_usd numeric DEFAULT 0)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user_id uuid := (SELECT auth.uid()); v_coupon public.coupons%ROWTYPE; v_discount_vnd numeric(14,0); v_discount_usd numeric(12,2);
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
  SELECT * INTO v_coupon FROM public.coupons c WHERE upper(c.code)=upper(btrim(p_code)) AND c.is_active
    AND (c.expires_at IS NULL OR c.expires_at>now()) AND (c.usage_limit IS NULL OR c.used_count<c.usage_limit);
  IF NOT FOUND THEN RAISE EXCEPTION 'Coupon is invalid or expired' USING ERRCODE='P0002'; END IF;
  IF p_subtotal_vnd<coalesce(v_coupon.min_order_value_vnd,0) OR p_subtotal_usd<coalesce(v_coupon.min_order_value_usd,0) THEN
    RAISE EXCEPTION 'Minimum order value not met' USING ERRCODE='22023'; END IF;
  IF EXISTS(SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id=v_coupon.id)
    AND NOT EXISTS(SELECT 1 FROM public.coupon_users cu WHERE cu.coupon_id=v_coupon.id AND cu.user_id=v_user_id) THEN
    RAISE EXCEPTION 'Coupon is not available for this account' USING ERRCODE='42501'; END IF;
  IF v_coupon.discount_type='percent' THEN
    v_discount_vnd:=round(p_subtotal_vnd*v_coupon.percent_value/100); v_discount_usd:=round(p_subtotal_usd*v_coupon.percent_value/100,2);
  ELSE
    v_discount_vnd:=least(p_subtotal_vnd,coalesce(v_coupon.fixed_value_vnd,0)); v_discount_usd:=least(p_subtotal_usd,coalesce(v_coupon.fixed_value_usd,0));
  END IF;
  v_discount_vnd:=least(v_discount_vnd,coalesce(v_coupon.max_discount_vnd,v_discount_vnd));
  v_discount_usd:=least(v_discount_usd,coalesce(v_coupon.max_discount_usd,v_discount_usd));
  RETURN jsonb_build_object('coupon',jsonb_build_object('id',v_coupon.id,'code',v_coupon.code,'discount_type',v_coupon.discount_type,
    'percent_value',v_coupon.percent_value,'fixed_value_vnd',v_coupon.fixed_value_vnd,'description',v_coupon.description,
    'min_order_value_vnd',v_coupon.min_order_value_vnd,'max_discount_vnd',v_coupon.max_discount_vnd),
    'subtotal_vnd',p_subtotal_vnd,'discount_vnd',v_discount_vnd,'final_total_vnd',p_subtotal_vnd-v_discount_vnd);
END;
$$;
REVOKE ALL ON FUNCTION public.validate_coupon(text,numeric,numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text,numeric,numeric) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_free_product(p_product_id text)
RETURNS public.entitlements
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user_id uuid := (SELECT auth.uid()); v_result public.entitlements;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=v_user_id AND NOT is_locked) THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.entitlements(user_id,product_id,source,source_id,status)
  SELECT v_user_id,p.id,'free',p.id,'active' FROM public.products p
  WHERE p.id=p_product_id AND p.status='published' AND p.is_free
  ON CONFLICT (user_id,product_id) DO UPDATE SET status='active'
  RETURNING * INTO v_result;
  IF NOT FOUND THEN RAISE EXCEPTION 'Free product is unavailable' USING ERRCODE = 'P0002'; END IF;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_free_product(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_free_product(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_seller_application(p_application_id text,p_status text,p_reason text DEFAULT NULL)
RETURNS public.seller_applications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_app public.seller_applications; v_profile public.profiles;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
  IF p_status NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid application status' USING ERRCODE='22023'; END IF;
  SELECT * INTO v_app FROM public.seller_applications WHERE id=p_application_id AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found' USING ERRCODE='P0002'; END IF;
  UPDATE public.seller_applications SET status=p_status,rejection_reason=CASE WHEN p_status='rejected' THEN p_reason ELSE NULL END,
    reviewed_by=(SELECT auth.uid()),reviewed_at=now(),updated_at=now() WHERE id=p_application_id RETURNING * INTO v_app;
  IF p_status='approved' THEN
    UPDATE public.profiles SET role='seller',updated_at=now() WHERE id=v_app.user_id RETURNING * INTO v_profile;
    INSERT INTO public.creator_profiles(user_id,slug,name,handle,bio,avatar_url)
    VALUES(v_profile.id,'creator-'||replace(v_profile.id::text,'-',''),'creator-'||left(v_profile.id::text,8),'@creator-'||left(v_profile.id::text,8),v_app.bio,coalesce(v_profile.avatar_url,''))
    ON CONFLICT(user_id) DO UPDATE SET bio=EXCLUDED.bio;
  END IF;
  RETURN v_app;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_review_seller_application(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_review_seller_application(text,text,text) TO authenticated;

-- SECURITY DEFINER avoids an orders <-> order_items RLS policy recursion.
CREATE OR REPLACE FUNCTION public.seller_owns_order(p_order_id text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.is_seller() AND EXISTS (
    SELECT 1 FROM public.order_items oi
    WHERE oi.order_id=p_order_id AND oi.seller_id=(SELECT auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.seller_owns_order(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seller_owns_order(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_active_profile() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=(SELECT auth.uid()) AND NOT p.is_locked);
$$;
REVOKE ALL ON FUNCTION public.is_active_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_profile() TO authenticated;

CREATE OR REPLACE FUNCTION public.authorize_product_download(p_product_id text)
RETURNS TABLE(storage_path text, downloads_used integer, download_limit integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_user_id uuid := (SELECT auth.uid()); v_quota public.download_quotas%ROWTYPE; v_entitlement_id text; v_path text; v_plan_limit integer;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id=v_user_id AND NOT is_locked) THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  SELECT q.* INTO v_quota FROM public.download_quotas q WHERE q.user_id=v_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Download quota is not configured' USING ERRCODE = 'P0002'; END IF;
  SELECT coalesce(
    (SELECT mp.download_limit FROM public.memberships m
      JOIN public.membership_plans mp ON mp.id=m.plan_id
      WHERE m.user_id=v_user_id AND m.status='active'
        AND (m.expires_at IS NULL OR m.expires_at>now())
        AND (m.current_period_end IS NULL OR m.current_period_end>now())
      ORDER BY m.started_at DESC LIMIT 1),
    (SELECT mp.download_limit FROM public.membership_plans mp WHERE mp.id='free'),
    10
  ) INTO v_plan_limit;
  IF v_quota.period_end<=now() THEN
    UPDATE public.download_quotas q
    SET download_limit=v_plan_limit,downloads_used=0,
      period_start=date_trunc('month',now()),period_end=date_trunc('month',now())+interval '1 month',updated_at=now()
    WHERE q.user_id=v_user_id RETURNING q.* INTO v_quota;
  ELSIF v_quota.download_limit IS DISTINCT FROM v_plan_limit THEN
    UPDATE public.download_quotas q SET download_limit=v_plan_limit,updated_at=now()
    WHERE q.user_id=v_user_id RETURNING q.* INTO v_quota;
  END IF;
  SELECT e.id,p.download_path INTO v_entitlement_id,v_path FROM public.entitlements e
  JOIN public.products p ON p.id=e.product_id
  WHERE e.user_id=v_user_id AND e.product_id=p_product_id AND e.status='active' AND p.status='published';
  IF NOT FOUND THEN RAISE EXCEPTION 'Active entitlement required' USING ERRCODE = '42501'; END IF;
  IF v_path IS NULL OR btrim(v_path)='' THEN RAISE EXCEPTION 'Product file is not available' USING ERRCODE = 'P0002'; END IF;
  IF v_quota.downloads_used >= v_quota.download_limit THEN RAISE EXCEPTION 'Download quota exhausted' USING ERRCODE = '23514'; END IF;
  UPDATE public.download_quotas q SET downloads_used=q.downloads_used+1,updated_at=now()
  WHERE q.user_id=v_user_id RETURNING q.downloads_used,q.download_limit INTO downloads_used,download_limit;
  INSERT INTO public.downloads(user_id,product_id,entitlement_id) VALUES(v_user_id,p_product_id,v_entitlement_id);
  RETURN QUERY SELECT v_path,downloads_used,download_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.authorize_product_download(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.authorize_product_download(text) TO authenticated;

-- Sellers may manage only their own listings. Paid files remain private and owner-scoped.
CREATE POLICY seller_manage_own_products ON public.products FOR ALL TO authenticated
  USING (seller_id=(SELECT auth.uid()) AND public.is_seller())
  WITH CHECK (seller_id=(SELECT auth.uid()) AND public.is_seller());
CREATE POLICY seller_read_orders_with_sold_items ON public.orders FOR SELECT TO authenticated
  USING (public.seller_owns_order(public.orders.id));
REVOKE SELECT ON public.orders FROM authenticated;
GRANT SELECT (id,user_id,currency,subtotal_vnd,subtotal_usd,discount_vnd,discount_usd,total_vnd,total_usd,coupon_id,coupon_code,payment_method,status,payment_status,created_at,updated_at)
  ON public.orders TO authenticated;
GRANT SELECT (id,product_id,user_id,user_name_snapshot,user_avatar_snapshot,rating,comment,status,created_at,updated_at)
  ON public.reviews TO anon;
CREATE POLICY profiles_unlocked_self_update ON public.profiles AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (id=(SELECT auth.uid()) AND public.is_active_profile())
  WITH CHECK (id=(SELECT auth.uid()) AND public.is_active_profile());
CREATE POLICY wishlist_unlocked_self_manage ON public.wishlist_items AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.is_active_profile()) WITH CHECK (public.is_active_profile());
CREATE POLICY reviews_unlocked_self_insert ON public.reviews AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_active_profile());
CREATE POLICY seller_applications_unlocked_insert ON public.seller_applications AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_active_profile());
CREATE POLICY violation_reports_unlocked_insert ON public.violation_reports AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.is_active_profile());
CREATE POLICY seller_manage_own_creator_profile ON public.creator_profiles FOR UPDATE TO authenticated
  USING (user_id=(SELECT auth.uid()) AND public.is_seller())
  WITH CHECK (user_id=(SELECT auth.uid()) AND public.is_seller());
CREATE POLICY seller_upload_product_files ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='product-files' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text
    AND public.is_seller() AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id=(storage.foldername(name))[2] AND p.seller_id=(SELECT auth.uid())
    ));
CREATE POLICY seller_read_own_product_files ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='product-files' AND (
    ((storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller()) OR public.is_admin()
  ));
CREATE POLICY buyer_read_entitled_product_files ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id='product-files' AND public.is_active_profile() AND EXISTS (
    SELECT 1 FROM public.entitlements e JOIN public.products p ON p.id=e.product_id
    WHERE e.user_id=(SELECT auth.uid()) AND e.status='active' AND p.status='published'
      AND p.download_path=storage.objects.name
  ));
CREATE POLICY seller_update_own_product_files ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='product-files' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id=(storage.foldername(name))[2] AND p.seller_id=(SELECT auth.uid())))
  WITH CHECK (bucket_id='product-files' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id=(storage.foldername(name))[2] AND p.seller_id=(SELECT auth.uid())));
CREATE POLICY seller_delete_own_product_files ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='product-files' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller()
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.id=(storage.foldername(name))[2] AND p.seller_id=(SELECT auth.uid())));
CREATE POLICY seller_upload_product_previews ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id='product-previews' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller()
    AND EXISTS(SELECT 1 FROM public.products p WHERE p.id=(storage.foldername(name))[2] AND p.seller_id=(SELECT auth.uid())));
CREATE POLICY seller_update_product_previews ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id='product-previews' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller())
  WITH CHECK (bucket_id='product-previews' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller());
CREATE POLICY seller_delete_product_previews ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id='product-previews' AND (storage.foldername(name))[1]=(SELECT auth.uid())::text AND public.is_seller());

CREATE INDEX IF NOT EXISTS orders_user_status_created_idx ON public.orders(user_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS entitlements_user_product_status_idx ON public.entitlements(user_id,product_id,status);

CREATE OR REPLACE FUNCTION public.refresh_product_review_stats() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_product_id text;
BEGIN
  v_product_id:=CASE WHEN TG_OP='DELETE' THEN OLD.product_id ELSE NEW.product_id END;
  UPDATE public.products p SET rating=coalesce((SELECT avg(r.rating)::numeric(3,2) FROM public.reviews r WHERE r.product_id=v_product_id AND r.status='approved'),0),
    review_count=(SELECT count(*)::integer FROM public.reviews r WHERE r.product_id=v_product_id AND r.status='approved'),updated_at=now()
  WHERE p.id=v_product_id;
  IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_product_review_stats() FROM PUBLIC;
CREATE TRIGGER reviews_refresh_product_stats AFTER INSERT OR UPDATE OF status OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.refresh_product_review_stats();
