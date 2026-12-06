import type { Database } from './database.types';
export type Row = { id: string; [key: string]: any };
export type Data = {
  [K in keyof Database['public']['Tables']]?: Database['public']['Tables'][K]['Row'][];
} & { profile?: { id: string; name: string; role: 'owner' | 'staff' } };
export interface InventoryRow extends Row {
  product_id: string;
  sku: string;
  name: string;
  product_code: string;
  color: string;
  hex: string;
  on_hand: number;
  reserved: number;
  available: number;
  value: number;
  sale_price: number;
  default_cost: number;
  reorder_level: number;
  is_active: boolean;
  last_movement?: string;
}
export type Page =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'finance'
  | 'reports'
  | 'settings';
export type Field = {
  key: string;
  label: string;
  type?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  value?: any;
};
