-- Keep the public Catalog counter in sync with authorized download events.
CREATE OR REPLACE FUNCTION public.increment_product_download_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.products
  SET download_count = download_count + 1,
      updated_at = now()
  WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_product_download_count() FROM PUBLIC;
CREATE TRIGGER downloads_increment_product_count
  AFTER INSERT ON public.downloads
  FOR EACH ROW EXECUTE FUNCTION public.increment_product_download_count();
