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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          email: string
          id: string
          password_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          password_hash: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          password_hash?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          alt: string
          created_at: string
          id: string
          image_mobile_url: string | null
          image_url: string
          link: string
          placement: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alt?: string
          created_at?: string
          id?: string
          image_mobile_url?: string | null
          image_url: string
          link?: string
          placement?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          alt?: string
          created_at?: string
          id?: string
          image_mobile_url?: string | null
          image_url?: string
          link?: string
          placement?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_comments: {
        Row: {
          approved: boolean
          author_name: string
          content: string
          created_at: string
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          author_name: string
          content: string
          created_at?: string
          id?: string
          post_id: string
        }
        Update: {
          approved?: boolean
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          content: string
          cover_image: string
          created_at: string
          excerpt: string
          id: string
          meta_description: string
          meta_title: string
          published_at: string | null
          related_product_ids: string[]
          slug: string
          status: string
          title: string
          updated_at: string
          views: number
        }
        ComputedFields: never
        Insert: {
          content?: string
          cover_image?: string
          created_at?: string
          excerpt?: string
          id?: string
          meta_description?: string
          meta_title?: string
          published_at?: string | null
          related_product_ids?: string[]
          slug: string
          status?: string
          title: string
          updated_at?: string
          views?: number
        }
        Update: {
          content?: string
          cover_image?: string
          created_at?: string
          excerpt?: string
          id?: string
          meta_description?: string
          meta_title?: string
          published_at?: string | null
          related_product_ids?: string[]
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          cta_text: string
          discount_percent: number
          id: string
          show_in_popup: boolean
          subtitle: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          cta_text?: string
          discount_percent?: number
          id?: string
          show_in_popup?: boolean
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          cta_text?: string
          discount_percent?: number
          id?: string
          show_in_popup?: boolean
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_visits: {
        Row: {
          id: string
          visit_count: number
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          visit_count?: number
          visit_date?: string
        }
        Update: {
          id?: string
          visit_count?: number
          visit_date?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          customer_name: string
          customer_phone: string
          id: string
          items: NonNullable<Json>
          notes: string
          status: Database["public"]["Enums"]["lead_status_enum"]
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_name: string
          customer_phone: string
          id?: string
          items?: NonNullable<Json>
          notes?: string
          status?: Database["public"]["Enums"]["lead_status_enum"]
          total?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_name?: string
          customer_phone?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string
          status?: Database["public"]["Enums"]["lead_status_enum"]
          total?: number
          updated_at?: string
        }
        Relationships: []
      }
      live_visitors: {
        Row: {
          created_at: string
          last_seen: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_seen?: string
          session_id: string
        }
        Update: {
          created_at?: string
          last_seen?: string
          session_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          customer_address: string
          customer_cpf: string | null
          customer_name: string
          customer_notes: string | null
          customer_phone: string
          external_reference: string
          id: string
          items: NonNullable<Json>
          order_status: Database["public"]["Enums"]["order_status_enum"] | null
          payment_id: string | null
          payment_status: string | null
          pdf_url: string | null
          total: number
          tracking_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_address: string
          customer_cpf?: string | null
          customer_name: string
          customer_notes?: string | null
          customer_phone: string
          external_reference: string
          id?: string
          items: NonNullable<Json>
          order_status?: Database["public"]["Enums"]["order_status_enum"] | null
          payment_id?: string | null
          payment_status?: string | null
          pdf_url?: string | null
          total?: number
          tracking_code?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_address?: string
          customer_cpf?: string | null
          customer_name?: string
          customer_notes?: string | null
          customer_phone?: string
          external_reference?: string
          id?: string
          items?: NonNullable<Json>
          order_status?: Database["public"]["Enums"]["order_status_enum"] | null
          payment_id?: string | null
          payment_status?: string | null
          pdf_url?: string | null
          total?: number
          tracking_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      pos_expenses: {
        Row: {
          amount: number
          cancelled: boolean
          cancelled_at: string | null
          category: string
          created_at: string
          created_by: string
          description: string
          expense_date: string
          id: string
          notes: string
          payment_method: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          cancelled?: boolean
          cancelled_at?: string | null
          category: string
          created_at?: string
          created_by?: string
          description: string
          expense_date: string
          id?: string
          notes?: string
          payment_method: string
        }
        Update: {
          amount?: number
          cancelled?: boolean
          cancelled_at?: string | null
          category?: string
          created_at?: string
          created_by?: string
          description?: string
          expense_date?: string
          id?: string
          notes?: string
          payment_method?: string
        }
        Relationships: []
      }
      pos_sales: {
        Row: {
          cancelled: boolean
          cancelled_at: string | null
          created_at: string
          created_by: string
          discount: number
          freight: number
          id: string
          items: NonNullable<Json>
          notes: string
          payment_method: string
          source_order_id: string | null
          subtotal: number
          total: number
        }
        ComputedFields: never
        Insert: {
          cancelled?: boolean
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          discount?: number
          freight?: number
          id?: string
          items?: NonNullable<Json>
          notes?: string
          payment_method?: string
          source_order_id?: string | null
          subtotal?: number
          total?: number
        }
        Update: {
          cancelled?: boolean
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          discount?: number
          freight?: number
          id?: string
          items?: NonNullable<Json>
          notes?: string
          payment_method?: string
          source_order_id?: string | null
          subtotal?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "pos_sales_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          category: string
          created_at: string
          description: string
          featured: boolean
          id: string
          image: string
          images: string[]
          name: string
          original_price: number | null
          price: number
          promo_active: boolean
          promo_ends_at: string | null
          sizes: string[] | null
          slug: string
          sort_order: number
          stock: number
          updated_at: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image?: string
          images?: string[]
          name: string
          original_price?: number | null
          price?: number
          promo_active?: boolean
          promo_ends_at?: string | null
          sizes?: string[] | null
          slug: string
          sort_order?: number
          stock?: number
          updated_at?: string
          weight?: number | null
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          image?: string
          images?: string[]
          name?: string
          original_price?: number | null
          price?: number
          promo_active?: boolean
          promo_ends_at?: string | null
          sizes?: string[] | null
          slug?: string
          sort_order?: number
          stock?: number
          updated_at?: string
          weight?: number | null
        }
        Relationships: []
      }
      visitor_peaks: {
        Row: {
          id: string
          peak_count: number
          peak_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          peak_count?: number
          peak_date?: string
          updated_at?: string
        }
        Update: {
          id?: string
          peak_count?: number
          peak_date?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      pos_cancel_sale: {
        Args: { p_id: string }
        Returns: {
          cancelled: boolean
          cancelled_at: string | null
          created_at: string
          created_by: string
          discount: number
          freight: number
          id: string
          items: NonNullable<Json>
          notes: string
          payment_method: string
          source_order_id: string | null
          subtotal: number
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "pos_sales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pos_register_sale: {
        Args: {
          p_created_by: string
          p_discount: number
          p_items: Json
          p_notes: string
          p_payment_method: string
        }
        Returns: {
          cancelled: boolean
          cancelled_at: string | null
          created_at: string
          created_by: string
          discount: number
          freight: number
          id: string
          items: NonNullable<Json>
          notes: string
          payment_method: string
          source_order_id: string | null
          subtotal: number
          total: number
        }
        SetofOptions: {
          from: "*"
          to: "pos_sales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_orders_by_cpf: {
        Args: { cpf_query: string }
        Returns: {
          created_at: string
          customer_name: string
          external_reference: string
          id: string
          items: Json
          payment_status: string
          total: number
        }[]
      }
      search_orders_by_phone: {
        Args: { phone_query: string }
        Returns: {
          created_at: string
          customer_name: string
          external_reference: string
          id: string
          items: Json
          payment_status: string
          total: number
        }[]
      }
      search_orders_by_reference: {
        Args: { ref_query: string }
        Returns: {
          created_at: string
          customer_name: string
          external_reference: string
          id: string
          items: Json
          payment_status: string
          total: number
        }[]
      }
    }
    Enums: {
      lead_status_enum: "novo" | "respondido" | "fechado" | "perdido"
      order_status_enum:
        | "novo"
        | "processando"
        | "enviado"
        | "entregue"
        | "cancelado"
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
    Enums: {
      lead_status_enum: ["novo", "respondido", "fechado", "perdido"],
      order_status_enum: [
        "novo",
        "processando",
        "enviado",
        "entregue",
        "cancelado",
      ],
    },
  },
} as const
