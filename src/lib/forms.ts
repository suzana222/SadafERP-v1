import type { Data, Field, Row } from './types';
import { rows, statuses } from './metrics';
export const options = (d: Data, t: string, label = 'name') =>
  rows(d, t).map((r) => ({ value: r.id, label: r[label] || r.id }));
export const enums = (values: string[]) =>
  values.map((value) => ({ value, label: statuses[value] || value }));
export function entityFields(table: string, d: Data): Field[] {
  const name: Field = { key: 'name', label: 'الاسم', required: true };
  const active: Field = { key: 'is_active', label: 'نشط', type: 'checkbox' };
  const notes: Field = { key: 'notes', label: 'ملاحظات', type: 'textarea' };
  switch (table) {
    case 'categories':
      return [
        name,
        { key: 'code_prefix', label: 'مقدمة رقم المنتج (HB / SG / AC / WA)', required: true },
        active,
      ];
    case 'products':
      return [
        name,
        { key: 'product_code', label: 'كود الموديل (مثل CB|001)', required: true },
        { key: 'category_id', label: 'الفئة', options: options(d, 'categories'), required: true },
        { key: 'brand', label: 'العلامة التجارية' },
        { key: 'description', label: 'الوصف', type: 'textarea' },
        active,
      ];
    case 'product_variants':
      return [
        { key: 'product_id', label: 'المنتج', options: options(d, 'products'), required: true },
        { key: 'sku', label: 'SKU', required: true },
        { key: 'color_id', label: 'اللون', options: options(d, 'colors') },
        { key: 'size_id', label: 'المقاس', options: options(d, 'sizes') },
        { key: 'barcode', label: 'باركود' },
        { key: 'sale_price', label: 'سعر البيع ₪', type: 'number', required: true },
        {
          key: 'default_cost',
          label: 'تكلفة الوحدة (قبل أول استلام فقط)',
          type: 'number',
          required: true,
        },
        { key: 'reorder_level', label: 'حد إعادة الطلب', type: 'number', required: true },
        active,
      ];
    case 'customers':
      return [
        name,
        { key: 'phone', label: 'الهاتف الأول', required: true, type: 'tel' },
        { key: 'phone_secondary', label: 'الهاتف الثاني', type: 'tel' },
        { key: 'city', label: 'المدينة' },
        { key: 'address', label: 'العنوان', type: 'textarea' },
        notes,
      ];
    case 'suppliers':
      return [name, { key: 'phone', label: 'الهاتف', type: 'tel' }, notes];
    case 'colors':
      return [name, { key: 'hex_code', label: 'كود اللون', type: 'color' }];
    case 'sizes':
      return [name];
    case 'ad_campaigns':
      return [
        name,
        {
          key: 'platform',
          label: 'المنصة',
          options: enums(['instagram', 'facebook', 'other']),
          required: true,
        },
        { key: 'start_date', label: 'تاريخ البداية', type: 'date', required: true },
        { key: 'end_date', label: 'تاريخ النهاية', type: 'date' },
        { key: 'budget', label: 'الميزانية ₪', type: 'number' },
      ];
    case 'cash_accounts':
      return [
        name,
        {
          key: 'type',
          label: 'نوع الحساب',
          options: enums(['cash', 'bank', 'courier', 'other']),
          required: true,
        },
        active,
      ];
    case 'users':
      return [
        name,
        { key: 'role', label: 'الصلاحية', required: true, options: enums(['owner', 'staff']) },
        active,
      ];
    default:
      return [name, active];
  }
}
export const titles: Record<string, string> = {
  products: 'منتج',
  product_variants: 'لون / مقاس',
  customers: 'زبون',
  suppliers: 'مورد',
  categories: 'فئة منتجات',
  colors: 'لون',
  sizes: 'مقاس',
  ad_campaigns: 'حملة',
  expense_categories: 'فئة مصاريف',
  cash_accounts: 'حساب نقدي',
  users: 'مستخدم',
};
export function initialValues(fields: Field[], row?: Row) {
  return Object.fromEntries(
    fields.map((f) => [
      f.key,
      row?.[f.key] ?? (f.type === 'checkbox' ? true : f.type === 'number' ? 0 : ''),
    ]),
  );
}
