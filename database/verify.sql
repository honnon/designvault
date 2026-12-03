DO $$
BEGIN
  IF (SELECT count(*) FROM users) <> 3 THEN RAISE EXCEPTION 'Unexpected users seed count'; END IF;
  IF (SELECT count(*) FROM sessions) <> 1 THEN RAISE EXCEPTION 'Unexpected sessions seed count'; END IF;
  IF (SELECT count(*) FROM categories) <> 3 THEN RAISE EXCEPTION 'Unexpected categories seed count'; END IF;
  IF (SELECT count(*) FROM creator_profiles) <> 1 THEN RAISE EXCEPTION 'Unexpected creator_profiles seed count'; END IF;
  IF (SELECT count(*) FROM products) <> 3 THEN RAISE EXCEPTION 'Unexpected products seed count'; END IF;
  IF (SELECT count(*) FROM membership_plans) <> 3 THEN RAISE EXCEPTION 'Unexpected membership_plans seed count'; END IF;
  IF (SELECT count(*) FROM orders) <> 1 THEN RAISE EXCEPTION 'Unexpected orders seed count'; END IF;
  IF (SELECT count(*) FROM order_items) <> 1 THEN RAISE EXCEPTION 'Unexpected order_items seed count'; END IF;
  IF (SELECT count(*) FROM payments) <> 1 THEN RAISE EXCEPTION 'Unexpected payments seed count'; END IF;
  IF (SELECT count(*) FROM entitlements) <> 1 THEN RAISE EXCEPTION 'Unexpected entitlements seed count'; END IF;
  IF (SELECT count(*) FROM download_quotas) <> 1 THEN RAISE EXCEPTION 'Unexpected download_quotas seed count'; END IF;
  IF (SELECT count(*) FROM downloads) <> 1 THEN RAISE EXCEPTION 'Unexpected downloads seed count'; END IF;
  IF (SELECT count(*) FROM memberships) <> 1 THEN RAISE EXCEPTION 'Unexpected memberships seed count'; END IF;
  IF (SELECT count(*) FROM wishlist_items) <> 1 THEN RAISE EXCEPTION 'Unexpected wishlist_items seed count'; END IF;
  IF (SELECT count(*) FROM reviews) <> 1 THEN RAISE EXCEPTION 'Unexpected reviews seed count'; END IF;
  IF (SELECT count(*) FROM coupons) <> 2 THEN RAISE EXCEPTION 'Unexpected coupons seed count'; END IF;
  IF (SELECT count(*) FROM coupon_users) <> 1 THEN RAISE EXCEPTION 'Unexpected coupon_users seed count'; END IF;
  IF (SELECT count(*) FROM password_reset_tokens) <> 1 THEN RAISE EXCEPTION 'Unexpected password_reset_tokens seed count'; END IF;
  IF (SELECT count(*) FROM articles) <> 1 THEN RAISE EXCEPTION 'Unexpected articles seed count'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM payments
    WHERE provider = 'development_mock' AND status = 'succeeded'
  ) THEN
    RAISE EXCEPTION 'Seed payment is not clearly marked as development mock';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM coupons
    WHERE discount_type = 'fixed' AND fixed_value_vnd = 50000 AND fixed_value_usd IS NULL
  ) THEN
    RAISE EXCEPTION 'Fixed coupon is not stored as whole-unit VND';
  END IF;

  BEGIN
    INSERT INTO users (id, name, email, password_hash)
    VALUES ('verification-duplicate-email', 'Invalid duplicate', 'ADMIN@DESIGNVAULT.DEV', 'not-a-real-hash');
    RAISE EXCEPTION 'User email unique index did not reject a case-insensitive duplicate';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO coupons (id, code, discount_type, percent_value)
    VALUES ('verification-invalid-coupon', 'DEV-INVALID', 'percent', NULL);
    RAISE EXCEPTION 'Coupon check constraint accepted a missing percentage value';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO wishlist_items (user_id, product_id)
    VALUES ('dev-member', 'dev-product-icons');
    RAISE EXCEPTION 'Wishlist composite primary key did not reject a duplicate';
  EXCEPTION WHEN unique_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO wishlist_items (user_id, product_id)
    VALUES ('missing-user', 'dev-product-icons');
    RAISE EXCEPTION 'Wishlist foreign key did not reject a missing user';
  EXCEPTION WHEN foreign_key_violation THEN
    NULL;
  END;

  BEGIN
    INSERT INTO reviews (
      id, user_id, product_id, user_name_snapshot, rating, comment
    ) VALUES (
      'verification-review-without-entitlement', 'dev-seller', 'dev-product-ui-kit',
      'Development Creator', 5, 'This review must be rejected.'
    );
    RAISE EXCEPTION 'Review trigger did not require an active entitlement';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$$;

BEGIN;
DO $$
DECLARE
  v_before integer;
  v_after integer;
  v_download_count bigint;
BEGIN
  SELECT downloads_used INTO v_before
  FROM download_quotas WHERE user_id = 'dev-member';

  PERFORM record_download('dev-member', 'dev-product-ui-kit');

  SELECT downloads_used INTO v_after
  FROM download_quotas WHERE user_id = 'dev-member';
  SELECT count(*) INTO v_download_count
  FROM downloads
  WHERE user_id = 'dev-member' AND product_id = 'dev-product-ui-kit';

  IF v_after <> v_before + 1 OR v_download_count <> 2 THEN
    RAISE EXCEPTION 'Successful download did not atomically update quota and history';
  END IF;

  BEGIN
    PERFORM record_download('dev-member', 'dev-product-icons');
    RAISE EXCEPTION 'Download without an entitlement was not rejected';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;

  UPDATE download_quotas SET downloads_used = download_limit WHERE user_id = 'dev-member';
  BEGIN
    PERFORM record_download('dev-member', 'dev-product-ui-kit');
    RAISE EXCEPTION 'Exhausted download quota was not rejected';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END;
$$;
ROLLBACK;

BEGIN;
DO $$
DECLARE
  v_user_id text;
  v_consumed_at timestamptz;
BEGIN
  SELECT token.user_id, token.consumed_at INTO v_user_id, v_consumed_at
  FROM consume_password_reset_token(repeat('a', 64)) AS token;

  IF v_user_id <> 'dev-member' OR v_consumed_at IS NULL THEN
    RAISE EXCEPTION 'Reset token was not consumed for its owner';
  END IF;

  BEGIN
    PERFORM consume_password_reset_token(repeat('a', 64));
    RAISE EXCEPTION 'Password reset token was accepted more than once';
  EXCEPTION WHEN no_data_found THEN
    NULL;
  END;
END;
$$;
ROLLBACK;

SELECT entity, row_count
FROM (
  SELECT 'users' AS entity, count(*) AS row_count FROM users
  UNION ALL SELECT 'sessions', count(*) FROM sessions
  UNION ALL SELECT 'categories', count(*) FROM categories
  UNION ALL SELECT 'creator_profiles', count(*) FROM creator_profiles
  UNION ALL SELECT 'products', count(*) FROM products
  UNION ALL SELECT 'membership_plans', count(*) FROM membership_plans
  UNION ALL SELECT 'orders', count(*) FROM orders
  UNION ALL SELECT 'order_items', count(*) FROM order_items
  UNION ALL SELECT 'payments', count(*) FROM payments
  UNION ALL SELECT 'entitlements', count(*) FROM entitlements
  UNION ALL SELECT 'download_quotas', count(*) FROM download_quotas
  UNION ALL SELECT 'downloads', count(*) FROM downloads
  UNION ALL SELECT 'memberships', count(*) FROM memberships
  UNION ALL SELECT 'wishlist_items', count(*) FROM wishlist_items
  UNION ALL SELECT 'reviews', count(*) FROM reviews
  UNION ALL SELECT 'coupons', count(*) FROM coupons
  UNION ALL SELECT 'coupon_users', count(*) FROM coupon_users
  UNION ALL SELECT 'password_reset_tokens', count(*) FROM password_reset_tokens
  UNION ALL SELECT 'articles', count(*) FROM articles
) AS counts
ORDER BY entity;
