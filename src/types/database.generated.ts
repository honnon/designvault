export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      articles: {
        Row: {
          author_avatar_snapshot: string | null
          author_name_snapshot: string | null
          author_user_id: string | null
          category: string
          content: string | null
          created_at: string
          excerpt: string
          id: string
          image_url: string
          published_at: string
          read_time: string
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_avatar_snapshot?: string | null
          author_name_snapshot?: string | null
          author_user_id?: string | null
          category: string
          content?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          image_url?: string
          published_at?: string
          read_time?: string
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_avatar_snapshot?: string | null
          author_name_snapshot?: string | null
          author_user_id?: string | null
          category?: string
          content?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          image_url?: string
          published_at?: string
          read_time?: string
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_user_id_fkey"
            columns: ["author_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          color: string | null
          created_at: string
          description: string
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_users: {
        Row: {
          coupon_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_users_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_users_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          discount_type: string
          expires_at: string | null
          fixed_value_usd: number | null
          fixed_value_vnd: number | null
          id: string
          is_active: boolean
          max_discount_usd: number | null
          max_discount_vnd: number | null
          min_order_value_usd: number | null
          min_order_value_vnd: number | null
          percent_value: number | null
          updated_at: string
          usage_limit: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type: string
          expires_at?: string | null
          fixed_value_usd?: number | null
          fixed_value_vnd?: number | null
          id?: string
          is_active?: boolean
          max_discount_usd?: number | null
          max_discount_vnd?: number | null
          min_order_value_usd?: number | null
          min_order_value_vnd?: number | null
          percent_value?: number | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          discount_type?: string
          expires_at?: string | null
          fixed_value_usd?: number | null
          fixed_value_vnd?: number | null
          id?: string
          is_active?: boolean
          max_discount_usd?: number | null
          max_discount_vnd?: number | null
          min_order_value_usd?: number | null
          min_order_value_vnd?: number | null
          percent_value?: number | null
          updated_at?: string
          usage_limit?: number | null
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "coupons_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_profiles: {
        Row: {
          avatar_url: string
          bio: string
          created_at: string
          featured: boolean
          handle: string
          id: string
          location: string | null
          name: string
          slug: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url: string
          bio?: string
          created_at?: string
          featured?: boolean
          handle: string
          id?: string
          location?: string | null
          name: string
          slug: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          avatar_url?: string
          bio?: string
          created_at?: string
          featured?: boolean
          handle?: string
          id?: string
          location?: string | null
          name?: string
          slug?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creator_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      download_quotas: {
        Row: {
          download_limit: number
          downloads_used: number
          period_end: string
          period_start: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          download_limit: number
          downloads_used?: number
          period_end: string
          period_start: string
          updated_at?: string
          user_id: string
        }
        Update: {
          download_limit?: number
          downloads_used?: number
          period_end?: string
          period_start?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_quotas_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      downloads: {
        Row: {
          downloaded_at: string
          entitlement_id: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          downloaded_at?: string
          entitlement_id: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          downloaded_at?: string
          entitlement_id?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "downloads_entitlement_id_user_id_product_id_fkey"
            columns: ["entitlement_id", "user_id", "product_id"]
            isOneToOne: false
            referencedRelation: "entitlements"
            referencedColumns: ["id", "user_id", "product_id"]
          },
        ]
      }
      entitlements: {
        Row: {
          granted_at: string
          id: string
          order_id: string | null
          product_id: string
          source: string
          source_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          id?: string
          order_id?: string | null
          product_id: string
          source: string
          source_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          granted_at?: string
          id?: string
          order_id?: string | null
          product_id?: string
          source?: string
          source_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entitlements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entitlements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      membership_plans: {
        Row: {
          billing_interval: string
          created_at: string
          description: string
          download_limit: number
          id: string
          is_active: boolean
          name: string
          price_usd: number
          price_vnd: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          created_at?: string
          description?: string
          download_limit: number
          id?: string
          is_active?: boolean
          name: string
          price_usd?: number
          price_vnd?: number
          updated_at?: string
        }
        Update: {
          billing_interval?: string
          created_at?: string
          description?: string
          download_limit?: number
          id?: string
          is_active?: boolean
          name?: string
          price_usd?: number
          price_vnd?: number
          updated_at?: string
        }
        Relationships: []
      }
      memberships: {
        Row: {
          billing_provider: string | null
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          expires_at: string | null
          id: string
          plan_id: string
          provider_subscription_id: string | null
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          expires_at?: string | null
          id?: string
          plan_id: string
          provider_subscription_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_provider?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          expires_at?: string | null
          id?: string
          plan_id?: string
          provider_subscription_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "membership_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          download_path_snapshot: string | null
          id: string
          license_snapshot: string
          order_id: string
          product_id: string
          quantity: number
          seller_id: string | null
          thumbnail_url_snapshot: string
          title_snapshot: string
          unit_price_usd: number
          unit_price_vnd: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          download_path_snapshot?: string | null
          id?: string
          license_snapshot?: string
          order_id: string
          product_id: string
          quantity?: number
          seller_id?: string | null
          thumbnail_url_snapshot?: string
          title_snapshot: string
          unit_price_usd: number
          unit_price_vnd: number
        }
        Update: {
          created_at?: string
          download_path_snapshot?: string | null
          id?: string
          license_snapshot?: string
          order_id?: string
          product_id?: string
          quantity?: number
          seller_id?: string | null
          thumbnail_url_snapshot?: string
          title_snapshot?: string
          unit_price_usd?: number
          unit_price_vnd?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: string
          discount_usd: number
          discount_vnd: number
          id: string
          payment_method: string
          payment_status: string
          status: string
          subtotal_usd: number
          subtotal_vnd: number
          total_usd: number
          total_vnd: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency: string
          discount_usd?: number
          discount_vnd?: number
          id?: string
          payment_method?: string
          payment_status?: string
          status?: string
          subtotal_usd?: number
          subtotal_vnd?: number
          total_usd: number
          total_vnd: number
          updated_at?: string
          user_id: string
        }
        Update: {
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          currency?: string
          discount_usd?: number
          discount_vnd?: number
          id?: string
          payment_method?: string
          payment_status?: string
          status?: string
          subtotal_usd?: number
          subtotal_vnd?: number
          total_usd?: number
          total_vnd?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_coupon_fk"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_usd: number | null
          amount_vnd: number | null
          created_at: string
          currency: string
          id: string
          metadata: NonNullable<Json>
          order_id: string
          provider: string
          provider_reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_usd?: number | null
          amount_vnd?: number | null
          created_at?: string
          currency: string
          id?: string
          metadata?: NonNullable<Json>
          order_id: string
          provider?: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_usd?: number | null
          amount_vnd?: number | null
          created_at?: string
          currency?: string
          id?: string
          metadata?: NonNullable<Json>
          order_id?: string
          provider?: string
          provider_reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string
          category_tag: string | null
          color_palette: string[]
          created_at: string
          creator_profile_id: string
          description: string
          dimensions: string | null
          download_count: number
          download_path: string | null
          featured: boolean
          file_size_text: string
          font_family_name: string | null
          font_sample_text: string | null
          formats: string[]
          gallery_urls: string[]
          grid_span: string | null
          icon_count: number | null
          id: string
          is_free: boolean
          license: string
          original_price_usd: number | null
          original_price_vnd: number | null
          preview_video_url: string | null
          price_model: string
          price_usd: number
          price_vnd: number
          psd_layers_count: number | null
          rating: number
          resolution: string | null
          review_count: number
          seller_id: string | null
          slug: string
          software: string[]
          status: string
          subcategory: string | null
          svg_vector_code: string | null
          tagline: string
          tags: string[]
          thumbnail_url: string
          title: string
          trending: boolean
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          category_tag?: string | null
          color_palette?: string[]
          created_at?: string
          creator_profile_id: string
          description?: string
          dimensions?: string | null
          download_count?: number
          download_path?: string | null
          featured?: boolean
          file_size_text?: string
          font_family_name?: string | null
          font_sample_text?: string | null
          formats?: string[]
          gallery_urls?: string[]
          grid_span?: string | null
          icon_count?: number | null
          id?: string
          is_free?: boolean
          license?: string
          original_price_usd?: number | null
          original_price_vnd?: number | null
          preview_video_url?: string | null
          price_model?: string
          price_usd?: number
          price_vnd?: number
          psd_layers_count?: number | null
          rating?: number
          resolution?: string | null
          review_count?: number
          seller_id?: string | null
          slug: string
          software?: string[]
          status?: string
          subcategory?: string | null
          svg_vector_code?: string | null
          tagline?: string
          tags?: string[]
          thumbnail_url: string
          title: string
          trending?: boolean
          updated_at?: string
          version?: string
        }
        Update: {
          category_id?: string
          category_tag?: string | null
          color_palette?: string[]
          created_at?: string
          creator_profile_id?: string
          description?: string
          dimensions?: string | null
          download_count?: number
          download_path?: string | null
          featured?: boolean
          file_size_text?: string
          font_family_name?: string | null
          font_sample_text?: string | null
          formats?: string[]
          gallery_urls?: string[]
          grid_span?: string | null
          icon_count?: number | null
          id?: string
          is_free?: boolean
          license?: string
          original_price_usd?: number | null
          original_price_vnd?: number | null
          preview_video_url?: string | null
          price_model?: string
          price_usd?: number
          price_vnd?: number
          psd_layers_count?: number | null
          rating?: number
          resolution?: string | null
          review_count?: number
          seller_id?: string | null
          slug?: string
          software?: string[]
          status?: string
          subcategory?: string | null
          svg_vector_code?: string | null
          tagline?: string
          tags?: string[]
          thumbnail_url?: string
          title?: string
          trending?: boolean
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_creator_profile_id_fkey"
            columns: ["creator_profile_id"]
            isOneToOne: false
            referencedRelation: "creator_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          is_locked: boolean
          lock_reason: string | null
          locked_at: string | null
          name: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id: string
          is_locked?: boolean
          lock_reason?: string | null
          locked_at?: string | null
          name?: string
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_locked?: boolean
          lock_reason?: string | null
          locked_at?: string | null
          name?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          moderated_by: string | null
          moderation_note: string | null
          product_id: string
          rating: number
          status: string
          updated_at: string
          user_avatar_snapshot: string | null
          user_id: string
          user_name_snapshot: string
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          id?: string
          moderated_by?: string | null
          moderation_note?: string | null
          product_id: string
          rating: number
          status?: string
          updated_at?: string
          user_avatar_snapshot?: string | null
          user_id: string
          user_name_snapshot: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          moderated_by?: string | null
          moderation_note?: string | null
          product_id?: string
          rating?: number
          status?: string
          updated_at?: string
          user_avatar_snapshot?: string | null
          user_id?: string
          user_name_snapshot?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_product_id_fkey"
            columns: ["user_id", "product_id"]
            isOneToOne: true
            referencedRelation: "entitlements"
            referencedColumns: ["user_id", "product_id"]
          },
        ]
      }
      seller_applications: {
        Row: {
          bio: string
          created_at: string
          id: string
          portfolio_url: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          specialty: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          created_at?: string
          id?: string
          portfolio_url?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          specialty: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string
          created_at?: string
          id?: string
          portfolio_url?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          specialty?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_applications_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seller_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_application_private: {
        Row: {
          application_id: string
          full_name: string
          national_id: string
          bank_name: string
          bank_account_number: string
          bank_account_holder: string
          terms_accepted_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          full_name: string
          national_id: string
          bank_name: string
          bank_account_number: string
          bank_account_holder: string
          terms_accepted_at: string
        }
        Update: {
          application_id?: string
          full_name?: string
          national_id?: string
          bank_name?: string
          bank_account_number?: string
          bank_account_holder?: string
          terms_accepted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "seller_application_private_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "seller_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      violation_reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_email: string
          reporter_user_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          target_id: string
          target_title: string | null
          target_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_email: string
          reporter_user_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id: string
          target_title?: string | null
          target_type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_email?: string
          reporter_user_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          target_id?: string
          target_title?: string | null
          target_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "violation_reports_reporter_user_id_fkey"
            columns: ["reporter_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "violation_reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist_items: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wishlist_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      submit_seller_application: {
        Args: {
          p_full_name: string
          p_national_id: string
          p_bank_name: string
          p_bank_account_number: string
          p_bank_account_holder: string
          p_specialty: string
          p_bio: string
          p_portfolio_url: string
          p_accept_terms: boolean
        }
        Returns: string
      }
      admin_review_seller_application: {
        Args: { p_application_id: string; p_reason?: string; p_status: string }
        Returns: {
          bio: string
          created_at: string
          id: string
          portfolio_url: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          specialty: string
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "seller_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_profile_lock: {
        Args: {
          p_is_locked: boolean
          p_lock_reason?: string
          p_user_id: string
        }
        Returns: undefined
      }
      admin_set_profile_role: {
        Args: { p_role: string; p_user_id: string }
        Returns: undefined
      }
      authorize_product_download: {
        Args: { p_product_id: string }
        Returns: {
          download_limit: number
          downloads_used: number
          storage_path: string
        }[]
      }
      can_read_product_file: {
        Args: { p_object_name: string }
        Returns: boolean
      }
      cancel_pending_order: {
        Args: { p_order_id: string }
        Returns: {
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          currency: string
          discount_usd: number
          discount_vnd: number
          id: string
          payment_method: string
          payment_status: string
          status: string
          subtotal_usd: number
          subtotal_vnd: number
          total_usd: number
          total_vnd: number
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      claim_free_product: {
        Args: { p_product_id: string }
        Returns: {
          granted_at: string
          id: string
          order_id: string | null
          product_id: string
          source: string
          source_id: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "entitlements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_pending_order: {
        Args: { p_coupon_code?: string; p_product_ids: string[] }
        Returns: Json
      }
      is_active_profile: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_seller: { Args: Record<PropertyKey, never>; Returns: boolean }
      record_download: {
        Args: { p_product_id: string; p_user_id: string }
        Returns: {
          download_id: string
          download_limit: number
          downloaded_at: string
          downloads_used: number
        }[]
      }
      seller_owns_order: { Args: { p_order_id: string }; Returns: boolean }
      validate_coupon: {
        Args: {
          p_code: string
          p_subtotal_usd?: number
          p_subtotal_vnd: number
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
