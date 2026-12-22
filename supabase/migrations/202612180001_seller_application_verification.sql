-- Seller identity and payout details are isolated from the public application row.
-- Only admins may read this table; sellers submit through one atomic function.
CREATE TABLE public.seller_application_private (
  application_id text PRIMARY KEY REFERENCES public.seller_applications(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  national_id text NOT NULL,
  bank_name text NOT NULL,
  bank_account_number text NOT NULL,
  bank_account_holder text NOT NULL,
  terms_accepted_at timestamptz NOT NULL
);

ALTER TABLE public.seller_application_private ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.seller_application_private FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.seller_application_private TO authenticated;
CREATE POLICY seller_application_private_admin_read
  ON public.seller_application_private FOR SELECT TO authenticated
  USING (public.is_admin());

-- New applications must pass the atomic validation routine below.
REVOKE INSERT ON public.seller_applications FROM authenticated;

CREATE OR REPLACE FUNCTION public.submit_seller_application(
  p_full_name text,
  p_national_id text,
  p_bank_name text,
  p_bank_account_number text,
  p_bank_account_holder text,
  p_specialty text,
  p_bio text,
  p_portfolio_url text,
  p_accept_terms boolean
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_user_id uuid := (SELECT auth.uid());
  v_application_id text;
BEGIN
  IF v_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_user_id AND role = 'member' AND NOT is_locked
  ) THEN
    RAISE EXCEPTION 'Not eligible to apply' USING ERRCODE = '42501';
  END IF;
  IF p_accept_terms IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Seller terms must be accepted' USING ERRCODE = '22023';
  END IF;
  IF length(btrim(p_full_name)) < 3 OR length(btrim(p_full_name)) > 120
    OR p_national_id !~ '^[0-9]{12}$'
    OR length(btrim(p_bank_name)) < 2 OR length(btrim(p_bank_name)) > 100
    OR p_bank_account_number !~ '^[0-9]{6,19}$'
    OR length(btrim(p_bank_account_holder)) < 3 OR length(btrim(p_bank_account_holder)) > 120
    OR length(btrim(p_specialty)) < 2 OR length(btrim(p_specialty)) > 100
    OR length(btrim(coalesce(p_bio, ''))) < 20 OR length(coalesce(p_bio, '')) > 2000
    OR length(coalesce(p_portfolio_url, '')) > 1000 THEN
    RAISE EXCEPTION 'Invalid seller application details' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.seller_applications (user_id, portfolio_url, specialty, bio)
  VALUES (v_user_id, nullif(btrim(p_portfolio_url), ''), btrim(p_specialty), btrim(coalesce(p_bio, '')))
  RETURNING id INTO v_application_id;

  INSERT INTO public.seller_application_private
    (application_id, full_name, national_id, bank_name, bank_account_number, bank_account_holder, terms_accepted_at)
  VALUES
    (v_application_id, btrim(p_full_name), p_national_id, btrim(p_bank_name),
     p_bank_account_number, btrim(p_bank_account_holder), now());

  RETURN v_application_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_seller_application(text,text,text,text,text,text,text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_seller_application(text,text,text,text,text,text,text,text,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_seller_application(p_application_id text,p_status text,p_reason text DEFAULT NULL)
RETURNS public.seller_applications
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_app public.seller_applications; v_profile public.profiles;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE='42501'; END IF;
  IF p_status NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'Invalid application status' USING ERRCODE='22023'; END IF;
  SELECT * INTO v_app FROM public.seller_applications WHERE id=p_application_id AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found' USING ERRCODE='P0002'; END IF;
  IF p_status='approved' AND NOT EXISTS (
    SELECT 1 FROM public.seller_application_private WHERE application_id=p_application_id AND terms_accepted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Seller verification details are required' USING ERRCODE='22023';
  END IF;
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
