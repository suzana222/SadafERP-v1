import { PrivateImage } from '../components/PrivateImage';
import { useState } from 'react';
import { Plus, Package, SlidersHorizontal, ImagePlus, Pencil } from 'lucide-react';
import type { Data, Row, Field } from '../lib/types';
import { inventory, rows, byId, money, date, sum, statuses } from '../lib/metrics';
import { Panel, Table, Badge, ProductArt, Empty } from '../components/ui';
export type Actions = {
  edit: (table: string, row?: Row, defaults?: Record<string, any>) => void;
  form: (title: string, action: string, fields: Field[], initial?: Record<string, any>) => void;
  act: (action: string, payload: any) => Promise<void>;
  image: (product: Row) => void;
  receipt: () => void;
};
export function Catalog({ data, actions }: { data: Data; actions: Actions }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [view, setView] = useState('products');
  const stock = inventory(data);
  const products = rows(data, 'products').filter(
    (p) =>
      (!category || p.category_id === category) &&
      (p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.product_code.toLowerCase().includes(query.toLowerCase()) ||
        stock.some(
          (v) => v.product_id === p.id && v.sku.toLowerCase().includes(query.toLowerCase()),
        )),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">تشكيلة صَدَف</div>
          <h1>المنتجات</h1>
          <p>كل قطعة بتفاصيلها، ألوانها، ومكانها في المخزون.</p>
        </div>
        <button className="primary" onClick={() => actions.edit('products')}>
          <Plus size={18} />
          منتج جديد
        </button>
      </div>
      <div className="catalog-toolbar">
        <input
          aria-label="بحث المنتجات"
          className="standalone-search"
          placeholder="ابحث باسم القطعة، كود الموديل، أو SKU..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="فئة المنتجات"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">كل الفئات</option>
          {rows(data, 'categories').map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="tabs">
          <button
            className={view === 'products' ? 'active' : ''}
            onClick={() => setView('products')}
          >
            المنتجات
          </button>
          <button
            className={view === 'variants' ? 'active' : ''}
            onClick={() => setView('variants')}
          >
            الألوان والأسعار
          </button>
        </div>
      </div>
      {view === 'products' ? (
        products.length ? (
          <div className="product-grid">
            {products.map((p) => {
              const variants = stock.filter((v) => v.product_id === p.id);
              return (
                <article className="product-card" key={p.id}>
                  <div className="product-visual">
                    <PrivateImage
                      path={
                        rows(data, 'product_images')
                          .filter((i) => i.product_id === p.id)
                          .sort(
                            (a, b) =>
                              Number(b.is_primary) - Number(a.is_primary) ||
                              a.sort_order - b.sort_order,
                          )[0]?.storage_path
                      }
                      color={variants[0]?.hex}
                    />
                    <span className="product-category">
                      {byId(data, 'categories', p.category_id)?.name}
                    </span>
                    {!p.is_active && <span className="product-inactive">غير نشط</span>}
                    <button
                      className="image-add"
                      aria-label={'إضافة صورة ' + p.name}
                      onClick={() => actions.image(p)}
                    >
                      <ImagePlus size={18} />
                    </button>
                  </div>
                  <div className="product-info">
                    <div className="code">{p.product_code}</div>
                    <h2>{p.name}</h2>
                    <div className="product-meta">
                      <strong>
                        {variants.length
                          ? money(Math.min(...variants.map((v) => Number(v.sale_price))))
                          : 'أضف سعرًا'}
                      </strong>
                      <span>{sum(variants, (v) => v.available)} قطعة متاحة</span>
                    </div>
                    {p.supplier_url && (
                      <a
                        className="supplier-link"
                        href={p.supplier_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        صفحة المنتج عند المورد
                      </a>
                    )}
                    {(p.length_cm || p.width_cm || p.height_cm) && (
                      <p className="product-dimensions">
                        {[p.length_cm, p.width_cm, p.height_cm].map((n) => n || '—').join(' × ')} سم
                      </p>
                    )}
                    <div className="swatches">
                      {variants.map((v) => (
                        <span title={v.color} key={v.id} style={{ background: v.hex || '#ddd' }} />
                      ))}
                      <small>{variants.length} أصناف</small>
                    </div>
                    <div className="product-actions">
                      <button
                        className="secondary compact"
                        onClick={() => actions.edit('products', p)}
                      >
                        <Pencil size={14} />
                        تعديل
                      </button>
                      <button className="text-button" onClick={() => actions.edit('products', p)}>
                        إدارة الألوان
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Panel>
            <Empty text="خلّينا نضيف أول قطعة" />
          </Panel>
        )
      ) : (
        <Panel>
          <Table
            name="الأصناف"
            data={stock.filter((v) => products.some((p) => p.id === v.product_id))}
            columns={[
              { key: 'sku', label: 'SKU' },
              { key: 'name', label: 'القطعة' },
              { key: 'color', label: 'اللون' },
              { key: 'sale_price', label: 'السعر', render: (r) => money(r.sale_price) },
              { key: 'available', label: 'المتاح' },
              {
                key: 'purchase_price',
                label: 'سعر الشراء',
                render: (r) => money(r.purchase_price ?? r.default_cost),
              },
              {
                key: 'unit_profit',
                label: 'ربح القطعة',
                render: (r) => money(r.sale_price - (r.purchase_price ?? r.default_cost)),
              },
            ]}
            actions={(r) => (
              <button
                className="text-button"
                onClick={() => actions.edit('products', byId(data, 'products', r.product_id))}
              >
                تعديل
              </button>
            )}
          />
        </Panel>
      )}
    </>
  );
}
export function Inventory({ data, actions }: { data: Data; actions: Actions }) {
  const [tab, setTab] = useState('stock');
  const stock = inventory(data);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">كل قطعة محسوبة</div>
          <h1>المخزون</h1>
          <p>تابع المتاح والمحجوز وكل حركة دخلت أو طلعت.</p>
        </div>
        <div className="button-group">
          {data.profile?.role === 'owner' && (
            <button
              className="secondary"
              onClick={() =>
                actions.form('تسوية المخزون', 'adjust_stock', [
                  {
                    key: 'variant_id',
                    label: 'الصنف',
                    required: true,
                    options: stock.map((v) => ({ value: v.id, label: v.sku + ' · ' + v.name })),
                  },
                  {
                    key: 'quantity',
                    label: 'التغيير (+ إضافة / - تالف)',
                    type: 'text',
                    required: true,
                  },
                  { key: 'reason', label: 'سبب التسوية', type: 'textarea', required: true },
                ])
              }
            >
              <SlidersHorizontal size={18} />
              تسوية
            </button>
          )}
          <button className="primary" onClick={actions.receipt}>
            <Plus size={18} />
            استلام بضاعة
          </button>
        </div>
      </div>
      <div className="kpi-grid">
        <div className="kpi">
          <span>الكمية الفعلية</span>
          <strong>{sum(stock, (v) => v.on_hand)}</strong>
          <small>داخل المخزون</small>
        </div>
        <div className="kpi">
          <span>المحجوز للطلبات</span>
          <strong>{sum(stock, (v) => v.reserved)}</strong>
          <small>طلبات مؤكدة ولم تُشحن</small>
        </div>
        <div className="kpi">
          <span>المتاح للبيع</span>
          <strong>{sum(stock, (v) => v.available)}</strong>
          <small>جاهز للطلب</small>
        </div>
        <div className="kpi">
          <span>بحاجة لإعادة طلب</span>
          <strong>{stock.filter((v) => v.available <= v.reorder_level).length}</strong>
          <small>عند الحد أو أقل</small>
        </div>
      </div>
      <div className="tabs section-tabs">
        {[
          ['stock', 'نظرة على المخزون'],
          ['receipts', 'سندات الاستلام'],
          ['movements', 'سجل الحركات'],
          ['suppliers', 'الموردون'],
        ].map(([k, n]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
            {n}
          </button>
        ))}
      </div>
      <Panel>
        {tab === 'stock' ? (
          <Table
            data={stock}
            name="المخزون"
            columns={[
              { key: 'sku', label: 'SKU' },
              { key: 'name', label: 'القطعة' },
              { key: 'color', label: 'اللون' },
              { key: 'on_hand', label: 'فعلي' },
              { key: 'reserved', label: 'محجوز' },
              {
                key: 'available',
                label: 'متاح',
                render: (r) => (
                  <span className={r.available <= r.reorder_level ? 'stock-low' : 'stock-ok'}>
                    {r.available}
                  </span>
                ),
              },
              { key: 'value', label: 'القيمة', render: (r) => money(r.value) },
            ]}
          />
        ) : tab === 'receipts' ? (
          <Table
            data={rows(data, 'stock_receipts')}
            name="الاستلام"
            columns={[
              { key: 'reference_number', label: 'المرجع' },
              {
                key: 'supplier_id',
                label: 'المورد',
                render: (r) => byId(data, 'suppliers', r.supplier_id)?.name || '—',
              },
              { key: 'received_at', label: 'التاريخ', render: (r) => date(r.received_at) },
              {
                key: 'total',
                label: 'القيمة',
                render: (r) =>
                  money(
                    sum(
                      rows(data, 'stock_receipt_items').filter((i) => i.receipt_id === r.id),
                      (i) => i.quantity * i.unit_cost,
                    ),
                  ),
              },
              { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
            ]}
          />
        ) : tab === 'movements' ? (
          <Table
            data={[...rows(data, 'stock_movements')].reverse()}
            name="حركات المخزون"
            columns={[
              {
                key: 'variant_id',
                label: 'الصنف',
                render: (r) => byId(data, 'product_variants', r.variant_id)?.sku,
              },
              { key: 'movement_type', label: 'الحركة', render: (r) => statuses[r.movement_type] },
              { key: 'quantity_change', label: 'الكمية' },
              { key: 'unit_cost', label: 'تكلفة الوحدة', render: (r) => money(r.unit_cost) },
              { key: 'reason', label: 'السبب' },
              { key: 'created_at', label: 'التاريخ', render: (r) => date(r.created_at) },
            ]}
          />
        ) : (
          <>
            <div className="table-toolbar">
              <button className="primary compact" onClick={() => actions.edit('suppliers')}>
                <Plus size={16} />
                مورد جديد
              </button>
            </div>
            <Table
              data={rows(data, 'suppliers')}
              columns={[
                { key: 'name', label: 'المورد' },
                { key: 'phone', label: 'الهاتف' },
                { key: 'notes', label: 'ملاحظات' },
              ]}
              actions={(r) => (
                <button className="text-button" onClick={() => actions.edit('suppliers', r)}>
                  تعديل
                </button>
              )}
            />
          </>
        )}
      </Panel>
    </>
  );
}
export function Customers({ data, actions }: { data: Data; actions: Actions }) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">علاقات بتكبر معنا</div>
          <h1>الزبائن</h1>
          <p>تفاصيل التواصل وحكاية كل زبون مع صَدَف.</p>
        </div>
        <button className="primary" onClick={() => actions.edit('customers')}>
          <Plus size={18} />
          زبون جديد
        </button>
      </div>
      <Panel>
        <Table
          data={rows(data, 'customers').map((c) => ({
            ...c,
            count: rows(data, 'orders').filter((o) => o.customer_id === c.id).length,
          }))}
          name="الزبائن"
          columns={[
            { key: 'name', label: 'الاسم' },
            {
              key: 'phone',
              label: 'الهاتف الأول',
              render: (r) => <span dir="ltr">{r.phone}</span>,
            },
            {
              key: 'phone_secondary',
              label: 'الهاتف الثاني',
              render: (r) => <span dir="ltr">{r.phone_secondary || '—'}</span>,
            },
            { key: 'city', label: 'المدينة' },
            { key: 'address', label: 'العنوان' },
            { key: 'count', label: 'الطلبات' },
          ]}
          actions={(r) => (
            <button className="text-button" onClick={() => actions.edit('customers', r)}>
              تعديل
            </button>
          )}
        />
      </Panel>
    </>
  );
}
export function Settings({ data, actions }: { data: Data; actions: Actions }) {
  const tables = [
    ['categories', 'فئات المنتجات'],
    ['sizes', 'المقاسات'],
    ['expense_categories', 'فئات المصاريف'],
    ['cash_accounts', 'الحسابات النقدية'],
    ['ad_campaigns', 'الحملات'],
    ['users', 'المستخدمون'],
    ['audit_logs', 'سجل التدقيق'],
  ];
  const [tab, setTab] = useState('categories');
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">على قياس متجرك</div>
          <h1>الإعدادات</h1>
          <p>الفئات والحسابات والصلاحيات، كلها بمكان واحد.</p>
        </div>
        {tab !== 'audit_logs' && tab !== 'users' && (
          <button className="primary" onClick={() => actions.edit(tab)}>
            <Plus size={18} />
            إضافة جديد
          </button>
        )}
      </div>
      <div className="settings-layout">
        <div className="settings-nav">
          {tables.map(([t, n]) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {n}
            </button>
          ))}
        </div>
        <Panel title={tables.find((t) => t[0] === tab)?.[1]}>
          {tab === 'users' && (
            <p className="info-box">
              أنشئ حساب الدخول أولًا من Supabase Authentication، ثم أضفه هنا باستخدام معرّف المستخدم
              UUID. الموظف يدير الطلبات والمخزون، والمالك يستطيع الوصول للمالية.
            </p>
          )}
          {tab === 'users' && (
            <button
              className="secondary compact"
              onClick={() =>
                actions.form(
                  'ربط مستخدم',
                  'save',
                  [
                    { key: 'id', label: 'معرّف مستخدم Authentication (UUID)', required: true },
                    { key: 'name', label: 'الاسم', required: true },
                    {
                      key: 'role',
                      label: 'الصلاحية',
                      required: true,
                      options: [
                        { value: 'staff', label: 'موظف' },
                        { value: 'owner', label: 'مالك' },
                      ],
                    },
                  ],
                  { table: 'users' },
                )
              }
            >
              ربط حساب دخول
            </button>
          )}
          <Table
            data={[...rows(data, tab)].reverse()}
            name={tables.find((t) => t[0] === tab)?.[1]}
            columns={
              tab === 'audit_logs'
                ? [
                    { key: 'entity_type', label: 'الجدول' },
                    { key: 'action', label: 'العملية' },
                    {
                      key: 'user_id',
                      label: 'المستخدم',
                      render: (r) => byId(data, 'users', r.user_id)?.name,
                    },
                    { key: 'created_at', label: 'التاريخ', render: (r) => date(r.created_at) },
                    {
                      key: 'changes',
                      label: 'تفاصيل',
                      render: (r) => (
                        <details>
                          <summary>عرض التغيير</summary>
                          <pre className="audit-detail" dir="ltr">
                            {JSON.stringify(
                              { before: r.before_data, after: r.after_data },
                              null,
                              2,
                            )}
                          </pre>
                        </details>
                      ),
                    },
                  ]
                : [
                    { key: 'name', label: 'الاسم' },
                    ...(tab === 'users'
                      ? [
                          {
                            key: 'role',
                            label: 'الصلاحية',
                            render: (r: Row) => <Badge value={r.role} />,
                          },
                        ]
                      : []),
                    ...(tab === 'colors' ? [{ key: 'hex_code', label: 'كود اللون' }] : []),
                    ...(tab === 'ad_campaigns'
                      ? [
                          { key: 'platform', label: 'المنصة' },
                          {
                            key: 'budget',
                            label: 'الميزانية',
                            render: (r: Row) => money(r.budget),
                          },
                        ]
                      : []),
                  ]
            }
            actions={
              tab === 'audit_logs'
                ? undefined
                : (r) => (
                    <button className="text-button" onClick={() => actions.edit(tab, r)}>
                      تعديل
                    </button>
                  )
            }
          />
        </Panel>
      </div>
    </>
  );
}
