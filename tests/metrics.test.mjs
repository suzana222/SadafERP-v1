import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
const source = await readFile(new URL('../src/lib/metrics.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { metrics, itemProfit, orderProfit, date, balance, localDay } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
);
const base = () => ({
  orders: [
    {
      id: 'o',
      status: 'delivered',
      delivered_at: '2026-12-04T10:00:00Z',
      discount_amount: 0,
      delivery_fee: 0,
    },
  ],
  order_items: [
    {
      id: 'i',
      order_id: 'o',
      variant_id: 'v',
      quantity: 1,
      unit_price: 150,
      unit_cost_snapshot: 80,
      discount_amount: 0,
    },
  ],
  expenses: [{ id: 'e', order_id: 'o', amount: 20, expense_date: '2026-12-04', status: 'posted' }],
  payments: [
    {
      id: 'p',
      order_id: 'o',
      amount: 150,
      status: 'pending',
      direction: 'collection',
      method: 'cod',
    },
  ],
  product_variants: [{ id: 'v', default_cost: 99 }],
  financial_transactions: [],
});
test('150 revenue - historical 80 cost - 20 expense = 50; pending COD is not cash', () => {
  const d = base(),
    m = metrics(d, '2026-12-04', '2026-12-04');
  assert.equal(m.revenue, 150);
  assert.equal(m.cogs, 80);
  assert.equal(m.profit, 50);
  assert.equal(m.cash, 0);
  assert.equal(m.pendingCod, 150);
  assert.equal(orderProfit(d, d.orders[0]).profit, 50);
});
test('line and order discounts proportionally reduce piece margin', () => {
  const d = base();
  d.orders[0].discount_amount = 20;
  d.order_items = [
    {
      id: 'a',
      order_id: 'o',
      variant_id: 'v',
      quantity: 1,
      unit_price: 150,
      unit_cost_snapshot: 80,
      discount_amount: 10,
    },
    {
      id: 'b',
      order_id: 'o',
      variant_id: 'v',
      quantity: 1,
      unit_price: 60,
      unit_cost_snapshot: 20,
      discount_amount: 0,
    },
  ];
  assert.equal(itemProfit(d, d.orders[0], d.order_items[0]).margin, 46);
  assert.equal(itemProfit(d, d.orders[0], d.order_items[1]).margin, 34);
});
test('damaged returns reduce revenue but preserve cost, refund reduces cash separately', () => {
  const d = base();
  d.order_returns = [
    {
      id: 'r',
      order_item_id: 'i',
      quantity: 1,
      condition: 'damaged',
      refund_amount: 150,
      status: 'received',
      received_at: '2026-12-04T11:00:00Z',
    },
  ];
  d.payments[0].status = 'settled';
  assert.equal(metrics(d, '2026-12-04', '2026-12-04').cogs, 80);
  assert.equal(metrics(d, '2026-12-04', '2026-12-04').revenue, 0);
  assert.equal(balance(d, d.orders[0]), -150);
  d.payments.push({
    id: 'refund',
    order_id: 'o',
    amount: 150,
    status: 'settled',
    direction: 'refund',
  });
  assert.equal(balance(d, d.orders[0]), 0);
});
test('pre-delivery returns recognized on delivery date, not before sale', () => {
  const d = base();
  d.order_returns = [
    {
      id: 'r',
      order_item_id: 'i',
      quantity: 1,
      condition: 'resellable',
      refund_amount: 150,
      status: 'received',
      received_at: '2026-12-03T11:00:00Z',
    },
  ];
  assert.equal(metrics(d, '2026-12-03', '2026-12-03').revenue, 0);
  const m = metrics(d, '2026-12-04', '2026-12-04');
  assert.equal(m.revenue, 0);
  assert.equal(m.cogs, 0);
});
test('Gregorian date and local midnight boundary use Palestine time', () => {
  assert.match(date('2026-12-04T10:00:00Z'), /2026/);
  assert.equal(localDay('2026-12-03T23:30:00Z'), '2026-12-04');
  const d = base();
  d.orders[0].delivered_at = '2026-12-03T23:30:00Z';
  assert.equal(metrics(d, '2026-12-04', '2026-12-04').revenue, 150);
});
test('internal transfer and its reversal excluded from consolidated cash flow', () => {
  const d = base();
  d.financial_transactions = [
    {
      id: 'a',
      transfer_group: 'g',
      direction: 'in',
      amount: 100,
      occurred_at: '2026-12-04T10:00:00Z',
    },
    {
      id: 'b',
      transfer_group: 'g',
      direction: 'out',
      amount: 100,
      occurred_at: '2026-12-04T10:00:00Z',
    },
  ];
  const m = metrics(d, '2026-12-04', '2026-12-04');
  assert.equal(m.cashIn, 0);
  assert.equal(m.cashOut, 0);
  assert.equal(m.cash, 0);
});
