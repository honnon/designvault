BEGIN;

INSERT INTO users (id, name, email, password_hash, role, avatar_url, created_at, updated_at)
VALUES
  ('dev-admin', 'Development Admin', 'admin@designvault.dev', :'admin_password_hash', 'admin', 'https://example.invalid/dev-admin.png', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('dev-member', 'Development Member', 'member@designvault.dev', :'member_password_hash', 'member', 'https://example.invalid/dev-member.png', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('dev-seller', 'Development Creator', 'creator@designvault.dev', :'seller_password_hash', 'seller', 'https://example.invalid/dev-seller.png', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  password_hash = EXCLUDED.password_hash,
  role = EXCLUDED.role,
  avatar_url = EXCLUDED.avatar_url,
  updated_at = EXCLUDED.updated_at;

INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at)
VALUES ('dev-session-member', 'dev-member', repeat('1', 64), '2099-01-01 00:00:00+00', '2026-01-15 00:00:00+00')
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  token_hash = EXCLUDED.token_hash,
  expires_at = EXCLUDED.expires_at,
  created_at = EXCLUDED.created_at;

INSERT INTO categories (id, parent_id, name, slug, description, sort_order, is_active, created_at, updated_at)
VALUES
  ('cat-icon', NULL, 'Icon', 'icon', 'Bộ biểu tượng & Vector, SVG, PNG chất lượng cao', 1, true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('cat-font', NULL, 'Font & Typography', 'font-typography', 'Phông chữ & Chữ nghệ thuật, Variable Font, Editorial Serif', 2, true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('cat-stock', NULL, 'Stock Photos & Backgrounds', 'stock-photos-backgrounds', 'Ảnh kho & Ảnh nền 8K siêu nét, texture nghệ thuật', 3, true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('cat-mockups', NULL, 'Mockups', 'mockups', 'Mẫu sản phẩm & Khung cảnh thiết bị, bao bì Smart Object PSD', 4, true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00')
ON CONFLICT (id) DO UPDATE SET
  parent_id = EXCLUDED.parent_id,
  name = EXCLUDED.name,
  slug = EXCLUDED.slug,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active,
  updated_at = EXCLUDED.updated_at;

INSERT INTO creator_profiles (id, user_id, slug, name, handle, bio, avatar_url, location, featured, created_at, updated_at)
VALUES (
  'dev-creator-profile', 'dev-seller', 'development-creator', 'Development Creator',
  '@development-creator', 'Synthetic local database seed profile.', 'https://example.invalid/dev-creator.png',
  'Local development', false, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  slug = EXCLUDED.slug,
  name = EXCLUDED.name,
  handle = EXCLUDED.handle,
  bio = EXCLUDED.bio,
  avatar_url = EXCLUDED.avatar_url,
  location = EXCLUDED.location,
  featured = EXCLUDED.featured,
  updated_at = EXCLUDED.updated_at;

INSERT INTO products (
  id, slug, title, tagline, description, category_id, category_tag, subcategory, creator_profile_id,
  seller_id, price_vnd, price_usd, original_price_vnd, original_price_usd, is_free, price_model,
  thumbnail_url, gallery_urls, preview_video_url, tags, formats, software, file_size_text, version,
  license, rating, review_count, download_count, featured, trending, grid_span, download_url, status,
  created_at, updated_at
)
VALUES
  (
    'dev-product-ui-kit', 'dev-ui-kit', 'Development UI Kit', 'Synthetic database fixture',
    'Non-production product fixture used to validate relational links.', 'dev-category-ui', 'UI', 'Kits',
    'dev-creator-profile', 'dev-seller', 990000, 39.00, 1290000, 49.00, false, 'pro',
    'https://example.invalid/dev-ui-kit.png', ARRAY['https://example.invalid/dev-ui-kit-detail.png'],
    NULL, ARRAY['development', 'ui'], ARRAY['FIG'], ARRAY['Figma'], '12 MB', '1.0.0',
    'Development-only', 4.50, 1, 1, false, false, 'normal', 'https://example.invalid/dev-ui-kit.zip',
    'published', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
  ),
  (
    'dev-product-icons', 'dev-icons', 'Development Icon Set', 'Free synthetic fixture',
    'Free sample product for testing wishlist and free-price constraints.', 'dev-category-design', 'Icons', NULL,
    'dev-creator-profile', 'dev-seller', 0, 0, NULL, NULL, true, 'free',
    'https://example.invalid/dev-icons.png', ARRAY[]::text[], NULL,
    ARRAY['development', 'icons'], ARRAY['SVG', 'PNG'], ARRAY['Figma'], '2 MB', '1.0.0',
    'Development-only', 0, 0, 0, false, false, NULL, 'https://example.invalid/dev-icons.zip',
    'published', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
  ),
  (
    'dev-product-motion', 'dev-motion-pack', 'Development Motion Pack', 'Synthetic motion fixture',
    'Non-production motion product fixture.', 'dev-category-motion', 'Motion', NULL,
    'dev-creator-profile', 'dev-seller', 250000, 9.50, NULL, NULL, false, 'premium',
    'https://example.invalid/dev-motion.png', ARRAY[]::text[], NULL,
    ARRAY['development', 'motion'], ARRAY['MP4'], ARRAY['After Effects'], '18 MB', '1.0.0',
    'Development-only', 0, 0, 0, false, false, NULL, 'https://example.invalid/dev-motion.zip',
    'draft', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
  )
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  tagline = EXCLUDED.tagline,
  description = EXCLUDED.description,
  category_id = EXCLUDED.category_id,
  category_tag = EXCLUDED.category_tag,
  subcategory = EXCLUDED.subcategory,
  creator_profile_id = EXCLUDED.creator_profile_id,
  seller_id = EXCLUDED.seller_id,
  price_vnd = EXCLUDED.price_vnd,
  price_usd = EXCLUDED.price_usd,
  original_price_vnd = EXCLUDED.original_price_vnd,
  original_price_usd = EXCLUDED.original_price_usd,
  is_free = EXCLUDED.is_free,
  price_model = EXCLUDED.price_model,
  thumbnail_url = EXCLUDED.thumbnail_url,
  gallery_urls = EXCLUDED.gallery_urls,
  preview_video_url = EXCLUDED.preview_video_url,
  tags = EXCLUDED.tags,
  formats = EXCLUDED.formats,
  software = EXCLUDED.software,
  file_size_text = EXCLUDED.file_size_text,
  version = EXCLUDED.version,
  license = EXCLUDED.license,
  featured = EXCLUDED.featured,
  trending = EXCLUDED.trending,
  grid_span = EXCLUDED.grid_span,
  download_url = EXCLUDED.download_url,
  status = EXCLUDED.status,
  updated_at = EXCLUDED.updated_at;

INSERT INTO membership_plans (
  id, name, price_vnd, price_usd, download_limit, billing_interval, description, is_active, created_at, updated_at
)
VALUES
  ('free', 'Free (Development)', 0, 0, 10, 'month', 'Synthetic free plan; no billing.', true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('pro', 'Pro (Development)', 99000, 4.00, 50, 'month', 'Plan fixture only; no subscription is charged.', true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'),
  ('studio', 'Studio (Development)', 299000, 12.00, 200, 'month', 'Plan fixture only; no subscription is charged.', true, '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_vnd = EXCLUDED.price_vnd,
  price_usd = EXCLUDED.price_usd,
  download_limit = EXCLUDED.download_limit,
  billing_interval = EXCLUDED.billing_interval,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  updated_at = EXCLUDED.updated_at;

INSERT INTO coupons (
  id, code, discount_type, percent_value, fixed_value_vnd, fixed_value_usd,
  description, min_order_value_vnd, min_order_value_usd,
  max_discount_vnd, max_discount_usd, usage_limit, used_count, is_active, expires_at,
  created_by, created_at, updated_at
)
VALUES
  (
    'dev-coupon-welcome', 'DEV-WELCOME-10', 'percent', 10, NULL, NULL,
    'Synthetic percentage coupon for local validation.', 0, 0, 200000, 8.00, 25, 0, true,
    '2099-01-01 00:00:00+00', 'dev-admin', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
  ),
  (
    'dev-coupon-fixed', 'DEV-FIXED-50000', 'fixed', NULL, 50000, NULL,
    'Synthetic fixed-VND coupon for local validation.', 250000, NULL, 50000, NULL, 10, 0, true,
    '2099-01-01 00:00:00+00', 'dev-admin', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
  )
ON CONFLICT (id) DO UPDATE SET
  code = EXCLUDED.code,
  discount_type = EXCLUDED.discount_type,
  percent_value = EXCLUDED.percent_value,
  fixed_value_vnd = EXCLUDED.fixed_value_vnd,
  fixed_value_usd = EXCLUDED.fixed_value_usd,
  description = EXCLUDED.description,
  min_order_value_vnd = EXCLUDED.min_order_value_vnd,
  min_order_value_usd = EXCLUDED.min_order_value_usd,
  max_discount_vnd = EXCLUDED.max_discount_vnd,
  max_discount_usd = EXCLUDED.max_discount_usd,
  usage_limit = EXCLUDED.usage_limit,
  used_count = EXCLUDED.used_count,
  is_active = EXCLUDED.is_active,
  expires_at = EXCLUDED.expires_at,
  created_by = EXCLUDED.created_by,
  updated_at = EXCLUDED.updated_at;

INSERT INTO orders (
  id, user_id, currency, subtotal_vnd, subtotal_usd, discount_vnd, discount_usd,
  total_vnd, total_usd, coupon_id, coupon_code, payment_method, status, payment_status,
  created_at, updated_at
)
VALUES (
  'dev-order-001', 'dev-member', 'VND', 990000, 39.00, 0, 0, 990000, 39.00,
  NULL, NULL, 'development_mock', 'completed', 'paid',
  '2026-01-16 00:00:00+00', '2026-01-16 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  currency = EXCLUDED.currency,
  subtotal_vnd = EXCLUDED.subtotal_vnd,
  subtotal_usd = EXCLUDED.subtotal_usd,
  discount_vnd = EXCLUDED.discount_vnd,
  discount_usd = EXCLUDED.discount_usd,
  total_vnd = EXCLUDED.total_vnd,
  total_usd = EXCLUDED.total_usd,
  coupon_id = EXCLUDED.coupon_id,
  coupon_code = EXCLUDED.coupon_code,
  payment_method = EXCLUDED.payment_method,
  status = EXCLUDED.status,
  payment_status = EXCLUDED.payment_status,
  updated_at = EXCLUDED.updated_at;

INSERT INTO order_items (
  id, order_id, product_id, seller_id, quantity, title_snapshot, thumbnail_url_snapshot,
  unit_price_vnd, unit_price_usd, license_snapshot, download_url_snapshot, created_at
)
VALUES (
  'dev-order-item-001', 'dev-order-001', 'dev-product-ui-kit', 'dev-seller', 1,
  'Development UI Kit', 'https://example.invalid/dev-ui-kit.png', 990000, 39.00,
  'Development-only', 'https://example.invalid/dev-ui-kit.zip', '2026-01-16 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  order_id = EXCLUDED.order_id,
  product_id = EXCLUDED.product_id,
  seller_id = EXCLUDED.seller_id,
  quantity = EXCLUDED.quantity,
  title_snapshot = EXCLUDED.title_snapshot,
  thumbnail_url_snapshot = EXCLUDED.thumbnail_url_snapshot,
  unit_price_vnd = EXCLUDED.unit_price_vnd,
  unit_price_usd = EXCLUDED.unit_price_usd,
  license_snapshot = EXCLUDED.license_snapshot,
  download_url_snapshot = EXCLUDED.download_url_snapshot;

INSERT INTO payments (
  id, order_id, provider, provider_reference, amount_vnd, amount_usd, currency, status, metadata,
  created_at, updated_at
)
VALUES (
  'dev-payment-001', 'dev-order-001', 'development_mock', 'dev-payment-ref-001',
  990000, NULL, 'VND', 'succeeded', '{"developmentOnly": true}'::jsonb,
  '2026-01-16 00:00:00+00', '2026-01-16 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  order_id = EXCLUDED.order_id,
  provider = EXCLUDED.provider,
  provider_reference = EXCLUDED.provider_reference,
  amount_vnd = EXCLUDED.amount_vnd,
  amount_usd = EXCLUDED.amount_usd,
  currency = EXCLUDED.currency,
  status = EXCLUDED.status,
  metadata = EXCLUDED.metadata,
  updated_at = EXCLUDED.updated_at;

INSERT INTO entitlements (id, user_id, product_id, order_id, source, source_id, status, granted_at)
VALUES (
  'dev-entitlement-001', 'dev-member', 'dev-product-ui-kit', 'dev-order-001',
  'order', 'dev-order-001', 'active', '2026-01-16 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  product_id = EXCLUDED.product_id,
  order_id = EXCLUDED.order_id,
  source = EXCLUDED.source,
  source_id = EXCLUDED.source_id,
  status = EXCLUDED.status,
  granted_at = EXCLUDED.granted_at;

INSERT INTO download_quotas (user_id, download_limit, downloads_used, period_start, period_end, updated_at)
VALUES ('dev-member', 10, 1, '2026-10-01 00:00:00+00', '2026-11-01 00:00:00+00', '2026-10-02 00:00:00+00')
ON CONFLICT (user_id) DO UPDATE SET
  download_limit = EXCLUDED.download_limit,
  downloads_used = EXCLUDED.downloads_used,
  period_start = EXCLUDED.period_start,
  period_end = EXCLUDED.period_end,
  updated_at = EXCLUDED.updated_at;

INSERT INTO downloads (id, user_id, product_id, entitlement_id, downloaded_at)
VALUES ('dev-download-001', 'dev-member', 'dev-product-ui-kit', 'dev-entitlement-001', '2026-01-17 00:00:00+00')
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  product_id = EXCLUDED.product_id,
  entitlement_id = EXCLUDED.entitlement_id,
  downloaded_at = EXCLUDED.downloaded_at;

INSERT INTO memberships (
  id, user_id, plan_id, status, billing_provider, provider_subscription_id,
  current_period_start, current_period_end, cancel_at_period_end, started_at, expires_at,
  created_at, updated_at
)
VALUES (
  'dev-membership-001', 'dev-member', 'free', 'active', NULL, NULL,
  '2026-10-01 00:00:00+00', '2026-11-01 00:00:00+00', false,
  '2026-10-01 00:00:00+00', NULL, '2026-10-01 00:00:00+00', '2026-10-01 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  plan_id = EXCLUDED.plan_id,
  status = EXCLUDED.status,
  billing_provider = EXCLUDED.billing_provider,
  provider_subscription_id = EXCLUDED.provider_subscription_id,
  current_period_start = EXCLUDED.current_period_start,
  current_period_end = EXCLUDED.current_period_end,
  cancel_at_period_end = EXCLUDED.cancel_at_period_end,
  started_at = EXCLUDED.started_at,
  expires_at = EXCLUDED.expires_at,
  updated_at = EXCLUDED.updated_at;

INSERT INTO wishlist_items (user_id, product_id, created_at)
VALUES ('dev-member', 'dev-product-icons', '2026-01-17 00:00:00+00')
ON CONFLICT (user_id, product_id) DO UPDATE SET created_at = EXCLUDED.created_at;

INSERT INTO reviews (
  id, user_id, product_id, user_name_snapshot, user_avatar_snapshot, rating, comment,
  status, moderated_by, moderation_note, created_at, updated_at
)
VALUES (
  'dev-review-001', 'dev-member', 'dev-product-ui-kit', 'Development Member',
  'https://example.invalid/dev-member.png', 5, 'Synthetic review for local database validation.',
  'approved', 'dev-admin', 'Development-only moderation fixture.',
  '2026-01-18 00:00:00+00', '2026-01-18 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  product_id = EXCLUDED.product_id,
  user_name_snapshot = EXCLUDED.user_name_snapshot,
  user_avatar_snapshot = EXCLUDED.user_avatar_snapshot,
  rating = EXCLUDED.rating,
  comment = EXCLUDED.comment,
  status = EXCLUDED.status,
  moderated_by = EXCLUDED.moderated_by,
  moderation_note = EXCLUDED.moderation_note,
  updated_at = EXCLUDED.updated_at;

INSERT INTO coupon_users (coupon_id, user_id, created_at)
VALUES ('dev-coupon-welcome', 'dev-member', '2026-01-15 00:00:00+00')
ON CONFLICT (coupon_id, user_id) DO UPDATE SET created_at = EXCLUDED.created_at;

INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, used_at, created_at)
VALUES (
  'dev-reset-token-001', 'dev-member', repeat('a', 64),
  '2099-01-01 00:00:00+00', NULL, '2026-01-15 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  user_id = EXCLUDED.user_id,
  token_hash = EXCLUDED.token_hash,
  expires_at = EXCLUDED.expires_at,
  used_at = EXCLUDED.used_at,
  created_at = EXCLUDED.created_at;

INSERT INTO articles (
  id, slug, title, category, read_time, image_url, excerpt, content,
  author_user_id, author_name_snapshot, author_avatar_snapshot, published_at, status,
  created_at, updated_at
)
VALUES (
  'dev-article-001', 'development-database-seed',
  'Development Database Seed', 'Engineering', '1 min read',
  'https://example.invalid/dev-article.png',
  'Synthetic article fixture; not a public editorial post.',
  'This record exists only to validate the relational article schema.',
  'dev-admin', 'Development Admin', 'https://example.invalid/dev-admin.png',
  '2026-01-15 00:00:00+00', 'draft', '2026-01-15 00:00:00+00', '2026-01-15 00:00:00+00'
)
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug,
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  read_time = EXCLUDED.read_time,
  image_url = EXCLUDED.image_url,
  excerpt = EXCLUDED.excerpt,
  content = EXCLUDED.content,
  author_user_id = EXCLUDED.author_user_id,
  author_name_snapshot = EXCLUDED.author_name_snapshot,
  author_avatar_snapshot = EXCLUDED.author_avatar_snapshot,
  published_at = EXCLUDED.published_at,
  status = EXCLUDED.status,
  updated_at = EXCLUDED.updated_at;

COMMIT;
