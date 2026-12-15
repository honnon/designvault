-- Allow an approved Seller to add public preview assets only to their own products.
-- Product source files remain private in the product-files bucket.
DROP POLICY IF EXISTS seller_upload_product_previews ON storage.objects;

CREATE POLICY seller_upload_product_previews ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-previews'
    AND public.is_active_profile()
    AND public.is_seller()
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = (storage.foldername(name))[2]
        AND p.seller_id = (SELECT auth.uid())
    )
  );
