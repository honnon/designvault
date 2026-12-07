-- Replace broad bucket-wide Admin writes and tighten Seller preview updates/deletes
-- to products owned by the signed-in Seller.
DROP POLICY IF EXISTS product_previews_admin_upload ON storage.objects;
DROP POLICY IF EXISTS product_previews_admin_update ON storage.objects;
DROP POLICY IF EXISTS product_previews_admin_delete ON storage.objects;
DROP POLICY IF EXISTS product_files_admin_upload ON storage.objects;
DROP POLICY IF EXISTS product_files_admin_update ON storage.objects;
DROP POLICY IF EXISTS product_files_admin_delete ON storage.objects;
DROP POLICY IF EXISTS seller_update_product_previews ON storage.objects;
DROP POLICY IF EXISTS seller_delete_product_previews ON storage.objects;

CREATE POLICY admin_upload_product_files ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-files'
    AND public.is_active_profile()
    AND public.is_admin()
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY admin_update_product_files ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-files'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  )
  WITH CHECK (
    bucket_id = 'product-files'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY admin_delete_product_files ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-files'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY admin_upload_product_previews ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-previews'
    AND public.is_active_profile()
    AND public.is_admin()
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY admin_update_product_previews ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-previews'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  )
  WITH CHECK (
    bucket_id = 'product-previews'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY admin_delete_product_previews ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-previews'
    AND public.is_active_profile()
    AND public.is_admin()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
    )
  );

CREATE POLICY seller_update_product_previews ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-previews'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.is_seller()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
        AND p.seller_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    bucket_id = 'product-previews'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.is_seller()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
        AND p.seller_id = (SELECT auth.uid())
    )
  );

CREATE POLICY seller_delete_product_previews ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-previews'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.is_seller()
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
        AND p.seller_id = (SELECT auth.uid())
    )
  );
