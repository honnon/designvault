-- Supabase Auth backed authorization helpers.
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role = 'admin' AND NOT p.is_locked
  );
$$;

CREATE OR REPLACE FUNCTION public.is_seller() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role = 'seller' AND NOT p.is_locked
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_set_profile_role(p_user_id uuid, p_role text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF p_role NOT IN ('member', 'seller', 'admin') THEN
    RAISE EXCEPTION 'Unsupported profile role' USING ERRCODE = '22023';
  END IF;
  UPDATE public.profiles SET role = p_role, updated_at = now() WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_profile_lock(
  p_user_id uuid,
  p_is_locked boolean,
  p_lock_reason text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  UPDATE public.profiles
  SET is_locked = p_is_locked,
      lock_reason = CASE WHEN p_is_locked THEN p_lock_reason ELSE NULL END,
      locked_at = CASE WHEN p_is_locked THEN now() ELSE NULL END,
      updated_at = now()
  WHERE id = p_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found' USING ERRCODE = 'P0002';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_snapshots() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_name text;
  v_avatar text;
  v_email text;
BEGIN
  IF TG_TABLE_NAME = 'reviews' THEN
    SELECT p.name, p.avatar_url INTO v_name, v_avatar
    FROM public.profiles p WHERE p.id = NEW.user_id;
    NEW.user_name_snapshot := coalesce(v_name, '');
    NEW.user_avatar_snapshot := v_avatar;
  ELSIF TG_TABLE_NAME = 'violation_reports' THEN
    SELECT p.email INTO v_email
    FROM public.profiles p WHERE p.id = NEW.reporter_user_id;
    NEW.reporter_email := coalesce(v_email, '');
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER reviews_set_user_snapshots
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_user_snapshots();
CREATE TRIGGER violation_reports_set_reporter_email
  BEFORE INSERT ON public.violation_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_user_snapshots();

REVOKE ALL ON FUNCTION public.admin_set_profile_role(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_profile_lock(uuid, boolean, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_user_snapshots() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_seller() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_auth_user_email() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.require_active_review_entitlement() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_profile_role(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_profile_lock(uuid, boolean, text) TO authenticated;

-- The download counter is changed atomically and only for the signed-in owner.
CREATE OR REPLACE FUNCTION public.record_download(p_user_id uuid, p_product_id text)
RETURNS TABLE (download_id text, downloaded_at timestamptz, downloads_used integer, download_limit integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_quota public.download_quotas%ROWTYPE;
  v_entitlement_id text;
  v_download_id text := gen_random_uuid()::text;
  v_downloaded_at timestamptz;
  v_downloads_used integer;
  v_download_limit integer;
BEGIN
  IF (SELECT auth.uid()) IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'You may only record downloads for your own account' USING ERRCODE = '42501';
  END IF;

  SELECT dq.* INTO v_quota
  FROM public.download_quotas AS dq
  WHERE dq.user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Download quota is not configured for this user' USING ERRCODE = 'P0002';
  END IF;

  SELECT e.id INTO v_entitlement_id
  FROM public.entitlements AS e
  WHERE e.user_id = p_user_id AND e.product_id = p_product_id AND e.status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active entitlement is required to download this product' USING ERRCODE = '42501';
  END IF;
  IF v_quota.downloads_used >= v_quota.download_limit THEN
    RAISE EXCEPTION 'Download quota is exhausted' USING ERRCODE = '23514';
  END IF;

  UPDATE public.download_quotas AS dq
  SET downloads_used = dq.downloads_used + 1
  WHERE dq.user_id = p_user_id
  RETURNING dq.downloads_used, dq.download_limit INTO v_downloads_used, v_download_limit;

  INSERT INTO public.downloads AS d (id, user_id, product_id, entitlement_id)
  VALUES (v_download_id, p_user_id, p_product_id, v_entitlement_id)
  RETURNING d.downloaded_at INTO v_downloaded_at;

  RETURN QUERY SELECT v_download_id, v_downloaded_at, v_downloads_used, v_download_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.record_download(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_download(uuid, text) TO authenticated;

-- Enable RLS on every public application table and give staff an explicit management path.
DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'profiles', 'categories', 'creator_profiles', 'products', 'membership_plans',
    'orders', 'order_items', 'payments', 'entitlements', 'download_quotas',
    'downloads', 'memberships', 'wishlist_items', 'reviews', 'coupons',
    'coupon_users', 'articles', 'seller_applications', 'violation_reports'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format(
      'CREATE POLICY admin_manage_all ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())',
      table_name
    );
  END LOOP;
END;
$$;

-- Catalog and editorial reads are public; unpublished content stays private.
CREATE POLICY categories_public_read ON public.categories
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY creator_profiles_public_read ON public.creator_profiles
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR seller_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY articles_public_read ON public.articles
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR author_user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY membership_plans_public_read ON public.membership_plans
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());

-- Users can read their own private profile data; self-service writes cannot change role/email/lock state.
CREATE POLICY profiles_read_self ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- Users may read their own records. Payment/order writes are reserved for trusted server logic.
CREATE POLICY orders_read_self ON public.orders
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY order_items_read_buyer_or_seller ON public.order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = public.order_items.order_id AND o.user_id = (SELECT auth.uid()))
    OR (seller_id = (SELECT auth.uid()) AND public.is_seller())
  );
CREATE POLICY payments_read_own_order ON public.payments
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = public.payments.order_id AND o.user_id = (SELECT auth.uid())));
CREATE POLICY entitlements_read_self ON public.entitlements
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY download_quotas_read_self ON public.download_quotas
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY downloads_read_self ON public.downloads
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY memberships_read_self ON public.memberships
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY wishlist_manage_self ON public.wishlist_items
  FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY reviews_read_approved_or_own ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (status = 'approved' OR user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY reviews_insert_entitled_self ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (
    user_id = (SELECT auth.uid()) AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.entitlements e
      WHERE e.user_id = (SELECT auth.uid()) AND e.product_id = public.reviews.product_id AND e.status = 'active'
    )
  );
CREATE POLICY coupon_users_read_self ON public.coupon_users
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY seller_applications_read_self ON public.seller_applications
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY seller_applications_insert_self ON public.seller_applications
  FOR INSERT TO authenticated WITH CHECK (
    user_id = (SELECT auth.uid()) AND status = 'pending'
    AND reviewed_by IS NULL AND reviewed_at IS NULL AND rejection_reason IS NULL
  );
CREATE POLICY violation_reports_read_reporter ON public.violation_reports
  FOR SELECT TO authenticated USING (reporter_user_id = (SELECT auth.uid()));
CREATE POLICY violation_reports_insert_reporter ON public.violation_reports
  FOR INSERT TO authenticated WITH CHECK (reporter_user_id = (SELECT auth.uid()) AND status = 'pending');

-- RLS policies authorize rows; SQL grants limit which operations each API role may attempt.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.categories, public.creator_profiles, public.products,
  public.articles, public.membership_plans TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (name, avatar_url) ON public.profiles TO authenticated;

-- Do not expose Auth linkage or paid-file storage paths through the public Data API.
REVOKE SELECT ON public.products, public.creator_profiles, public.articles,
  public.order_items, public.payments FROM anon, authenticated;
GRANT SELECT (
  id, slug, title, tagline, description, category_id, category_tag, subcategory,
  creator_profile_id, price_vnd, price_usd, original_price_vnd, original_price_usd,
  is_free, price_model, thumbnail_url, gallery_urls, preview_video_url, tags,
  formats, software, file_size_text, version, license, rating, review_count,
  download_count, featured, trending, grid_span, status, font_sample_text,
  font_family_name, icon_count, svg_vector_code, psd_layers_count, resolution,
  dimensions, color_palette, created_at, updated_at
) ON public.products TO anon;
GRANT SELECT (
  id, slug, title, tagline, description, category_id, category_tag, subcategory,
  creator_profile_id, seller_id, price_vnd, price_usd, original_price_vnd,
  original_price_usd, is_free, price_model, thumbnail_url, gallery_urls,
  preview_video_url, tags, formats, software, file_size_text, version, license,
  rating, review_count, download_count, featured, trending, grid_span, status,
  font_sample_text, font_family_name, icon_count, svg_vector_code, psd_layers_count,
  resolution, dimensions, color_palette, created_at, updated_at
) ON public.products TO authenticated;
GRANT SELECT (id, slug, name, handle, bio, avatar_url, location, featured, created_at, updated_at)
  ON public.creator_profiles TO anon;
GRANT SELECT (id, user_id, slug, name, handle, bio, avatar_url, location, featured, created_at, updated_at)
  ON public.creator_profiles TO authenticated;
GRANT SELECT (
  id, slug, title, category, read_time, image_url, excerpt, content,
  author_name_snapshot, author_avatar_snapshot, published_at, status, created_at, updated_at
) ON public.articles TO anon;
GRANT SELECT (
  id, slug, title, category, read_time, image_url, excerpt, content,
  author_user_id, author_name_snapshot, author_avatar_snapshot,
  published_at, status, created_at, updated_at
) ON public.articles TO authenticated;
GRANT SELECT (
  id, order_id, product_id, seller_id, quantity, title_snapshot,
  thumbnail_url_snapshot, unit_price_vnd, unit_price_usd, license_snapshot, created_at
) ON public.order_items TO authenticated;
GRANT SELECT (id, order_id, provider, currency, status, amount_vnd, amount_usd, created_at)
  ON public.payments TO authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_seller() TO authenticated;

-- Public preview assets; paid files remain private and are issued by a server after entitlement/quota checks.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('product-previews', 'product-previews', true, 52428800),
       ('product-files', 'product-files', false, 524288000)
ON CONFLICT (id) DO NOTHING;
CREATE POLICY product_previews_public_read ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'product-previews');
CREATE POLICY product_previews_admin_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-previews' AND public.is_admin());
CREATE POLICY product_previews_admin_update ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'product-previews' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-previews' AND public.is_admin());
CREATE POLICY product_previews_admin_delete ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-previews' AND public.is_admin());
CREATE POLICY product_files_admin_upload ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-files' AND public.is_admin());
CREATE POLICY product_files_admin_read ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'product-files' AND public.is_admin());
CREATE POLICY product_files_admin_update ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'product-files' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-files' AND public.is_admin());
CREATE POLICY product_files_admin_delete ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-files' AND public.is_admin());
