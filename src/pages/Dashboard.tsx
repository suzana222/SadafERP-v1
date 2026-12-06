import { lazy, Suspense } from 'react';
import {
  Banknote,
  ShoppingBag,
  TrendingUp,
  Wallet,
  Package,
  Truck,
  Plus,
  ArrowUpRight,
  AlertTriangle,
  CalendarDays,
  Coins,
} from 'lucide-react';
import type { Data, Page, Row } from '../lib/types';
import {
  money,
  num,
  metrics,
  inventory,
  rows,
  byId,
  orderTotal,
  date,
  sum,
  lineNet,
  localDay,
  returnRecognition,
  statuses,
} from '../lib/metrics';
import { Panel, Table, Badge, ProductArt, Empty } from '../components/ui';
const BrandMotion = lazy(() =>
  import('../components/BrandMotion').then((m) => ({ default: m.BrandMotion })),
);
type Props = {
  data: Data;
  from: string;
  to: string;
  setFrom: (s: string) => void;
  setTo: (s: string) => void;
  navigate: (p: Page) => void;
  newOrder: () => void;
  reports?: boolean;
};
export function DateFilter({
  from,
  to,
  setFrom,
  setTo,
}: Pick<Props, 'from' | 'to' | 'setFrom' | 'setTo'>) {
  return (
    <div className="date-filter">
      <CalendarDays size={17} />
      <input
        aria-label="من تاريخ"
        type="date"
        lang="en-GB"
        value={from}
        max={to}
        onChange={(e) => setFrom(e.target.value)}
      />
      <span>إلى</span>
      <input
        aria-label="إلى تاريخ"
        type="date"
        lang="en-GB"
        value={to}
        min={from}
        onChange={(e) => setTo(e.target.value)}
      />
    </div>
  );
}
export function Dashboard({
  data,
  from,
  to,
  setFrom,
  setTo,
  navigate,
  newOrder,
  reports = false,
}: Props) {
  const m = metrics(data, from, to);
  const stock = inventory(data);
  const low = stock.filter((v) => v.available <= v.reorder_level && v.is_active);
  const owner = data.profile?.role === 'owner';
  const recent = [...rows(data, 'orders')]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 5);
  const chart = Array.from({ length: 12 }, (_, i) => {
    const end = new Date(to + 'T12:00:00');
    end.setDate(end.getDate() - (11 - i));
    const day = end.toISOString().slice(0, 10);
    return { day, ...metrics(data, day, day) };
  });
  const max = Math.max(100, ...chart.map((x) => Math.max(x.revenue, Math.abs(x.profit))));
  const points = (key: 'revenue' | 'profit') =>
    chart.map((x, i) => [40 + i * 54, 185 - (x[key] / max) * 130]);
  const path = (key: 'revenue' | 'profit') =>
    points(key)
      .map((p, i) => (i ? 'L' : 'M') + p.join(','))
      .join(' ');
  const best = stock
    .map((v) => ({
      ...v,
      sold:
        sum(
          rows(data, 'order_items').filter(
            (i) => i.variant_id === v.id && byId(data, 'orders', i.order_id)?.delivered_at,
          ),
          (i) => i.quantity,
        ) -
        sum(
          rows(data, 'order_returns').filter(
            (r) =>
              ['received', 'completed'].includes(r.status) &&
              byId(data, 'order_items', r.order_item_id)?.variant_id === v.id,
          ),
          (r) => r.quantity,
        ),
    }))
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 4);
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">{reports ? 'تقارير صَدَف' : 'مساحتك لإدارة صَدَف'}</div>
          <h1>
            {reports
              ? 'كل رقم، وراه حكاية'
              : 'أهلًا ' + (data.profile?.name || 'فيك') + '، يومك جميل'}
          </h1>
          <p>
            {reports
              ? 'صورة أوضح لأداء متجرك، من المبيعات للمصاريف.'
              : 'كل تفاصيل متجرك، بلمحة واحدة.'}
          </p>
        </div>
        <button className="primary" onClick={newOrder}>
          <Plus size={18} />
          طلب جديد
        </button>
      </div>
      {!reports && (
        <section className="welcome-banner">
          <div>
            <span className="tiny-label">SADAF · BUSINESS SPACE</span>
            <h2>
              تفاصيل صغيرة.
              <br />
              حكاية نجاح كبيرة.
            </h2>
            <p>رتّب طلباتك، تابع قطعك، وخلي كل تفصيلة بمكانها.</p>
            <button className="banner-link" onClick={() => navigate('orders')}>
              متابعة الطلبات <ShoppingBag size={16} />
            </button>
          </div>
          <Suspense fallback={<div className="brand-motion" />}>
            <BrandMotion />
          </Suspense>
          <div className="banner-note">تفصيلة بتلبقلك</div>
        </section>
      )}
      <div className="section-bar">
        <div>
          <h2>{reports ? 'الأداء المالي' : 'نظرة على أداء المتجر'}</h2>
          <p>الأرباح على أساس التسليم · النقد على أساس التحصيل</p>
        </div>
        <DateFilter {...{ from, to, setFrom, setTo }} />
      </div>
      <div className="kpi-grid">
        {(owner
          ? [
              {
                label: 'صافي المبيعات',
                value: money(m.revenue),
                icon: ShoppingBag,
                note: m.delivered + ' طلب مسلّم',
                accent: true,
              },
              {
                label: 'صافي الربح التشغيلي',
                value: money(m.profit),
                icon: TrendingUp,
                note: 'بعد التكلفة والمصاريف',
              },
              {
                label: 'الرصيد النقدي',
                value: money(m.cash),
                icon: Wallet,
                note: 'إجمالي أرصدة الحسابات',
              },
              {
                label: 'قيمة المخزون',
                value: money(m.stockValue),
                icon: Package,
                note: sum(stock, (v) => v.on_hand) + ' قطعة بالمخزون',
              },
            ]
          : [
              {
                label: 'إجمالي الطلبات',
                value: num(rows(data, 'orders').length),
                icon: ShoppingBag,
                note: 'جميع الطلبات',
              },
              {
                label: 'قيد التوصيل',
                value: num(rows(data, 'orders').filter((o) => o.status === 'shipped').length),
                icon: Truck,
                note: 'طلبات بانتظار التسليم',
              },
              {
                label: 'قطع متاحة',
                value: num(sum(stock, (v) => v.available)),
                icon: Package,
                note: 'بعد خصم المحجوز',
              },
              {
                label: 'تنبيهات المخزون',
                value: num(low.length),
                icon: AlertTriangle,
                note: 'أصناف تحتاج متابعة',
              },
            ]
        ).map((k, i) => (
          <div key={k.label} className={'kpi ' + (k.accent ? 'accent' : '')}>
            <div className="kpi-label">
              <span>{k.label}</span>
              <k.icon size={20} />
            </div>
            <strong dir="auto">{k.value}</strong>
            <small>{k.note}</small>
            <div className="kpi-line" style={{ width: 50 + i * 12 + '%' }} />
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <Panel
          title={owner ? 'المبيعات والأرباح' : 'حالة الطلبات'}
          subtitle={
            owner ? 'آخر 12 يومًا حتى نهاية الفترة المختارة' : 'رحلة القطعة من الطلب للتسليم'
          }
          action={
            owner ? (
              <div className="chart-legend">
                <span>
                  <i />
                  المبيعات
                </span>
                <span>
                  <i className="rose" />
                  الربح
                </span>
              </div>
            ) : undefined
          }
        >
          {owner ? (
            <div className="chart-wrap">
              <svg viewBox="0 0 680 245" role="img" aria-label="رسم المبيعات والأرباح لآخر 12 يومًا">
                <defs>
                  <linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#541D35" stopOpacity=".12" />
                    <stop offset="1" stopColor="#541D35" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3].map((i) => (
                  <g key={i}>
                    <path
                      d={'M40 ' + (55 + i * 43) + 'H635'}
                      stroke="#eee7e3"
                      strokeDasharray="4 5"
                    />
                    <text x="646" y={60 + i * 43} fill="#938881" fontSize="11">
                      {Math.round((max * (3 - i)) / 3)}
                    </text>
                  </g>
                ))}
                <path d={path('revenue') + ' L634,185 L40,185 Z'} fill="url(#chartArea)" />
                <path
                  d={path('revenue')}
                  stroke="#541D35"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d={path('profit')}
                  stroke="#C3949F"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  fill="none"
                />
                {chart
                  .filter((_, i) => i % 2 === 0)
                  .map((x, i) => (
                    <text
                      key={x.day}
                      x={40 + i * 108}
                      y="225"
                      textAnchor="middle"
                      fill="#8b7e78"
                      fontSize="12"
                    >
                      {x.day.slice(5)}
                    </text>
                  ))}
              </svg>
              <p className="chart-summary">
                {money(m.gross)} مجمل الربح <span>·</span> {money(m.expenseTotal)} مصاريف تشغيلية
              </p>
            </div>
          ) : (
            <div className="status-list">
              {['draft', 'confirmed', 'shipped', 'delivered'].map((s) => (
                <div key={s}>
                  <Badge value={s} />
                  <strong>{rows(data, 'orders').filter((o) => o.status === s).length}</strong>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="بحاجة لمتابعتك" subtitle="تفاصيل اليوم اللي بتفرق">
          <div className="attention-item">
            <div className="icon-tile warm">
              <Package size={22} />
            </div>
            <div>
              <b>المخزون المنخفض</b>
              <p>
                {low.length
                  ? low.length + ' أصناف وصلت لحد إعادة الطلب'
                  : 'كل الأصناف ضمن الحد المطلوب'}
              </p>
            </div>
            <button
              aria-label="عرض المخزون"
              className="icon-button"
              onClick={() => navigate('inventory')}
            >
              <ArrowUpRight size={18} />
            </button>
          </div>
          <div className="attention-item">
            <div className="icon-tile pink">
              <Truck size={22} />
            </div>
            <div>
              <b>طلبات بالطريق</b>
              <p>
                {rows(data, 'orders').filter((o) => o.status === 'shipped').length} طلب بانتظار
                التسليم
              </p>
            </div>
            <button
              aria-label="عرض الطلبات"
              className="icon-button"
              onClick={() => navigate('orders')}
            >
              <ArrowUpRight size={18} />
            </button>
          </div>
          {owner && (
            <div className="attention-item">
              <div className="icon-tile green">
                <Coins size={22} />
              </div>
              <div>
                <b>مبالغ بانتظار التحصيل</b>
                <p>{money(m.outstanding)}</p>
              </div>
              <button
                aria-label="عرض التحصيل"
                className="icon-button"
                onClick={() => navigate('finance')}
              >
                <ArrowUpRight size={18} />
              </button>
            </div>
          )}
          <div className="quiet-note">كل تفصيلة محسوبة، حتى تكون دايمًا بالصورة.</div>
        </Panel>
      </div>
      {!reports ? (
        <div className="dashboard-grid bottom">
          <Panel
            title="آخر الطلبات"
            subtitle="آخر حكايات صَدَف مع زبائنها"
            action={
              <button className="text-button" onClick={() => navigate('orders')}>
                كل الطلبات
              </button>
            }
          >
            <Table
              data={recent}
              search={false}
              name="الطلبات"
              columns={[
                {
                  key: 'order_number',
                  label: 'رقم الطلب',
                  render: (r) => <b className="code">{r.order_number}</b>,
                },
                {
                  key: 'customer_id',
                  label: 'الزبون',
                  render: (r) => byId(data, 'customers', r.customer_id)?.name || 'بدون زبون',
                },
                {
                  key: 'total',
                  label: 'المبلغ',
                  render: (r) => money(orderTotal(data, r)),
                  export: (r) => orderTotal(data, r),
                },
                { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
              ]}
            />
          </Panel>
          <Panel title="القطع الأكثر طلبًا" subtitle="قطع لاقت مكانها عند زبائنك">
            {best.some((v) => v.sold > 0) ? (
              best
                .filter((v) => v.sold > 0)
                .map((v) => (
                  <div className="bestseller" key={v.id}>
                    <ProductArt small color={v.hex} />
                    <div>
                      <b>{v.name}</b>
                      <p>
                        {v.color} · <span className="code">{v.sku}</span>
                      </p>
                    </div>
                    <span className="sold">
                      {v.sold}
                      <small>قطعة</small>
                    </span>
                  </div>
                ))
            ) : (
              <Empty text="المبيعات الأولى بتبدأ الحكاية" />
            )}
          </Panel>
        </div>
      ) : (
        <>
          <div className="kpi-grid secondary-kpis">
            {[
              { label: 'النقد الداخل', value: m.cashIn },
              { label: 'النقد الخارج', value: m.cashOut },
              { label: 'التحصيل المعلّق COD', value: m.pendingCod },
              { label: 'تكلفة البضاعة المباعة', value: m.cogs },
            ].map((x) => (
              <div className="kpi" key={x.label}>
                <span>{x.label}</span>
                <strong>{money(x.value)}</strong>
              </div>
            ))}
          </div>
          <ReportsTables data={data} from={from} to={to} />
        </>
      )}
    </>
  );
}
function ReportsTables({ data, from, to }: { data: Data; from: string; to: string }) {
  const m = metrics(data, from, to);
  const stock = inventory(data);
  const categories = rows(data, 'expense_categories').map((c) => ({
    ...c,
    amount: sum(
      m.expenses.filter((e) => e.category_id === c.id),
      (e) => e.amount,
    ),
  }));
  const products = stock.map((v) => {
    const lines = rows(data, 'order_items').filter(
      (i) =>
        i.variant_id === v.id &&
        (() => {
          const o = byId(data, 'orders', i.order_id);
          return (
            o?.delivered_at && localDay(o.delivered_at) >= from && localDay(o.delivered_at) <= to
          );
        })(),
    );
    const revenue = sum(lines, (i) => {
      const o = byId(data, 'orders', i.order_id)!;
      const net = sum(
        rows(data, 'order_items').filter((x) => x.order_id === o.id),
        lineNet,
      );
      return lineNet(i) * (net ? (net - o.discount_amount) / net : 1);
    });
    const returned = rows(data, 'order_returns').filter(
      (r) =>
        ['received', 'completed'].includes(r.status) &&
        localDay(returnRecognition(data, r)) >= from &&
        localDay(returnRecognition(data, r)) <= to &&
        byId(data, 'order_items', r.order_item_id)?.variant_id === v.id &&
        byId(data, 'orders', byId(data, 'order_items', r.order_item_id)?.order_id)?.delivered_at,
    );
    const sales = revenue - sum(returned, (r) => r.refund_amount);
    const cost =
      sum(lines, (i) => i.quantity * i.unit_cost_snapshot) -
      sum(
        returned.filter((r) => r.condition === 'resellable'),
        (r) => r.quantity * byId(data, 'order_items', r.order_item_id)!.unit_cost_snapshot,
      );
    return {
      ...v,
      sales,
      profit: sales - cost,
      sold: sum(lines, (i) => i.quantity) - sum(returned, (r) => r.quantity),
    };
  });
  const campaigns = rows(data, 'ad_campaigns').map((c) => {
    const orders = rows(data, 'orders').filter(
      (o) =>
        o.campaign_id === c.id &&
        localDay(o.delivered_at) >= from &&
        localDay(o.delivered_at) <= to,
    );
    const sales = sum(orders, (o) => orderTotal(data, o) - o.delivery_fee);
    const credits = sum(
      rows(data, 'order_returns').filter(
        (r) =>
          ['received', 'completed'].includes(r.status) &&
          localDay(returnRecognition(data, r)) >= from &&
          localDay(returnRecognition(data, r)) <= to &&
          byId(data, 'orders', byId(data, 'order_items', r.order_item_id)?.order_id)
            ?.campaign_id === c.id,
      ),
      (r) => r.refund_amount,
    );
    const spent = sum(
      m.expenses.filter((e) => e.campaign_id === c.id),
      (e) => e.amount,
    );
    return {
      ...c,
      sales: sales - credits,
      spent,
      roas: spent ? ((sales - credits) / spent).toFixed(2) + '×' : 'غير متاح',
    };
  });
  return (
    <div className="stack">
      <Panel
        title="ربحية المنتجات والألوان"
        subtitle="صافي قيمة القطع بعد الخصومات والمرتجعات، دون رسوم التوصيل"
      >
        <Table
          data={products}
          name="ربحية المنتجات"
          columns={[
            { key: 'name', label: 'المنتج' },
            { key: 'color', label: 'اللون' },
            { key: 'sold', label: 'الكمية' },
            { key: 'sales', label: 'صافي المبيعات', render: (r) => money(r.sales) },
            { key: 'profit', label: 'مجمل الربح', render: (r) => money(r.profit) },
          ]}
        />
      </Panel>
      <div className="two-columns">
        <Panel title="توزيع المصاريف">
          <Table
            data={categories}
            name="المصاريف"
            columns={[
              { key: 'name', label: 'الفئة' },
              { key: 'amount', label: 'الإجمالي', render: (r) => money(r.amount) },
            ]}
          />
        </Panel>
        <Panel title="المخزون بطيء الحركة">
          <Table
            data={stock
              .filter((v) => v.on_hand > 0)
              .sort((a, b) => (a.last_movement || '').localeCompare(b.last_movement || ''))}
            name="حركة المخزون"
            columns={[
              { key: 'name', label: 'القطعة' },
              { key: 'on_hand', label: 'الكمية' },
              { key: 'last_movement', label: 'آخر حركة', render: (r) => date(r.last_movement) },
            ]}
          />
        </Panel>
      </div>
      <Panel title="الحملات والعائد على الإنفاق">
        <Table
          data={campaigns}
          name="الحملات"
          columns={[
            { key: 'name', label: 'الحملة' },
            { key: 'sales', label: 'صافي مبيعات القطع', render: (r) => money(r.sales) },
            { key: 'spent', label: 'الإنفاق', render: (r) => money(r.spent) },
            { key: 'roas', label: 'ROAS' },
          ]}
        />
      </Panel>
      <div className="two-columns">
        {['status', 'source'].map((key) => (
          <Panel key={key} title={key === 'status' ? 'الطلبات حسب الحالة' : 'الطلبات حسب المصدر'}>
            <Table
              data={Object.entries(
                rows(data, 'orders').reduce((a: Record<string, number>, o) => {
                  if (localDay(o.created_at) >= from && localDay(o.created_at) <= to)
                    a[o[key]] = (a[o[key]] || 0) + 1;
                  return a;
                }, {}),
              ).map(([id, count]) => ({ id, name: statuses[id] || id, count }))}
              columns={[
                { key: 'name', label: 'التصنيف' },
                { key: 'count', label: 'العدد' },
              ]}
              name="توزيع الطلبات"
            />
          </Panel>
        ))}
      </div>
    </div>
  );
}
