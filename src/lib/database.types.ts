export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      ad_campaigns: {
        Row: {
          budget: number | null;
          created_at: string;
          end_date: string | null;
          id: string;
          name: string;
          platform: string;
          start_date: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          budget?: number | null;
          created_at?: string;
          end_date?: string | null;
          id?: string;
          name: string;
          platform: string;
          start_date: string;
          updated_at?: string;
        };
        Update: {
          budget?: number | null;
          created_at?: string;
          end_date?: string | null;
          id?: string;
          name?: string;
          platform?: string;
          start_date?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          after_data: Json | null;
          before_data: Json | null;
          created_at: string;
          entity_id: string;
          entity_type: string;
          id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          after_data?: Json | null;
          before_data?: Json | null;
          created_at?: string;
          entity_id: string;
          entity_type: string;
          id?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          action?: string;
          after_data?: Json | null;
          before_data?: Json | null;
          created_at?: string;
          entity_id?: string;
          entity_type?: string;
          id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      cash_accounts: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          type: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          code_prefix: string | null;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code_prefix?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          code_prefix?: string | null;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      colors: {
        Row: {
          created_at: string;
          hex_code: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          hex_code?: string | null;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          hex_code?: string | null;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          address: string | null;
          city: string | null;
          created_at: string;
          id: string;
          name: string;
          notes: string | null;
          phone: string;
          phone_secondary: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          city?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          notes?: string | null;
          phone: string;
          phone_secondary?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          city?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string;
          phone_secondary?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      expense_categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expenses: {
        Row: {
          amount: number;
          campaign_id: string | null;
          category_id: string;
          created_at: string;
          created_by: string;
          description: string;
          expense_date: string;
          id: string;
          order_id: string | null;
          receipt_path: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          campaign_id?: string | null;
          category_id: string;
          created_at?: string;
          created_by: string;
          description: string;
          expense_date: string;
          id?: string;
          order_id?: string | null;
          receipt_path?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          campaign_id?: string | null;
          category_id?: string;
          created_at?: string;
          created_by?: string;
          description?: string;
          expense_date?: string;
          id?: string;
          order_id?: string | null;
          receipt_path?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_campaign_id_fkey';
            columns: ['campaign_id'];
            isOneToOne: false;
            referencedRelation: 'ad_campaigns';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'expense_categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      financial_transactions: {
        Row: {
          account_id: string;
          amount: number;
          created_at: string;
          created_by: string;
          direction: string;
          event_key: string;
          expense_id: string | null;
          id: string;
          kind: string;
          notes: string | null;
          occurred_at: string;
          payment_id: string | null;
          receipt_id: string | null;
          transfer_group: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          amount: number;
          created_at?: string;
          created_by: string;
          direction: string;
          event_key: string;
          expense_id?: string | null;
          id?: string;
          kind: string;
          notes?: string | null;
          occurred_at?: string;
          payment_id?: string | null;
          receipt_id?: string | null;
          transfer_group?: string | null;
          updated_at?: string;
        };
        Update: {
          account_id?: string;
          amount?: number;
          created_at?: string;
          created_by?: string;
          direction?: string;
          event_key?: string;
          expense_id?: string | null;
          id?: string;
          kind?: string;
          notes?: string | null;
          occurred_at?: string;
          payment_id?: string | null;
          receipt_id?: string | null;
          transfer_group?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'financial_transactions_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'cash_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_transactions_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_transactions_expense_id_fkey';
            columns: ['expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_transactions_payment_id_fkey';
            columns: ['payment_id'];
            isOneToOne: false;
            referencedRelation: 'payments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_transactions_receipt_id_fkey';
            columns: ['receipt_id'];
            isOneToOne: false;
            referencedRelation: 'stock_receipts';
            referencedColumns: ['id'];
          },
        ];
      };
      inventory_reservations: {
        Row: {
          created_at: string;
          expires_at: string | null;
          id: string;
          order_item_id: string;
          quantity: number;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          order_item_id: string;
          quantity: number;
          status: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          order_item_id?: string;
          quantity?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'inventory_reservations_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: true;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string;
          discount_amount: number;
          id: string;
          order_id: string;
          quantity: number;
          unit_cost_snapshot: number;
          unit_price: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          discount_amount?: number;
          id?: string;
          order_id: string;
          quantity: number;
          unit_cost_snapshot?: number;
          unit_price: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          discount_amount?: number;
          id?: string;
          order_id?: string;
          quantity?: number;
          unit_cost_snapshot?: number;
          unit_price?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      order_returns: {
        Row: {
          condition: string;
          created_at: string;
          created_by: string;
          id: string;
          order_item_id: string;
          quantity: number;
          reason: string | null;
          received_at: string | null;
          refund_amount: number;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          condition: string;
          created_at?: string;
          created_by: string;
          id?: string;
          order_item_id: string;
          quantity: number;
          reason?: string | null;
          received_at?: string | null;
          refund_amount: number;
          status?: string;
          updated_at?: string;
        };
        Update: {
          condition?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          order_item_id?: string;
          quantity?: number;
          reason?: string | null;
          received_at?: string | null;
          refund_amount?: number;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_returns_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_returns_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: false;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
        ];
      };
      order_status_history: {
        Row: {
          changed_by: string;
          created_at: string;
          id: string;
          new_status: string;
          notes: string | null;
          old_status: string | null;
          order_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          changed_by: string;
          created_at?: string;
          id?: string;
          new_status: string;
          notes?: string | null;
          old_status?: string | null;
          order_id: string;
          updated_at?: string;
        };
        Update: {
          changed_by?: string;
          created_at?: string;
          id?: string;
          new_status?: string;
          notes?: string | null;
          old_status?: string | null;
          order_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_status_history_changed_by_fkey';
            columns: ['changed_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'order_status_history_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
        ];
      };
      orders: {
        Row: {
          campaign_id: string | null;
          created_at: string;
          created_by: string;
          customer_id: string | null;
          delivered_at: string | null;
          delivery_fee: number;
          discount_amount: number;
          id: string;
          notes: string | null;
          order_number: string;
          shipping_address: string | null;
          shipping_phone: string | null;
          shipping_phone_secondary: string | null;
          source: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          campaign_id?: string | null;
          created_at?: string;
          created_by: string;
          customer_id?: string | null;
          delivered_at?: string | null;
          delivery_fee?: number;
          discount_amount?: number;
          id?: string;
          notes?: string | null;
          order_number: string;
          shipping_address?: string | null;
          shipping_phone?: string | null;
          shipping_phone_secondary?: string | null;
          source: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          campaign_id?: string | null;
          created_at?: string;
          created_by?: string;
          customer_id?: string | null;
          delivered_at?: string | null;
          delivery_fee?: number;
          discount_amount?: number;
          id?: string;
          notes?: string | null;
          order_number?: string;
          shipping_address?: string | null;
          shipping_phone?: string | null;
          shipping_phone_secondary?: string | null;
          source?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_campaign_id_fkey';
            columns: ['campaign_id'];
            isOneToOne: false;
            referencedRelation: 'ad_campaigns';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'orders_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['id'];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          direction: string;
          id: string;
          method: string;
          order_id: string;
          reference: string | null;
          return_id: string | null;
          settled_at: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          direction: string;
          id?: string;
          method: string;
          order_id: string;
          reference?: string | null;
          return_id?: string | null;
          settled_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          direction?: string;
          id?: string;
          method?: string;
          order_id?: string;
          reference?: string | null;
          return_id?: string | null;
          settled_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_return_id_fkey';
            columns: ['return_id'];
            isOneToOne: false;
            referencedRelation: 'order_returns';
            referencedColumns: ['id'];
          },
        ];
      };
      product_images: {
        Row: {
          created_at: string;
          id: string;
          is_primary: boolean;
          product_id: string;
          sort_order: number;
          storage_path: string;
          updated_at: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id: string;
          sort_order?: number;
          storage_path: string;
          updated_at?: string;
          variant_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id?: string;
          sort_order?: number;
          storage_path?: string;
          updated_at?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_images_variant_id_product_id_fkey';
            columns: ['variant_id', 'product_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id', 'product_id'];
          },
        ];
      };
      product_variants: {
        Row: {
          barcode: string | null;
          color_id: string | null;
          created_at: string;
          default_cost: number;
          id: string;
          is_active: boolean;
          product_id: string;
          purchase_price: number;
          reorder_level: number;
          sale_price: number;
          size_id: string | null;
          sku: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          barcode?: string | null;
          color_id?: string | null;
          created_at?: string;
          default_cost: number;
          id?: string;
          is_active?: boolean;
          product_id: string;
          purchase_price?: number;
          reorder_level?: number;
          sale_price: number;
          size_id?: string | null;
          sku: string;
          updated_at?: string;
        };
        Update: {
          barcode?: string | null;
          color_id?: string | null;
          created_at?: string;
          default_cost?: number;
          id?: string;
          is_active?: boolean;
          product_id?: string;
          purchase_price?: number;
          reorder_level?: number;
          sale_price?: number;
          size_id?: string | null;
          sku?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_variants_color_id_fkey';
            columns: ['color_id'];
            isOneToOne: false;
            referencedRelation: 'colors';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_variants_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'product_variants_size_id_fkey';
            columns: ['size_id'];
            isOneToOne: false;
            referencedRelation: 'sizes';
            referencedColumns: ['id'];
          },
        ];
      };
      products: {
        Row: {
          brand: string | null;
          category_id: string;
          created_at: string;
          description: string | null;
          height_cm: number | null;
          id: string;
          is_active: boolean;
          length_cm: number | null;
          name: string;
          product_code: string;
          supplier_url: string | null;
          updated_at: string;
          width_cm: number | null;
        };
        ComputedFields: never;
        Insert: {
          brand?: string | null;
          category_id: string;
          created_at?: string;
          description?: string | null;
          height_cm?: number | null;
          id?: string;
          is_active?: boolean;
          length_cm?: number | null;
          name: string;
          product_code: string;
          supplier_url?: string | null;
          updated_at?: string;
          width_cm?: number | null;
        };
        Update: {
          brand?: string | null;
          category_id?: string;
          created_at?: string;
          description?: string | null;
          height_cm?: number | null;
          id?: string;
          is_active?: boolean;
          length_cm?: number | null;
          name?: string;
          product_code?: string;
          supplier_url?: string | null;
          updated_at?: string;
          width_cm?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
        ];
      };
      sizes: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stock_movements: {
        Row: {
          created_at: string;
          created_by: string;
          event_key: string;
          id: string;
          movement_type: string;
          order_item_id: string | null;
          quantity_change: number;
          reason: string | null;
          receipt_item_id: string | null;
          return_id: string | null;
          unit_cost: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          event_key: string;
          id?: string;
          movement_type: string;
          order_item_id?: string | null;
          quantity_change: number;
          reason?: string | null;
          receipt_item_id?: string | null;
          return_id?: string | null;
          unit_cost: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          event_key?: string;
          id?: string;
          movement_type?: string;
          order_item_id?: string | null;
          quantity_change?: number;
          reason?: string | null;
          receipt_item_id?: string | null;
          return_id?: string | null;
          unit_cost?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_movements_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_movements_order_item_id_fkey';
            columns: ['order_item_id'];
            isOneToOne: false;
            referencedRelation: 'order_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_movements_receipt_item_id_fkey';
            columns: ['receipt_item_id'];
            isOneToOne: false;
            referencedRelation: 'stock_receipt_items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_movements_return_id_fkey';
            columns: ['return_id'];
            isOneToOne: false;
            referencedRelation: 'order_returns';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_movements_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      stock_receipt_items: {
        Row: {
          created_at: string;
          id: string;
          quantity: number;
          receipt_id: string;
          unit_cost: number;
          updated_at: string;
          variant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          quantity: number;
          receipt_id: string;
          unit_cost: number;
          updated_at?: string;
          variant_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          quantity?: number;
          receipt_id?: string;
          unit_cost?: number;
          updated_at?: string;
          variant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_receipt_items_receipt_id_fkey';
            columns: ['receipt_id'];
            isOneToOne: false;
            referencedRelation: 'stock_receipts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_receipt_items_variant_id_fkey';
            columns: ['variant_id'];
            isOneToOne: false;
            referencedRelation: 'product_variants';
            referencedColumns: ['id'];
          },
        ];
      };
      stock_receipts: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          notes: string | null;
          received_at: string | null;
          reference_number: string | null;
          status: string;
          supplier_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          notes?: string | null;
          received_at?: string | null;
          reference_number?: string | null;
          status?: string;
          supplier_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          notes?: string | null;
          received_at?: string | null;
          reference_number?: string | null;
          status?: string;
          supplier_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'stock_receipts_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'stock_receipts_supplier_id_fkey';
            columns: ['supplier_id'];
            isOneToOne: false;
            referencedRelation: 'suppliers';
            referencedColumns: ['id'];
          },
        ];
      };
      suppliers: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          notes: string | null;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          notes?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          notes?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      users: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          role: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          is_active?: boolean;
          name: string;
          role: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          role?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      erp_command: {
        Args: { action: string; payload: Json; request_id: string };
        Returns: Json;
      };
      erp_snapshot: { Args: Record<PropertyKey, never>; Returns: Json };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
