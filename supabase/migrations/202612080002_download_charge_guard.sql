-- Distinguish a broken quota configuration from an object that is missing.
CREATE OR REPLACE FUNCTION public.authorize_product_download(p_product_id text)
RETURNS TABLE(storage_path text, downloads_used integer, download_limit integer)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_quota public.download_quotas%ROWTYPE;
  v_path text;
  v_plan_limit integer;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_user_id AND NOT is_locked
  ) THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT q.* INTO v_quota
  FROM public.download_quotas AS q
  WHERE q.user_id = v_user_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Download quota is not configured' USING ERRCODE = '55000';
  END IF;

  SELECT coalesce(
    (
      SELECT mp.download_limit
      FROM public.memberships AS m
      JOIN public.membership_plans AS mp ON mp.id = m.plan_id
      WHERE m.user_id = v_user_id
        AND m.status = 'active'
        AND (m.expires_at IS NULL OR m.expires_at > now())
        AND (m.current_period_end IS NULL OR m.current_period_end > now())
      ORDER BY m.started_at DESC
      LIMIT 1
    ),
    (SELECT mp.download_limit FROM public.membership_plans AS mp WHERE mp.id = 'free'),
    10
  ) INTO v_plan_limit;

  IF v_quota.period_end <= now() THEN
    UPDATE public.download_quotas AS q
    SET download_limit = v_plan_limit,
        downloads_used = 0,
        period_start = date_trunc('month', now()),
        period_end = date_trunc('month', now()) + interval '1 month',
        updated_at = now()
    WHERE q.user_id = v_user_id
    RETURNING q.* INTO v_quota;
  ELSIF v_quota.download_limit IS DISTINCT FROM v_plan_limit THEN
    UPDATE public.download_quotas AS q
    SET download_limit = v_plan_limit,
        updated_at = now()
    WHERE q.user_id = v_user_id
    RETURNING q.* INTO v_quota;
  END IF;

  SELECT p.download_path INTO v_path
  FROM public.entitlements AS e
  JOIN public.products AS p ON p.id = e.product_id
  WHERE e.user_id = v_user_id
    AND e.product_id = p_product_id
    AND e.status = 'active'
    AND p.status = 'published';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active entitlement required' USING ERRCODE = '42501';
  END IF;
  IF v_path IS NULL OR btrim(v_path) = '' THEN
    RAISE EXCEPTION 'Product file is not available' USING ERRCODE = 'P0002';
  END IF;
  IF v_quota.downloads_used >= v_quota.download_limit THEN
    RAISE EXCEPTION 'Download quota exhausted' USING ERRCODE = '23514';
  END IF;

  RETURN QUERY SELECT v_path, v_quota.downloads_used, v_quota.download_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.authorize_product_download(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.authorize_product_download(text) TO authenticated;

-- Recheck access inside the charge transaction so a revoked entitlement,
-- locked profile, or unpublished product cannot be charged after preflight.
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
  IF (SELECT auth.uid()) IS DISTINCT FROM p_user_id
    OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id AND NOT is_locked) THEN
    RAISE EXCEPTION 'Active authentication required' USING ERRCODE = '42501';
  END IF;

  SELECT dq.* INTO v_quota
  FROM public.download_quotas AS dq
  WHERE dq.user_id = p_user_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Download quota is not configured' USING ERRCODE = '55000';
  END IF;

  SELECT e.id INTO v_entitlement_id
  FROM public.entitlements AS e
  JOIN public.products AS p ON p.id = e.product_id
  WHERE e.user_id = p_user_id
    AND e.product_id = p_product_id
    AND e.status = 'active'
    AND p.status = 'published';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active entitlement required' USING ERRCODE = '42501';
  END IF;
  IF v_quota.downloads_used >= v_quota.download_limit THEN
    RAISE EXCEPTION 'Download quota exhausted' USING ERRCODE = '23514';
  END IF;

  UPDATE public.download_quotas AS dq
  SET downloads_used = dq.downloads_used + 1,
      updated_at = now()
  WHERE dq.user_id = p_user_id
  RETURNING dq.downloads_used, dq.download_limit
  INTO v_downloads_used, v_download_limit;

  INSERT INTO public.downloads AS d (id, user_id, product_id, entitlement_id)
  VALUES (v_download_id, p_user_id, p_product_id, v_entitlement_id)
  RETURNING d.downloaded_at INTO v_downloaded_at;

  RETURN QUERY SELECT v_download_id, v_downloaded_at, v_downloads_used, v_download_limit;
END;
$$;
REVOKE ALL ON FUNCTION public.record_download(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_download(uuid, text) TO authenticated;
