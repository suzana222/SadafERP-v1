import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
let db;
const owner = randomUUID(),
  staff = randomUUID();
let category, color, variant, beige, customer, account, expCat;
async function q(sql, p = []) {
  return (await db.query(sql, p)).rows;
}
async function cmd(action, payload, key = randomUUID()) {
  return (
    await q('select erp_command($1,$2::jsonb,$3) result', [action, JSON.stringify(payload), key])
  )[0].result.id;
}
async function save(table, data) {
  return cmd('save', { table, data });
}
async function stock() {
  return (await q('select private.on_hand($1) hand,private.reserved($1) reserved', [variant]))[0];
}
async function order(quantity = 2) {
  return cmd('save_order', {
    customer_id: customer,
    shipping_phone: '0591234567',
    shipping_address: 'رام الله',
    source: 'instagram',
    items: [{ variant_id: variant, quantity, unit_price: 150 }],
  });
}
before(async () => {
  db = new PGlite();
  await db.exec(
    "create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;",
  );
  for (const f of [
    '001_schema',
    '002_commands',
    '003_snapshot_seed',
    '005_catalog_details',
    '006_catalog_order_workflows',
  ])
    await db.exec(await readFile('supabase/migrations/' + f + '.sql', 'utf8'));
  await q('insert into auth.users values($1),($2)', [owner, staff]);
  await q("insert into users(id,name,role) values($1,'Owner','owner'),($2,'Staff','staff')", [
    owner,
    staff,
  ]);
  await q("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
  category = (await q("select id from categories where code_prefix='HB'"))[0].id;
  color = (await q('select id from colors limit 1'))[0].id;
  account = (await q('select id from cash_accounts limit 1'))[0].id;
  expCat = (await q('select id from expense_categories limit 1'))[0].id;
  const product = await save('products', {
    name: 'كلاسيك',
    product_code: 'cb|001',
    category_id: category,
  });
  variant = await save('product_variants', {
    product_id: product,
    color_id: color,
    sku: 'cb-001-bk',
    sale_price: 150,
    default_cost: 80,
  });
  beige = await save('product_variants', {
    product_id: product,
    sku: 'cb-001-bg',
    sale_price: 150,
    default_cost: 80,
  });
  customer = await save('customers', { name: 'اختبار', phone: '0591234567' });
});
after(async () => db?.close());
test('case normalization, exact model preserves pipe, nullable variants unique', async () => {
  assert.equal((await q('select product_code from products'))[0].product_code, 'HB|000001');
  assert.equal(
    (
      await q(
        'select count(*)::int n from product_variants v join products p on p.id=v.product_id where p.product_code=$1',
        ['HB|000001'],
      )
    )[0].n,
    2,
  );
  assert.equal(
    (await q('select count(*)::int n from product_variants where sku=$1', ['CB-001-BK']))[0].n,
    1,
  );
  const product = (await q('select product_id from product_variants where id=$1', [beige]))[0]
    .product_id;
  await assert.rejects(
    save('product_variants', { product_id: product, sku: 'duplicate' }),
    /duplicate/,
  );
});
test('receive 8, reserve 2, ship once: on hand 6, reserved 0', async () => {
  await cmd('receive_stock', { items: [{ variant_id: variant, quantity: 8, unit_cost: 80 }] });
  const id = await order();
  await cmd('order_status', { id, status: 'confirmed' });
  assert.deepEqual(await stock(), { hand: 8, reserved: 2 });
  await cmd('order_status', { id, status: 'shipped' });
  await cmd('order_status', { id, status: 'shipped' });
  assert.deepEqual(await stock(), { hand: 6, reserved: 0 });
});
test('competing confirmations cannot exceed availability; cancelled reservation releases', async () => {
  const a = await order(4),
    b = await order(4);
  const result = await Promise.allSettled([
    cmd('order_status', { id: a, status: 'confirmed' }),
    cmd('order_status', { id: b, status: 'confirmed' }),
  ]);
  assert.equal(result.filter((r) => r.status === 'fulfilled').length, 1);
  const won = result[0].status === 'fulfilled' ? a : b;
  assert.equal((await stock()).reserved, 4);
  await cmd('order_status', { id: won, status: 'cancelled' });
  assert.equal((await stock()).reserved, 0);
});
test('failed operation rolls back its changes', async () => {
  const n = (await q('select count(*)::int n from orders'))[0].n;
  await assert.rejects(cmd('save_order', { items: [{ variant_id: variant, quantity: -1 }] }));
  assert.equal((await q('select count(*)::int n from orders'))[0].n, n);
});
test('partial return restocks once; refund separate; damaged return does not restock', async () => {
  const id = await order(2);
  await cmd('order_status', { id, status: 'confirmed' });
  await cmd('order_status', { id, status: 'shipped' });
  await cmd('order_status', { id, status: 'delivered' });
  const line = (await q('select id from order_items where order_id=$1', [id]))[0].id;
  const hand = (await stock()).hand;
  const ret = await cmd('request_return', {
    order_item_id: line,
    quantity: 1,
    condition: 'resellable',
  });
  await cmd('return_status', { id: ret, status: 'received' });
  await cmd('return_status', { id: ret, status: 'received' });
  assert.equal((await stock()).hand, hand + 1);
  assert.equal((await q('select status from orders where id=$1', [id]))[0].status, 'delivered');
  assert.equal((await q('select count(*)::int n from payments'))[0].n, 0);
  const damaged = await cmd('request_return', {
    order_item_id: line,
    quantity: 1,
    condition: 'damaged',
  });
  await cmd('return_status', { id: damaged, status: 'received' });
  assert.equal((await stock()).hand, hand + 1);
  assert.equal((await q('select status from orders where id=$1', [id]))[0].status, 'returned');
  await assert.rejects(
    cmd('request_return', { order_item_id: line, quantity: 1, condition: 'resellable' }),
  );
});
test('150 sale - 80 cost - 20 expense = 50; pending COD creates no cash', async () => {
  const id = await order(1);
  await cmd('order_status', { id, status: 'confirmed' });
  await cmd('order_status', { id, status: 'shipped' });
  await cmd('order_status', { id, status: 'delivered' });
  const e = await cmd('expense', {
    category_id: expCat,
    description: 'إعلان اختبار',
    amount: 20,
    expense_date: '2026-12-04',
  });
  const p = await cmd('payment', {
    order_id: id,
    amount: 150,
    direction: 'collection',
    method: 'cod',
  });
  const profit = (
    await q(
      'select private.order_total($1)-(select sum(quantity*unit_cost_snapshot) from order_items where order_id=$1)-(select amount from expenses where id=$2) profit',
      [id, e],
    )
  )[0].profit;
  assert.equal(Number(profit), 50);
  assert.equal(
    (await q('select count(*)::int n from financial_transactions where payment_id=$1', [p]))[0].n,
    0,
  );
  await cmd('settle_payment', { id: p, account_id: account });
  await cmd('settle_payment', { id: p, account_id: account });
  assert.equal(
    (await q('select count(*)::int n from financial_transactions where payment_id=$1', [p]))[0].n,
    1,
  );
});
test('supplier payments affect cash only and cannot exceed receipt', async () => {
  const receipt = await cmd('receive_stock', {
    items: [{ variant_id: variant, quantity: 2, unit_cost: 100 }],
  });
  const before = (await q('select count(*)::int n from expenses'))[0].n;
  await cmd('ledger', {
    account_id: account,
    kind: 'supplier_payment',
    source_id: receipt,
    amount: 80,
  });
  await assert.rejects(
    cmd('ledger', {
      account_id: account,
      kind: 'supplier_payment',
      source_id: receipt,
      amount: 150,
    }),
  );
  assert.equal((await q('select count(*)::int n from expenses'))[0].n, before);
});
test('idempotent request replays, changed payload rejected', async () => {
  const key = randomUUID(),
    payload = { account_id: account, kind: 'capital', amount: 100 };
  assert.equal(await cmd('ledger', payload, key), await cmd('ledger', payload, key));
  await assert.rejects(cmd('ledger', { ...payload, amount: 200 }, key));
});
test('ledger append only and transfers/reversals balanced', async () => {
  const target = await save('cash_accounts', { name: 'Test bank', type: 'bank' });
  const id = await cmd('ledger', {
    account_id: account,
    to_account_id: target,
    kind: 'transfer',
    amount: 30,
  });
  await assert.rejects(q('update financial_transactions set amount=1 where id=$1', [id]));
  await cmd('reverse_ledger', { id, reason: 'تصحيح التحويل' });
  const total = (
    await q(
      "select sum(case when direction='in' then amount else -amount end) n from financial_transactions where transfer_group=(select transfer_group from financial_transactions where id=$1)",
      [id],
    )
  )[0].n;
  assert.equal(Number(total), 0);
});
test('staff cannot read finance, mutate tables, or self-promote; anon blocked', async () => {
  await q("select set_config('request.jwt.claim.sub',$1,false)", [staff]);
  await db.exec('set role authenticated');
  assert.equal((await q('select * from financial_transactions')).length, 0);
  const snap = (await q('select erp_snapshot() data'))[0].data;
  assert.equal(snap.financial_transactions, undefined);
  await assert.rejects(cmd('ledger', { kind: 'capital', account_id: account, amount: 50 }));
  await assert.rejects(cmd('save', { table: 'users', id: staff, data: { role: 'owner' } }));
  await assert.rejects(
    q(
      "insert into stock_movements(variant_id,movement_type,quantity_change,unit_cost,created_by,event_key) values($1,'adjustment',9,0,$2,'bypass')",
      [variant, staff],
    ),
  );
  await db.exec('reset role; set role anon');
  await assert.rejects(q('select erp_snapshot()'));
  await db.exec('reset role');
  await q("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
});

test('product editor atomically creates category codes, colors, prices and dimensions', async () => {
  const category = (await q("select id from categories where code_prefix='SG'"))[0].id;
  const key = randomUUID();
  const payload = {
    data: {
      category_id: category,
      name: 'نظارة اختبار',
      supplier_url: 'https://example.com/item/1',
      length_cm: 14,
      width_cm: 5,
      height_cm: 3,
    },
    variants: [
      {
        color_name: 'أزرق اختبار',
        hex_code: '#0000ff',
        purchase_price: 40,
        sale_price: 90,
        reorder_level: 2,
      },
      {
        color_name: 'أخضر اختبار',
        hex_code: '#00ff00',
        purchase_price: 42,
        sale_price: 95,
        reorder_level: 2,
      },
    ],
  };
  const id = await cmd('save_product', payload, key);
  assert.equal(id, await cmd('save_product', payload, key));
  const p = (await q('select * from products where id=$1', [id]))[0];
  assert.equal(p.product_code, 'SG|000001');
  assert.equal(Number(p.length_cm), 14);
  const vars = await q('select * from product_variants where product_id=$1 order by sku', [id]);
  assert.equal(vars.length, 2);
  assert.equal(vars[0].sku, 'SG-000001-001');
  assert.equal(Number(vars[0].default_cost), 40);
  const failed = {
    ...payload,
    variants: [...payload.variants, { color_name: '', purchase_price: 0, sale_price: 0 }],
  };
  await assert.rejects(cmd('save_product', failed));
  assert.equal((await q("select count(*)::int n from products where name='نظارة اختبار'"))[0].n, 1);
  await assert.rejects(
    save('products', {
      category_id: category,
      name: 'Bad link',
      supplier_url: 'javascript:alert(1)',
    }),
  );
});
test('order creates customer inline with two phone snapshots and replay does not duplicate', async () => {
  const key = randomUUID();
  const payload = {
    customer: {
      name: 'زبون مباشر',
      phone: '0591111111',
      phone_secondary: '0562222222',
      city: 'الخليل',
      address: 'شارع البلد',
    },
    source: 'whatsapp',
    items: [{ variant_id: variant, quantity: 1 }],
  };
  const id = await cmd('save_order', payload, key);
  assert.equal(id, await cmd('save_order', payload, key));
  const o = (await q('select * from orders where id=$1', [id]))[0];
  assert.equal(o.shipping_phone_secondary, '0562222222');
  assert.equal(o.shipping_address, 'الخليل، شارع البلد');
  const c = (await q('select * from customers where id=$1', [o.customer_id]))[0];
  assert.equal(c.phone_secondary, '0562222222');
  assert.equal((await q("select count(*)::int n from customers where name='زبون مباشر'"))[0].n, 1);
});
