import type { Data, Row, InventoryRow } from './types';
export const money = (n: number) =>
  new Intl.NumberFormat('ar-PS', {
    style: 'currency',
    currency: 'ILS',
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);
export const num = (n: number) => new Intl.NumberFormat('en-US').format(n);
export const date = (s: string) =>
  s
    ? new Intl.DateTimeFormat('ar-PS-u-ca-gregory-nu-latn', {
        calendar: 'gregory',
        numberingSystem: 'latn',
        dateStyle: 'medium',
        timeZone: 'Asia/Hebron',
      }).format(new Date(s))
    : '—';
export const today = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Hebron',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
export const rows = (d: Data, t: string): Row[] => {
  const value = (d as Record<string, unknown>)[t];
  return Array.isArray(value) ? (value as Row[]) : [];
};
export const byId = (d: Data, t: string, id: string) => rows(d, t).find((x) => x.id === id);
export const sum = (a: Row[], f: (r: Row) => number) =>
  a.reduce((n, r) => n + Number(f(r) || 0), 0);
export const lineNet = (i: Row) =>
  Number(i.quantity) * Number(i.unit_price) - Number(i.discount_amount || 0);
export const orderTotal = (d: Data, o: Row) =>
  sum(
    rows(d, 'order_items').filter((i) => i.order_id === o.id),
    lineNet,
  ) -
  Number(o.discount_amount || 0) +
  Number(o.delivery_fee || 0);
export const returnsFor = (d: Data, o: Row) =>
  rows(d, 'order_returns').filter(
    (r) =>
      ['received', 'completed'].includes(r.status) &&
      byId(d, 'order_items', r.order_item_id)?.order_id === o.id,
  );
export const balance = (d: Data, o: Row) =>
  orderTotal(d, o) -
  sum(returnsFor(d, o), (r) => r.refund_amount) -
  sum(
    rows(d, 'payments').filter((p) => p.order_id === o.id && p.status === 'settled'),
    (p) => (p.direction === 'collection' ? p.amount : -p.amount),
  );
export function inventory(d: Data): InventoryRow[] {
  return rows(d, 'product_variants').map((v) => {
    const product = byId(d, 'products', v.product_id);
    const moves = rows(d, 'stock_movements').filter((m) => m.variant_id === v.id);
    const on_hand = sum(moves, (m) => m.quantity_change);
    const reserved = sum(
      rows(d, 'inventory_reservations').filter(
        (r) =>
          r.status === 'active' && byId(d, 'order_items', r.order_item_id)?.variant_id === v.id,
      ),
      (r) => r.quantity,
    );
    return {
      ...v,
      product_id: v.product_id,
      sku: v.sku,
      sale_price: Number(v.sale_price),
      default_cost: Number(v.default_cost),
      reorder_level: Number(v.reorder_level),
      is_active: Boolean(v.is_active),
      name: product?.name || '—',
      product_code: product?.product_code,
      category_id: product?.category_id,
      color: byId(d, 'colors', v.color_id)?.name || '—',
      hex: byId(d, 'colors', v.color_id)?.hex_code,
      on_hand,
      reserved,
      available: on_hand - reserved,
      value: on_hand * Number(v.default_cost),
      last_movement: moves
        .map((m) => m.created_at)
        .sort()
        .at(-1),
    } as InventoryRow;
  });
}
export const localDay = (v: string) =>
  v
    ? new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Hebron',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date(v))
    : '';
// Returns received before delivery are recognized with delivery, never before revenue.
export function returnRecognition(d: Data, r: Row): string {
  const delivered = byId(
    d,
    'orders',
    byId(d, 'order_items', r.order_item_id)?.order_id,
  )?.delivered_at;
  return delivered && r.received_at
    ? new Date(delivered) > new Date(r.received_at)
      ? delivered
      : r.received_at
    : '';
}
export function metrics(d: Data, from: string, to: string) {
  const inside = (v: string) => {
    const day = v?.length === 10 ? v : localDay(v);
    return Boolean(day) && day >= from && day <= to;
  };
  const delivered = rows(d, 'orders').filter((o) => o.delivered_at && inside(o.delivered_at));
  const credited = rows(d, 'order_returns').filter(
    (r) => ['received', 'completed'].includes(r.status) && inside(returnRecognition(d, r)),
  );
  const revenue = sum(delivered, (o) => orderTotal(d, o)) - sum(credited, (r) => r.refund_amount);
  const cogs =
    sum(
      rows(d, 'order_items').filter((i) => delivered.some((o) => o.id === i.order_id)),
      (i) => i.quantity * i.unit_cost_snapshot,
    ) -
    sum(
      credited.filter((r) => r.condition === 'resellable'),
      (r) => r.quantity * (byId(d, 'order_items', r.order_item_id)?.unit_cost_snapshot || 0),
    );
  const expenses = rows(d, 'expenses').filter(
    (e) => e.status === 'posted' && inside(e.expense_date),
  );
  const expenseTotal = sum(expenses, (e) => e.amount);
  const ledger = rows(d, 'financial_transactions');
  const flows = ledger.filter((t) => inside(t.occurred_at) && !t.transfer_group);
  const outstanding = sum(
    rows(d, 'orders').filter((o) => !['draft', 'cancelled'].includes(o.status)),
    (o) => Math.max(0, balance(d, o)),
  );
  return {
    revenue,
    cogs,
    gross: revenue - cogs,
    profit: revenue - cogs - expenseTotal,
    expenseTotal,
    expenses,
    cash: sum(ledger, (t) => (t.direction === 'in' ? t.amount : -t.amount)),
    cashIn: sum(
      flows.filter((t) => t.direction === 'in'),
      (t) => t.amount,
    ),
    cashOut: sum(
      flows.filter((t) => t.direction === 'out'),
      (t) => t.amount,
    ),
    outstanding,
    stockValue: sum(inventory(d), (v) => v.value),
    delivered: delivered.length,
    pendingCod: sum(
      rows(d, 'payments').filter(
        (p) => p.status === 'pending' && p.method === 'cod' && p.direction === 'collection',
      ),
      (p) => p.amount,
    ),
  };
}
export function csv(name: string, headers: string[], data: unknown[][]) {
  const cell = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const blob = new Blob(
    ['\ufeff' + [headers, ...data].map((r) => r.map(cell).join(',')).join('\r\n')],
    { type: 'text/csv;charset=utf-8' },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const statuses: Record<string, string> = {
  draft: 'مسودة',
  confirmed: 'مؤكد',
  shipped: 'قيد التوصيل',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
  returned: 'مرتجع',
  requested: 'طلب إرجاع',
  received: 'مستلم',
  completed: 'مكتمل',
  rejected: 'مرفوض',
  pending: 'معلّق',
  settled: 'محصّل',
  posted: 'مرحّل',
  void: 'ملغي',
  active: 'نشط',
  consumed: 'مستهلك',
  released: 'محرّر',
  instagram: 'إنستغرام',
  whatsapp: 'واتساب',
  facebook: 'فيسبوك',
  other: 'أخرى',
  cash: 'نقدًا',
  bank: 'بنك',
  cod: 'عند التسليم',
  collection: 'تحصيل',
  refund: 'رد مبلغ',
  capital: 'رأس مال',
  withdrawal: 'سحب مالك',
  transfer: 'تحويل داخلي',
  supplier_payment: 'دفعة مورد',
  expense: 'مصروف',
  customer_payment: 'تحصيل زبون',
  reversal: 'قيد عكسي',
  receipt: 'استلام',
  shipment: 'شحن',
  return: 'إرجاع',
  adjustment: 'تسوية',
  damage: 'تالف',
  owner: 'مالك',
  staff: 'موظف',
  resellable: 'صالح للبيع',
  damaged: 'تالف',
};

/** Item margin uses shipment snapshots once shipped; catalog costs before shipment are estimates. */
export function itemProfit(d: Data, o: Row, i: Row) {
  const netItems = sum(
    rows(d, 'order_items').filter((x) => x.order_id === o.id),
    lineNet,
  );
  const allocatedDiscount = netItems ? (lineNet(i) / netItems) * Number(o.discount_amount || 0) : 0;
  const returns = returnsFor(d, o).filter((r) => r.order_item_id === i.id);
  const shipped = ['shipped', 'delivered', 'returned'].includes(o.status);
  const unitCost = shipped
    ? Number(i.unit_cost_snapshot)
    : Number(byId(d, 'product_variants', i.variant_id)?.default_cost || 0);
  const revenue = lineNet(i) - allocatedDiscount - sum(returns, (r) => r.refund_amount);
  const cost =
    unitCost *
    (Number(i.quantity) -
      sum(
        returns.filter((r) => r.condition === 'resellable'),
        (r) => r.quantity,
      ));
  return { unitCost, revenue, cost, margin: revenue - cost, estimated: !shipped };
}
export function orderProfit(d: Data, o: Row) {
  const items = rows(d, 'order_items').filter((i) => i.order_id === o.id);
  const margin = o.status === 'cancelled' ? 0 : sum(items, (i) => itemProfit(d, o, i).margin);
  const expenses = sum(
    rows(d, 'expenses').filter((e) => e.order_id === o.id && e.status === 'posted'),
    (e) => e.amount,
  );
  return {
    margin,
    expenses,
    delivery: o.status === 'cancelled' ? 0 : Number(o.delivery_fee || 0),
    profit: margin + (o.status === 'cancelled' ? 0 : Number(o.delivery_fee || 0)) - expenses,
    estimated: !o.delivered_at,
  };
}
