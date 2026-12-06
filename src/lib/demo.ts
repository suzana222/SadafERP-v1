import type { Data, Row } from './types';
import { today } from './metrics';
export function demoData(): Data {
  const day = today();
  const stamp = day + 'T10:00:00+02:00';
  const d: Record<string, Row[]> = {
    categories: [
      { id: 'c1', name: 'شنط', code_prefix: 'HB' },
      { id: 'c2', name: 'إكسسوارات', code_prefix: 'AC' },
      { id: 'c3', name: 'نظارات', code_prefix: 'SG' },
      { id: 'c4', name: 'ساعات', code_prefix: 'WA' },
    ],
    colors: [
      { id: 'black', name: 'أسود', hex_code: '#282626' },
      { id: 'beige', name: 'بيج', hex_code: '#CEB99D' },
      { id: 'brown', name: 'بني', hex_code: '#866047' },
    ],
    sizes: [{ id: 'size', name: 'قياس موحد' }],
    products: [],
    product_variants: [],
    stock_movements: [],
    orders: [],
    order_items: [],
    inventory_reservations: [],
    payments: [],
    financial_transactions: [],
    expenses: [],
    expense_categories: [
      { id: 'ads', name: 'إعلانات وتسويق' },
      { id: 'pack', name: 'تغليف' },
    ],
    customers: [
      {
        id: 'cu1',
        name: 'ليان أحمد',
        phone: '0590000000',
        city: 'رام الله',
        address: 'عنوان تجريبي',
      },
      { id: 'cu2', name: 'نور خالد', phone: '0590000001', city: 'نابلس', address: 'عنوان تجريبي' },
      {
        id: 'cu3',
        name: 'سارة محمد',
        phone: '0590000002',
        city: 'الخليل',
        address: 'عنوان تجريبي',
      },
    ],
    cash_accounts: [{ id: 'cash', name: 'الصندوق', type: 'cash' }],
    suppliers: [{ id: 's1', name: 'مورد تجريبي' }],
    stock_receipts: [],
    stock_receipt_items: [],
    order_returns: [],
    product_images: [],
    order_status_history: [],
    ad_campaigns: [],
    users: [],
    audit_logs: [],
  };
  ['حقيبة كلاسيك', 'حقيبة المدينة', 'حقيبة ميني', 'حقيبة كتف', 'سوار اللؤلؤ', 'حقيبة سهرة'].forEach(
    (name, i) => {
      d.products.push({
        id: 'p' + i,
        name,
        product_code: (i === 4 ? 'AC|' : 'HB|') + String(i + 1).padStart(6, '0'),
        category_id: i === 4 ? 'c2' : 'c1',
        is_active: true,
      });
      for (let c = 0; c < (i === 0 ? 2 : 1); c++) {
        const id = 'v' + i + c;
        d.product_variants.push({
          id,
          product_id: 'p' + i,
          color_id: c ? 'beige' : ['black', 'beige', 'brown'][i % 3],
          sku: (i === 4 ? 'AC-' : 'HB-') + String(i + 1).padStart(6, '0') + (c ? '-BG' : '-BK'),
          sale_price: [150, 180, 110, 160, 55, 220][i],
          default_cost: [80, 95, 60, 85, 20, 120][i],
          reorder_level: 3,
          is_active: true,
        });
        d.stock_movements.push({
          id: 'm' + id,
          variant_id: id,
          quantity_change: i === 2 ? 5 : 24,
          unit_cost: 80,
          movement_type: 'receipt',
          created_at: stamp,
        });
      }
    },
  );
  for (let i = 0; i < 18; i++) {
    const offset = i % 12;
    const dt = new Date(day + 'T12:00:00');
    dt.setDate(dt.getDate() - offset);
    const time = dt.toISOString();
    const variant = d.product_variants[i % d.product_variants.length];
    const status = i < 3 ? ['confirmed', 'shipped', 'draft'][i] : 'delivered';
    const id = 'o' + i;
    d.orders.push({
      id,
      order_number: 'SDF-000' + (125 + i),
      customer_id: 'cu' + ((i % 3) + 1),
      status,
      source: i % 2 ? 'instagram' : 'whatsapp',
      delivery_fee: 20,
      discount_amount: 0,
      shipping_phone: '0590000000',
      shipping_address: 'عنوان تجريبي',
      delivered_at: status === 'delivered' ? time : null,
      created_at: time,
    });
    d.order_items.push({
      id: 'oi' + i,
      order_id: id,
      variant_id: variant.id,
      quantity: 1,
      unit_price: variant.sale_price,
      unit_cost_snapshot: variant.default_cost,
      discount_amount: 0,
    });
    if (status === 'confirmed')
      d.inventory_reservations.push({
        id: 'res' + i,
        order_item_id: 'oi' + i,
        quantity: 1,
        status: 'active',
      });
    if (['shipped', 'delivered'].includes(status))
      d.stock_movements.push({
        id: 'ship' + i,
        variant_id: variant.id,
        quantity_change: -1,
        movement_type: 'shipment',
        created_at: time,
      });
    if (status === 'delivered') {
      d.payments.push({
        id: 'pay' + i,
        order_id: id,
        amount: variant.sale_price + 20,
        direction: 'collection',
        method: 'cod',
        status: i % 3 ? 'settled' : 'pending',
        settled_at: time,
      });
      if (i % 3)
        d.financial_transactions.push({
          id: 'ft' + i,
          account_id: 'cash',
          amount: variant.sale_price + 20,
          direction: 'in',
          kind: 'customer_payment',
          occurred_at: time,
        });
    }
  }
  d.product_variants.forEach((v) => (v.purchase_price = v.default_cost));
  d.expenses.push(
    {
      id: 'e1',
      category_id: 'ads',
      description: 'حملة إطلاق — تجريبي',
      amount: 220,
      expense_date: day,
      status: 'posted',
    },
    {
      id: 'e2',
      category_id: 'pack',
      description: 'تغليف — تجريبي',
      amount: 90,
      expense_date: day,
      status: 'posted',
    },
  );
  d.financial_transactions.push({
    id: 'ft-exp',
    account_id: 'cash',
    amount: 310,
    direction: 'out',
    kind: 'expense',
    occurred_at: stamp,
  });
  return { ...d, profile: { id: 'demo', name: 'مدير صدف', role: 'owner' } } as Data;
}
