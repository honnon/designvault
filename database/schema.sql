BEGIN;

CREATE TABLE users (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user'
    CHECK (role IN ('visitor', 'member', 'seller', 'user', 'admin')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));

CREATE TABLE sessions (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_user_expiry_idx ON sessions (user_id, expires_at);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE categories (
  id text PRIMARY KEY,
  parent_id text REFERENCES categories(id) ON UPDATE CASCADE ON DELETE SET NULL,
  name text NOT NULL,
  slug text NOT NULL,
  description text NOT NULL DEFAULT '',
  thumbnail_url text,
  color text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX categories_slug_lower_uq ON categories (lower(slug));
CREATE INDEX categories_parent_sort_idx ON categories (parent_id, sort_order);

CREATE TABLE creator_profiles (
  id text PRIMARY KEY,
  user_id text UNIQUE REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  handle text NOT NULL UNIQUE,
  bio text NOT NULL DEFAULT '',
  avatar_url text NOT NULL,
  location text,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX creator_profiles_name_idx ON creator_profiles (name);

CREATE TABLE products (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  category_id text NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  category_tag text,
  subcategory text,
  creator_profile_id text NOT NULL REFERENCES creator_profiles(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  seller_id text REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  price_vnd numeric(14, 0) NOT NULL DEFAULT 0 CHECK (price_vnd >= 0),
  price_usd numeric(12, 2) NOT NULL DEFAULT 0 CHECK (price_usd >= 0),
  original_price_vnd numeric(14, 0) CHECK (original_price_vnd >= 0),
  original_price_usd numeric(12, 2) CHECK (original_price_usd >= 0),
  is_free boolean NOT NULL DEFAULT false,
  price_model text NOT NULL DEFAULT 'pro' CHECK (price_model IN ('free', 'pro', 'premium')),
  thumbnail_url text NOT NULL,
  gallery_urls text[] NOT NULL DEFAULT '{}',
  preview_video_url text,
  tags text[] NOT NULL DEFAULT '{}',
  formats text[] NOT NULL DEFAULT '{}',
  software text[] NOT NULL DEFAULT '{}',
  file_size_text text NOT NULL DEFAULT '',
  version text NOT NULL DEFAULT '1.0.0',
  license text NOT NULL DEFAULT 'Commercial Use',
  rating numeric(3, 2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  review_count integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  download_count bigint NOT NULL DEFAULT 0 CHECK (download_count >= 0),
  featured boolean NOT NULL DEFAULT false,
  trending boolean NOT NULL DEFAULT false,
  grid_span text CHECK (grid_span IN ('normal', 'tall', 'wide')),
  download_url text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT is_free OR (price_vnd = 0 AND price_usd = 0))
);
CREATE INDEX products_category_status_idx ON products (category_id, status);
CREATE INDEX products_creator_status_idx ON products (creator_profile_id, status);
CREATE INDEX products_seller_idx ON products (seller_id);
CREATE INDEX products_created_at_idx ON products (created_at DESC);

CREATE TABLE membership_plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_vnd numeric(14, 0) NOT NULL DEFAULT 0 CHECK (price_vnd >= 0),
  price_usd numeric(12, 2) NOT NULL DEFAULT 0 CHECK (price_usd >= 0),
  download_limit integer NOT NULL CHECK (download_limit >= 0),
  billing_interval text NOT NULL DEFAULT 'month'
    CHECK (billing_interval IN ('month', 'year', 'lifetime')),
  description text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE orders (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  currency char(3) NOT NULL CHECK (currency IN ('VND', 'USD')),
  subtotal_vnd numeric(14, 0) NOT NULL DEFAULT 0 CHECK (subtotal_vnd >= 0),
  subtotal_usd numeric(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal_usd >= 0),
  discount_vnd numeric(14, 0) NOT NULL DEFAULT 0 CHECK (discount_vnd >= 0),
  discount_usd numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_usd >= 0),
  total_vnd numeric(14, 0) NOT NULL CHECK (total_vnd >= 0),
  total_usd numeric(12, 2) NOT NULL CHECK (total_usd >= 0),
  coupon_id text,
  coupon_code text,
  payment_method text NOT NULL DEFAULT 'development_mock',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled', 'refunded')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_vnd <= subtotal_vnd AND discount_usd <= subtotal_usd),
  CHECK (total_vnd = subtotal_vnd - discount_vnd AND total_usd = subtotal_usd - discount_usd)
);
CREATE INDEX orders_user_created_idx ON orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders (status, created_at DESC);

CREATE TABLE order_items (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  product_id text NOT NULL REFERENCES products(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  seller_id text REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  title_snapshot text NOT NULL,
  thumbnail_url_snapshot text NOT NULL DEFAULT '',
  unit_price_vnd numeric(14, 0) NOT NULL CHECK (unit_price_vnd >= 0),
  unit_price_usd numeric(12, 2) NOT NULL CHECK (unit_price_usd >= 0),
  license_snapshot text NOT NULL DEFAULT '',
  download_url_snapshot text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, product_id),
  UNIQUE (id, order_id, product_id)
);
CREATE INDEX order_items_product_idx ON order_items (product_id);
CREATE INDEX order_items_seller_idx ON order_items (seller_id);

CREATE TABLE payments (
  id text PRIMARY KEY,
  order_id text NOT NULL REFERENCES orders(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'development_mock',
  provider_reference text UNIQUE,
  amount_vnd numeric(14, 0) CHECK (amount_vnd >= 0),
  amount_usd numeric(12, 2) CHECK (amount_usd >= 0),
  currency char(3) NOT NULL CHECK (currency IN ('VND', 'USD')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (currency = 'VND' AND amount_vnd IS NOT NULL AND amount_usd IS NULL)
    OR (currency = 'USD' AND amount_usd IS NOT NULL AND amount_vnd IS NULL)
  )
);
CREATE INDEX payments_order_created_idx ON payments (order_id, created_at DESC);
CREATE INDEX payments_status_created_idx ON payments (status, created_at DESC);

CREATE TABLE entitlements (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  product_id text NOT NULL REFERENCES products(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  order_id text REFERENCES orders(id) ON UPDATE CASCADE ON DELETE SET NULL,
  source text NOT NULL CHECK (source IN ('order', 'free')),
  source_id text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id),
  UNIQUE (id, user_id, product_id),
  CHECK ((source = 'order') = (order_id IS NOT NULL))
);
CREATE INDEX entitlements_user_status_idx ON entitlements (user_id, status);
CREATE INDEX entitlements_product_idx ON entitlements (product_id);

CREATE TABLE download_quotas (
  user_id text PRIMARY KEY REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  download_limit integer NOT NULL CHECK (download_limit >= 0),
  downloads_used integer NOT NULL DEFAULT 0 CHECK (downloads_used >= 0),
  period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (period_end > period_start)
);
CREATE INDEX download_quotas_period_end_idx ON download_quotas (period_end);

CREATE TABLE downloads (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  product_id text NOT NULL,
  entitlement_id text NOT NULL,
  downloaded_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (entitlement_id, user_id, product_id)
    REFERENCES entitlements(id, user_id, product_id) ON UPDATE CASCADE ON DELETE RESTRICT
);
CREATE INDEX downloads_user_created_idx ON downloads (user_id, downloaded_at DESC);
CREATE INDEX downloads_product_created_idx ON downloads (product_id, downloaded_at DESC);

CREATE TABLE memberships (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  plan_id text NOT NULL REFERENCES membership_plans(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'cancelled', 'expired')),
  billing_provider text,
  provider_subscription_id text UNIQUE,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (current_period_end IS NULL OR current_period_start IS NULL OR current_period_end > current_period_start),
  CHECK (expires_at IS NULL OR expires_at > started_at)
);
CREATE INDEX memberships_user_status_idx ON memberships (user_id, status, started_at DESC);

CREATE TABLE wishlist_items (
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);
CREATE INDEX wishlist_items_product_idx ON wishlist_items (product_id);

CREATE TABLE reviews (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  product_id text NOT NULL REFERENCES products(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  user_name_snapshot text NOT NULL,
  user_avatar_snapshot text,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL CHECK (length(btrim(comment)) > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  moderated_by text REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, product_id)
    REFERENCES entitlements(user_id, product_id) ON UPDATE CASCADE ON DELETE RESTRICT,
  UNIQUE (user_id, product_id)
);
CREATE INDEX reviews_product_status_created_idx ON reviews (product_id, status, created_at DESC);
CREATE INDEX reviews_user_idx ON reviews (user_id);

CREATE TABLE coupons (
  id text PRIMARY KEY,
  code text NOT NULL,
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  percent_value numeric(5, 2),
  fixed_value_vnd numeric(14, 0),
  fixed_value_usd numeric(12, 2),
  description text,
  min_order_value_vnd numeric(14, 0) CHECK (min_order_value_vnd >= 0),
  min_order_value_usd numeric(12, 2) CHECK (min_order_value_usd >= 0),
  max_discount_vnd numeric(14, 0) CHECK (max_discount_vnd >= 0),
  max_discount_usd numeric(12, 2) CHECK (max_discount_usd >= 0),
  usage_limit integer CHECK (usage_limit > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz,
  created_by text REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (usage_limit IS NULL OR used_count <= usage_limit),
  CHECK (
    (discount_type = 'percent'
      AND percent_value IS NOT NULL
      AND percent_value > 0 AND percent_value <= 100
      AND fixed_value_vnd IS NULL AND fixed_value_usd IS NULL)
    OR
    (discount_type = 'fixed'
      AND percent_value IS NULL
      AND num_nonnulls(fixed_value_vnd, fixed_value_usd) = 1
      AND coalesce(fixed_value_vnd, fixed_value_usd) > 0)
  )
);
CREATE UNIQUE INDEX coupons_code_upper_uq ON coupons (upper(code));
CREATE INDEX coupons_active_expiry_idx ON coupons (is_active, expires_at);

CREATE TABLE coupon_users (
  coupon_id text NOT NULL REFERENCES coupons(id) ON UPDATE CASCADE ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (coupon_id, user_id)
);
CREATE INDEX coupon_users_user_idx ON coupon_users (user_id);

CREATE TABLE password_reset_tokens (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  token_hash char(64) NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at),
  CHECK (used_at IS NULL OR used_at >= created_at)
);
CREATE INDEX password_reset_tokens_user_expiry_idx ON password_reset_tokens (user_id, expires_at);

CREATE TABLE articles (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  read_time text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  excerpt text NOT NULL DEFAULT '',
  content text,
  author_user_id text REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  author_name_snapshot text,
  author_avatar_snapshot text,
  published_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX articles_status_published_idx ON articles (status, published_at DESC);
CREATE INDEX articles_category_status_idx ON articles (category, status);

ALTER TABLE orders
  ADD CONSTRAINT orders_coupon_fk FOREIGN KEY (coupon_id)
    REFERENCES coupons(id) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'users', 'categories', 'creator_profiles', 'products', 'membership_plans',
    'orders', 'payments', 'download_quotas', 'memberships', 'reviews',
    'coupons', 'articles'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      v_table || '_set_updated_at',
      v_table
    );
  END LOOP;
END;
$$;

CREATE FUNCTION record_download(p_user_id text, p_product_id text)
RETURNS TABLE (download_id text, downloaded_at timestamptz, downloads_used integer, download_limit integer)
LANGUAGE plpgsql AS $$
DECLARE
  v_quota download_quotas%ROWTYPE;
  v_entitlement_id text;
  v_download_id text := gen_random_uuid()::text;
  v_downloaded_at timestamptz;
  v_downloads_used integer;
  v_download_limit integer;
BEGIN
  SELECT dq.* INTO v_quota
  FROM download_quotas AS dq
  WHERE dq.user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Download quota is not configured for this user'
      USING ERRCODE = 'P0002';
  END IF;

  SELECT e.id INTO v_entitlement_id
  FROM entitlements AS e
  WHERE e.user_id = p_user_id
    AND e.product_id = p_product_id
    AND e.status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'An active entitlement is required to download this product'
      USING ERRCODE = '42501';
  END IF;

  IF v_quota.downloads_used >= v_quota.download_limit THEN
    RAISE EXCEPTION 'Download quota is exhausted'
      USING ERRCODE = '23514';
  END IF;

  UPDATE download_quotas AS dq
  SET downloads_used = dq.downloads_used + 1
  WHERE dq.user_id = p_user_id
  RETURNING dq.downloads_used, dq.download_limit
  INTO v_downloads_used, v_download_limit;

  INSERT INTO downloads (id, user_id, product_id, entitlement_id)
  VALUES (v_download_id, p_user_id, p_product_id, v_entitlement_id)
  RETURNING downloads.downloaded_at INTO v_downloaded_at;

  RETURN QUERY SELECT v_download_id, v_downloaded_at, v_downloads_used, v_download_limit;
END;
$$;

CREATE FUNCTION require_active_review_entitlement() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM entitlements AS e
    WHERE e.user_id = NEW.user_id
      AND e.product_id = NEW.product_id
      AND e.status = 'active'
  ) THEN
    RAISE EXCEPTION 'An active entitlement is required to review this product'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER reviews_require_active_entitlement
  BEFORE INSERT OR UPDATE OF user_id, product_id ON reviews
  FOR EACH ROW EXECUTE FUNCTION require_active_review_entitlement();

CREATE FUNCTION consume_password_reset_token(p_token_hash text)
RETURNS TABLE (user_id text, consumed_at timestamptz)
LANGUAGE plpgsql AS $$
DECLARE
  v_token password_reset_tokens%ROWTYPE;
  v_user_id text;
  v_consumed_at timestamptz;
BEGIN
  SELECT t.* INTO v_token
  FROM password_reset_tokens AS t
  WHERE t.token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND OR v_token.used_at IS NOT NULL OR v_token.expires_at <= now() THEN
    RAISE EXCEPTION 'Password reset token is invalid, expired, or already used'
      USING ERRCODE = 'P0002';
  END IF;

  UPDATE password_reset_tokens AS t
  SET used_at = now()
  WHERE t.id = v_token.id
  RETURNING t.user_id, t.used_at INTO v_user_id, v_consumed_at;

  RETURN QUERY SELECT v_user_id, v_consumed_at;
END;
$$;

COMMIT;
