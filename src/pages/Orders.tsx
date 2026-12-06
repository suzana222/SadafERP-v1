import { PrivateImage } from '../components/PrivateImage';
import { useState } from 'react';
import { Plus, Search, Trash2, Copy, Check } from 'lucide-react';
import type { Data, Row } from '../lib/types';
import {
  rows,
  byId,
  money,
  orderTotal,
  balance,
  inventory,
  statuses,
  date,
  sum,
  lineNet,
  itemProfit,
  orderProfit,
} from '../lib/metrics';
import { Modal, Fields, Panel, Table, Badge, ProductArt } from '../components/ui';
import { options, enums } from '../lib/forms';
import type { Actions } from './Operations';
export function OrderEditor({
  data,
  order,
  onClose,
  onSave,
}: {
  data: Data;
  order?: Row;
  onClose: () => void;
  onSave: (p: any) => Promise<void>;
}) {
  const existingCustomer = order ? byId(data, 'customers', order.customer_id) : undefined;
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Row[]>(
    order
      ? rows(data, 'order_items')
          .filter((i) => i.order_id === order.id)
          .map((i) => ({ ...i }))
      : [],
  );
  const [values, setValues] = useState<Record<string, any>>(
    order ? { ...order } : { source: 'instagram', delivery_fee: 20, discount_amount: 0 },
  );
  const [customer, setCustomer] = useState<Record<string, any>>({
    name: existingCustomer?.name || '',
    phone: order?.shipping_phone || existingCustomer?.phone || '',
    phone_secondary: order?.shipping_phone_secondary || existingCustomer?.phone_secondary || '',
    city: existingCustomer?.city || '',
    address: existingCustomer?.address || order?.shipping_address || '',
    notes: existingCustomer?.notes || '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const stock = inventory(data);
  const normalized = query.trim().toUpperCase();
  const exact = stock.filter((v) => v.sku === normalized);
  const matches = normalized
    ? (exact.length
        ? exact
        : stock.filter(
            (v) =>
              v.product_code === normalized || v.sku.includes(normalized) || v.name.includes(query),
          )
      )
        .filter((v) => v.is_active)
        .slice(0, 10)
    : [];
  const add = (v: Row) => {
    setItems((old) =>
      old.some((i) => i.variant_id === v.id)
        ? old.map((i) => (i.variant_id === v.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [
            ...old,
            {
              id: crypto.randomUUID(),
              variant_id: v.id,
              quantity: 1,
              unit_price: Number(v.sale_price),
              discount_amount: 0,
            },
          ],
    );
    setQuery('');
  };
  const update = (id: string, key: string, value: number) =>
    setItems(items.map((i) => (i.id === id ? { ...i, [key]: value } : i)));
  const subtotal = sum(items, lineNet);
  const total = subtotal - Number(values.discount_amount || 0) + Number(values.delivery_fee || 0);
  const cost = sum(
    items,
    (i) => i.quantity * (stock.find((v) => v.id === i.variant_id)?.default_cost || 0),
  );
  return (
    <Modal
      title={order ? 'تعديل ' + order.order_number : 'طلب جديد، حكاية جديدة'}
      onClose={onClose}
      wide
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!items.length) {
            setError('أضف قطعة واحدة على الأقل');
            return;
          }
          setBusy(true);
          setError('');
          try {
            await onSave({
              ...values,
              id: order?.id,
              customer,
              items: items.map(({ variant_id, quantity, unit_price, discount_amount }) => ({
                variant_id,
                quantity,
                unit_price,
                discount_amount,
              })),
            });
            onClose();
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="search order-search">
          <Search size={20} />
          <input
            autoFocus
            placeholder="ابحث بكود الموديل HB|000001 أو SKU لاختيار القطعة"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (exact.length === 1) add(exact[0]);
              }
            }}
          />
        </label>
        {normalized && (
          <div className="search-results">
            {matches.length ? (
              matches.map((v) => (
                <button type="button" key={v.id} onClick={() => add(v)}>
                  <PrivateImage
                    small
                    color={v.hex}
                    path={
                      rows(data, 'product_images').find((i) => i.variant_id === v.id)
                        ?.storage_path ||
                      rows(data, 'product_images').find((i) => i.product_id === v.product_id)
                        ?.storage_path
                    }
                  />
                  <span>
                    <b>
                      {v.name} · {v.color}
                    </b>
                    <small className="code">{v.sku}</small>
                  </span>
                  <span>
                    {money(v.sale_price)}
                    <small>{v.available} متاح</small>
                  </span>
                  <Plus size={18} />
                </button>
              ))
            ) : (
              <p>ما لقينا قطعة بهذا الكود.</p>
            )}
          </div>
        )}
        <div className="order-items">
          {items.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>القطعة</th>
                    <th>الكمية</th>
                    <th>السعر ₪</th>
                    <th>الخصم ₪</th>
                    <th>المجموع</th>
                    {data.profile?.role === 'owner' && <th>الربح المتوقع</th>}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => {
                    const v = stock.find((v) => v.id === i.variant_id);
                    const margin =
                      lineNet(i) -
                      (subtotal
                        ? (lineNet(i) / subtotal) * Number(values.discount_amount || 0)
                        : 0) -
                      i.quantity * (v?.default_cost || 0);
                    return (
                      <tr key={i.id}>
                        <td>
                          <b>{v?.name}</b>
                          <small className="block code">{v?.sku}</small>
                        </td>
                        <td>
                          <input
                            aria-label="الكمية"
                            type="number"
                            min="1"
                            step="1"
                            required
                            value={i.quantity}
                            onChange={(e) => update(i.id, 'quantity', Number(e.target.value))}
                          />
                        </td>
                        <td>
                          <input
                            aria-label="السعر"
                            type="number"
                            min="0"
                            step=".01"
                            required
                            value={i.unit_price}
                            onChange={(e) => update(i.id, 'unit_price', Number(e.target.value))}
                          />
                        </td>
                        <td>
                          <input
                            aria-label="خصم القطعة"
                            type="number"
                            min="0"
                            max={i.quantity * i.unit_price}
                            step=".01"
                            value={i.discount_amount}
                            onChange={(e) =>
                              update(i.id, 'discount_amount', Number(e.target.value))
                            }
                          />
                        </td>
                        <td>{money(lineNet(i))}</td>
                        {data.profile?.role === 'owner' && (
                          <td className={margin < 0 ? 'stock-low' : 'stock-ok'}>{money(margin)}</td>
                        )}
                        <td>
                          <button
                            aria-label="إزالة القطعة"
                            type="button"
                            className="icon-button"
                            onClick={() => setItems(items.filter((x) => x.id !== i.id))}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="order-empty">ابحث عن القطعة فوق وأضفها للطلب.</div>
          )}
        </div>
        <div className="customer-inline">
          <div className="section-bar">
            <div>
              <h3>بيانات الزبون</h3>
              <p>أدخل البيانات هنا؛ يُحفظ الزبون تلقائيًا مع الطلب.</p>
            </div>
            <select
              aria-label="اختيار زبون سابق"
              value={values.customer_id || ''}
              onChange={(e) => {
                const c = byId(data, 'customers', e.target.value);
                setValues({ ...values, customer_id: e.target.value });
                setCustomer({
                  name: c?.name || '',
                  phone: c?.phone || '',
                  phone_secondary: c?.phone_secondary || '',
                  city: c?.city || '',
                  address: c?.address || '',
                  notes: c?.notes || '',
                });
              }}
            >
              <option value="">زبون جديد</option>
              {rows(data, 'customers').map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.phone}
                </option>
              ))}
            </select>
          </div>
          <Fields
            fields={[
              { key: 'name', label: 'اسم الزبون', required: true },
              { key: 'city', label: 'المدينة' },
              { key: 'phone', label: 'رقم الهاتف الأول', type: 'tel', required: true },
              { key: 'phone_secondary', label: 'رقم الهاتف الثاني (اختياري)', type: 'tel' },
              { key: 'address', label: 'العنوان بالتفصيل', type: 'textarea', required: true },
              { key: 'notes', label: 'ملاحظات الزبون', type: 'textarea' },
            ]}
            values={customer}
            setValues={setCustomer}
          />
        </div>
        <h3 className="form-section-title">تفاصيل الطلب والتوصيل</h3>
        <Fields
          fields={[
            {
              key: 'source',
              label: 'مصدر الطلب',
              options: enums(['instagram', 'whatsapp', 'facebook', 'other']),
              required: true,
            },
            { key: 'delivery_fee', label: 'رسوم التوصيل ₪', type: 'number' },
            { key: 'discount_amount', label: 'خصم الطلب ₪', type: 'number' },
            ...(data.profile?.role === 'owner'
              ? [{ key: 'campaign_id', label: 'الحملة', options: options(data, 'ad_campaigns') }]
              : []),
            { key: 'notes', label: 'ملاحظات الطلب', type: 'textarea' },
          ]}
          values={values}
          setValues={setValues}
        />
        <div className="order-total">
          <span>إجمالي الطلب</span>
          <strong>{money(total)}</strong>
        </div>
        {data.profile?.role === 'owner' && (
          <div className="profit-breakdown">
            <b>ربح القطع المتوقع: {money(subtotal - Number(values.discount_amount || 0) - cost)}</b>
            <br />
            بعد خصم سعر التكلفة وخصومات القطع والطلب، دون التوصيل والمصاريف. يُثبّت سعر التكلفة وقت
            الشحن.
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="primary" disabled={busy || total < 0}>
            حفظ كمسودة
          </button>
          <span className="muted">يتم حجز المخزون عند تأكيد الطلب.</span>
        </div>
      </form>
    </Modal>
  );
}
export function ReceiptEditor({
  data,
  onClose,
  onSave,
}: {
  data: Data;
  onClose: () => void;
  onSave: (p: any) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [items, setItems] = useState<Row[]>([
    { id: crypto.randomUUID(), variant_id: '', quantity: 1, unit_cost: 0 },
  ]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="استلام بضاعة" onClose={onClose} wide>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await onSave({ ...values, items });
            onClose();
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Fields
          fields={[
            { key: 'supplier_id', label: 'المورد', options: options(data, 'suppliers') },
            { key: 'reference_number', label: 'رقم المرجع' },
            { key: 'notes', label: 'ملاحظات', type: 'textarea' },
          ]}
          values={values}
          setValues={setValues}
        />
        <div className="receipt-items">
          {items.map((i) => (
            <div key={i.id}>
              <Fields
                fields={[
                  {
                    key: 'variant_id',
                    label: 'الصنف',
                    options: inventory(data).map((v) => ({
                      value: v.id,
                      label: v.sku + ' · ' + v.name,
                    })),
                    required: true,
                  },
                  { key: 'quantity', label: 'الكمية', type: 'number', required: true },
                  { key: 'unit_cost', label: 'تكلفة الوحدة ₪', type: 'number', required: true },
                ]}
                values={i}
                setValues={(v) => setItems(items.map((x) => (x.id === i.id ? (v as Row) : x)))}
              />
              <button
                type="button"
                className="icon-button"
                aria-label="إزالة الصنف"
                disabled={items.length === 1}
                onClick={() => setItems(items.filter((x) => x.id !== i.id))}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="secondary compact"
          onClick={() =>
            setItems([
              ...items,
              { id: crypto.randomUUID(), variant_id: '', quantity: 1, unit_cost: 0 },
            ])
          }
        >
          <Plus size={16} />
          إضافة صنف
        </button>
        <div className="order-total">
          <span>إجمالي تكلفة البضاعة</span>
          <strong>{money(sum(items, (i) => i.quantity * i.unit_cost))}</strong>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="primary" disabled={busy}>
            ترحيل الاستلام
          </button>
          <span className="muted">يزيد المخزون ويحدّث متوسط التكلفة.</span>
        </div>
      </form>
    </Modal>
  );
}
export function Orders({
  data,
  actions,
  editOrder,
  openOrder,
}: {
  data: Data;
  actions: Actions;
  editOrder: (o?: Row) => void;
  openOrder: (o: Row) => void;
}) {
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('orders');
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">من أول رسالة لآخر تفصيلة</div>
          <h1>الطلبات</h1>
          <p>طلبات مرتبة، توصيل واضح، وزبائن مبسوطين.</p>
        </div>
        <button className="primary" onClick={() => editOrder()}>
          <Plus size={18} />
          طلب جديد
        </button>
      </div>
      <div className="section-bar">
        <div className="tabs">
          <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
            الطلبات
          </button>
          <button className={tab === 'returns' ? 'active' : ''} onClick={() => setTab('returns')}>
            المرتجعات
          </button>
        </div>
        {tab === 'orders' && (
          <select
            aria-label="حالة الطلب"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">جميع الحالات</option>
            {['draft', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned'].map((s) => (
              <option key={s} value={s}>
                {statuses[s]}
              </option>
            ))}
          </select>
        )}
      </div>
      <Panel>
        {tab === 'orders' ? (
          <Table
            name="الطلبات"
            data={[...rows(data, 'orders')]
              .filter((o) => filter === 'all' || o.status === filter)
              .reverse()}
            columns={[
              {
                key: 'order_number',
                label: 'رقم الطلب',
                render: (r) => (
                  <button className="text-button code" onClick={() => openOrder(r)}>
                    {r.order_number}
                  </button>
                ),
              },
              {
                key: 'customer',
                label: 'الزبون',
                render: (r) => byId(data, 'customers', r.customer_id)?.name || 'بدون زبون',
                export: (r) => byId(data, 'customers', r.customer_id)?.name,
              },
              { key: 'source', label: 'المصدر', render: (r) => statuses[r.source] },
              {
                key: 'total',
                label: 'الإجمالي',
                render: (r) => money(orderTotal(data, r)),
                export: (r) => orderTotal(data, r),
              },
              ...(data.profile?.role === 'owner'
                ? [
                    {
                      key: 'profit',
                      label: 'ربح الطلب',
                      render: (r: Row) => (
                        <span>
                          {money(orderProfit(data, r).profit)}
                          <small className="block muted">
                            {orderProfit(data, r).estimated ? 'متوقع' : 'بعد المصاريف المرتبطة'}
                          </small>
                        </span>
                      ),
                      export: (r: Row) => orderProfit(data, r).profit,
                    },
                  ]
                : []),
              { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
              { key: 'created_at', label: 'التاريخ', render: (r) => date(r.created_at) },
            ]}
            actions={(r) => (
              <button className="secondary compact" onClick={() => openOrder(r)}>
                التفاصيل
              </button>
            )}
          />
        ) : (
          <Table
            data={rows(data, 'order_returns')}
            name="المرتجعات"
            columns={[
              {
                key: 'order',
                label: 'الطلب',
                render: (r) =>
                  byId(data, 'orders', byId(data, 'order_items', r.order_item_id)?.order_id)
                    ?.order_number,
              },
              { key: 'quantity', label: 'الكمية' },
              { key: 'condition', label: 'الحالة', render: (r) => statuses[r.condition] },
              {
                key: 'refund_amount',
                label: 'رصيد المرتجع',
                render: (r) => money(r.refund_amount),
              },
              { key: 'status', label: 'المعالجة', render: (r) => <Badge value={r.status} /> },
            ]}
            actions={(r) => (
              <>
                {r.status === 'requested' && (
                  <>
                    <button
                      className="text-button"
                      onClick={() => actions.act('return_status', { id: r.id, status: 'received' })}
                    >
                      استلام
                    </button>
                    <button
                      className="text-button"
                      onClick={() => actions.act('return_status', { id: r.id, status: 'rejected' })}
                    >
                      رفض
                    </button>
                  </>
                )}
                {r.status === 'received' && (
                  <button
                    className="text-button"
                    onClick={() => actions.act('return_status', { id: r.id, status: 'completed' })}
                  >
                    إكمال
                  </button>
                )}
              </>
            )}
          />
        )}
      </Panel>
    </>
  );
}
export function OrderDetail({
  data,
  order,
  onClose,
  actions,
  editOrder,
}: {
  data: Data;
  order: Row;
  onClose: () => void;
  actions: Actions;
  editOrder: (o: Row) => void;
}) {
  const o = byId(data, 'orders', order.id) || order;
  const lines = rows(data, 'order_items').filter((i) => i.order_id === o.id);
  const [copied, setCopied] = useState(false);
  const profit = orderProfit(data, o);
  return (
    <Modal title={o.order_number} onClose={onClose} wide>
      <div className="order-detail-top">
        <Badge value={o.status} />
        <span>{date(o.created_at)}</span>
        <span>{statuses[o.source]}</span>
      </div>
      <div className="detail-grid">
        <div>
          <small>الزبون</small>
          <b>{byId(data, 'customers', o.customer_id)?.name || 'بدون زبون'}</b>
        </div>
        <div>
          <small>التواصل</small>
          <b dir="ltr">{o.shipping_phone || '—'}</b>
          {o.shipping_phone_secondary && <b dir="ltr">{o.shipping_phone_secondary}</b>}
        </div>
        <div>
          <small>عنوان التوصيل</small>
          <b>{o.shipping_address || '—'}</b>
        </div>
      </div>
      <Table
        data={lines}
        search={false}
        name="قطع الطلب"
        columns={[
          {
            key: 'variant_id',
            label: 'الصنف',
            render: (r) => byId(data, 'product_variants', r.variant_id)?.sku,
          },
          { key: 'quantity', label: 'الكمية' },
          { key: 'unit_price', label: 'السعر', render: (r) => money(r.unit_price) },
          { key: 'discount_amount', label: 'الخصم', render: (r) => money(r.discount_amount) },
          { key: 'net', label: 'الصافي', render: (r) => money(lineNet(r)) },
          ...(data.profile?.role === 'owner'
            ? [
                {
                  key: 'cost',
                  label: 'تكلفة القطع',
                  render: (r: Row) => money(itemProfit(data, o, r).cost),
                },
                {
                  key: 'margin',
                  label: 'ربح القطع',
                  render: (r: Row) => money(itemProfit(data, o, r).margin),
                },
              ]
            : []),
        ]}
        actions={
          ['shipped', 'delivered'].includes(o.status)
            ? (r) => (
                <button
                  className="text-button"
                  onClick={() =>
                    actions.form(
                      'طلب إرجاع جزئي',
                      'request_return',
                      [
                        { key: 'quantity', label: 'الكمية', type: 'number', required: true },
                        {
                          key: 'condition',
                          label: 'حالة القطعة',
                          options: enums(['resellable', 'damaged']),
                          required: true,
                        },
                        { key: 'reason', label: 'السبب', type: 'textarea' },
                      ],
                      { order_item_id: r.id, quantity: 1, condition: 'resellable' },
                    )
                  }
                >
                  إرجاع
                </button>
              )
            : undefined
        }
      />
      <div className="totals">
        <span>
          التوصيل <b>{money(o.delivery_fee)}</b>
        </span>
        <span>
          خصم الطلب <b>{money(o.discount_amount)}</b>
        </span>
        <span>
          الإجمالي <b>{money(orderTotal(data, o))}</b>
        </span>
        {data.profile?.role === 'owner' && (
          <span>
            المتبقي للتحصيل <b>{money(balance(data, o))}</b>
          </span>
        )}
      </div>
      {data.profile?.role === 'owner' && (
        <div className="profit-breakdown">
          <b>
            {profit.estimated ? 'ربح الطلب المتوقع' : 'ربح الطلب'}: {money(profit.profit)}
          </b>
          <p>
            ربح القطع {money(profit.margin)} + رسوم التوصيل {money(profit.delivery)} − المصاريف
            المرتبطة بالطلب {money(profit.expenses)}. لا يشمل مصاريف المتجر العامة.
          </p>
        </div>
      )}
      {o.notes && <p className="info-box">{o.notes}</p>}
      <div className="button-group wrapping">
        {o.status === 'draft' && (
          <>
            <button className="secondary" onClick={() => editOrder(o)}>
              تعديل المسودة
            </button>
            <button
              className="primary"
              onClick={() => actions.act('order_status', { id: o.id, status: 'confirmed' })}
            >
              تأكيد وحجز المخزون
            </button>
          </>
        )}
        {o.status === 'confirmed' && (
          <button
            className="primary"
            onClick={() => actions.act('order_status', { id: o.id, status: 'shipped' })}
          >
            شحن الطلب
          </button>
        )}
        {o.status === 'shipped' && (
          <button
            className="primary"
            onClick={() => actions.act('order_status', { id: o.id, status: 'delivered' })}
          >
            تأكيد التسليم
          </button>
        )}
        {['draft', 'confirmed'].includes(o.status) && (
          <button
            className="danger-button"
            onClick={() => {
              if (confirm('إلغاء الطلب وتحرير المخزون المحجوز؟'))
                actions.act('order_status', { id: o.id, status: 'cancelled' });
            }}
          >
            إلغاء الطلب
          </button>
        )}
        <button
          className="secondary"
          onClick={async () => {
            const text = [
              'طلبك من صَدَف ' + o.order_number,
              ...lines.map(
                (i) => byId(data, 'product_variants', i.variant_id)?.sku + ' × ' + i.quantity,
              ),
              'الإجمالي: ' + money(orderTotal(data, o)),
              'العنوان: ' + (o.shipping_address || ''),
              'شكرًا إنك اخترت صَدَف.',
            ].join('\n');
            await navigator.clipboard.writeText(text);
            setCopied(true);
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}نسخ تأكيد الطلب
        </button>
      </div>
      <h3 className="form-section-title">سجل الحالات</h3>
      <div className="timeline">
        {rows(data, 'order_status_history')
          .filter((h) => h.order_id === o.id)
          .map((h) => (
            <div key={h.id}>
              <Badge value={h.new_status} />
              <span>{date(h.created_at)}</span>
              <span>{byId(data, 'users', h.changed_by)?.name || 'فريق صدف'}</span>
            </div>
          ))}
      </div>
    </Modal>
  );
}
