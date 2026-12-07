-- Storage evaluates every permissive SELECT policy on storage.objects.
-- Keep application-table reads inside a security-definer helper so the
-- Storage service role does not need direct SELECT grants on public tables.
CREATE OR REPLACE FUNCTION public.can_read_product_file(p_object_name text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(
    public.is_active_profile()
    AND (
      public.is_admin()
      OR (
        public.is_seller()
        AND split_part(p_object_name, '/', 1) = (SELECT auth.uid())::text
        AND EXISTS (
          SELECT 1
          FROM public.products AS p
          WHERE p.id = split_part(p_object_name, '/', 2)
            AND p.seller_id = (SELECT auth.uid())
        )
      )
      OR EXISTS (
        SELECT 1
        FROM public.entitlements AS e
        JOIN public.products AS p ON p.id = e.product_id
        WHERE e.user_id = (SELECT auth.uid())
          AND e.status = 'active'
          AND p.status = 'published'
          AND p.download_path = p_object_name
      )
    ),
    false
  );
$$;

REVOKE ALL ON FUNCTION public.can_read_product_file(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_product_file(text) TO authenticated;

DROP POLICY IF EXISTS seller_read_own_product_files ON storage.objects;
DROP POLICY IF EXISTS buyer_read_entitled_product_files ON storage.objects;

CREATE POLICY authorized_product_file_read ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'product-files'
  AND public.can_read_product_file(name)
);
