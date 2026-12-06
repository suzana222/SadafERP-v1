import { Attachment } from '../components/PrivateImage';
import { useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import type { Data, Field } from '../lib/types';
import type { Actions } from './Operations';
import { rows, byId, sum, money, date, statuses, balance, today, localDay } from '../lib/metrics';
import { Panel, Table, Badge } from '../components/ui';
import { options, enums } from '../lib/forms';
export function Finance({ data, actions }: { data: Data; actions: Actions }) {
  const [tab, setTab] = useState('payments');
  const [from, setFrom] = useState(today().slice(0, 7) + '-01');
  const [to, setTo] = useState(today());
  const accountField: Field = {
    key: 'account_id',
    label: 'الحساب النقدي',
    required: true,
    options: options(data, 'cash_accounts'),
  };
  const payment = () =>
    actions.form(
      'تسجيل دفعة',
      'payment',
      [
        {
          key: 'order_id',
          label: 'الطلب',
          required: true,
          options: options(data, 'orders', 'order_number'),
        },
        {
          key: 'direction',
          label: 'نوع الدفعة',
          required: true,
          options: enums(['collection', 'refund']),
        },
        {
          key: 'return_id',
          label: 'المرتجع (عند رد مبلغ)',
          options: rows(data, 'order_returns').map((r) => ({
            value: r.id,
            label:
              (byId(data, 'orders', byId(data, 'order_items', r.order_item_id)?.order_id)
                ?.order_number || '') +
              ' · ' +
              money(r.refund_amount),
          })),
        },
        { key: 'amount', label: 'المبلغ ₪', type: 'number', required: true },
        {
          key: 'method',
          label: 'الطريقة',
          required: true,
          options: enums(['cash', 'bank', 'cod', 'other']),
        },
        { key: 'reference', label: 'المرجع' },
      ],
      { direction: 'collection', method: 'cod' },
    );
  const expense = () =>
    actions.form(
      'مصروف جديد',
      'expense',
      [
        { key: 'description', label: 'وصف المصروف', required: true },
        { key: 'receipt_file', label: 'مرفق الإيصال (حتى 5MB)', type: 'file' },
        {
          key: 'category_id',
          label: 'الفئة',
          options: options(data, 'expense_categories'),
          required: true,
        },
        { key: 'amount', label: 'المبلغ ₪', type: 'number', required: true },
        { key: 'expense_date', label: 'التاريخ', type: 'date', required: true },
        {
          key: 'order_id',
          label: 'طلب مرتبط (اختياري)',
          options: options(data, 'orders', 'order_number'),
        },
        {
          key: 'campaign_id',
          label: 'حملة مرتبطة (اختياري)',
          options: options(data, 'ad_campaigns'),
        },
      ],
      { expense_date: today() },
    );
  const ledger = (kind: string, source_id?: string) =>
    actions.form(
      statuses[kind] || 'قيد نقدي',
      'ledger',
      [
        accountField,
        ...(kind === 'transfer'
          ? [
              {
                key: 'to_account_id',
                label: 'الحساب المستلم',
                required: true,
                options: options(data, 'cash_accounts'),
              },
            ]
          : []),
        { key: 'amount', label: 'المبلغ ₪', required: true, type: 'number' },
        { key: 'notes', label: 'ملاحظات', type: 'textarea' },
      ],
      { kind, source_id },
    );
  const inside = (s: string) => localDay(s) >= from && localDay(s) <= to;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">حسابات واضحة، قرارات أهدى</div>
          <h1>المالية</h1>
          <p>افصلي بين ربح المتجر والنقد الموجود فعلًا.</p>
        </div>
        <div className="button-group">
          <button className="secondary" onClick={expense}>
            مصروف جديد
          </button>
          <button className="primary" onClick={payment}>
            <Plus size={18} />
            تسجيل دفعة
          </button>
        </div>
      </div>
      <div className="account-grid">
        {rows(data, 'cash_accounts').map((a) => (
          <div className="account-card" key={a.id}>
            <Wallet size={22} />
            <span>{a.name}</span>
            <strong>
              {money(
                sum(
                  rows(data, 'financial_transactions').filter((t) => t.account_id === a.id),
                  (t) => (t.direction === 'in' ? t.amount : -t.amount),
                ),
              )}
            </strong>
          </div>
        ))}
      </div>
      <div className="section-bar">
        <div className="tabs">
          {[
            ['payments', 'التحصيل والدفعات'],
            ['expenses', 'المصاريف'],
            ['ledger', 'دفتر النقد'],
            ['suppliers', 'دفعات الموردين'],
            ['outstanding', 'المبالغ المستحقة'],
          ].map(([k, n]) => (
            <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
              {n}
            </button>
          ))}
        </div>
        <div className="date-filter">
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
      </div>
      {tab === 'ledger' && (
        <div className="button-group ledger-buttons">
          {['capital', 'withdrawal', 'transfer'].map((k) => (
            <button key={k} className="secondary compact" onClick={() => ledger(k)}>
              {statuses[k]}
            </button>
          ))}
        </div>
      )}
      <Panel>
        {tab === 'payments' ? (
          <Table
            data={rows(data, 'payments').filter((p) => inside(p.created_at || p.settled_at))}
            name="الدفعات"
            columns={[
              {
                key: 'order_id',
                label: 'الطلب',
                render: (r) => byId(data, 'orders', r.order_id)?.order_number,
              },
              { key: 'direction', label: 'النوع', render: (r) => statuses[r.direction] },
              { key: 'amount', label: 'المبلغ', render: (r) => money(r.amount) },
              { key: 'method', label: 'الطريقة', render: (r) => statuses[r.method] },
              { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
            ]}
            actions={(r) =>
              r.status === 'pending' && (
                <>
                  <button
                    className="text-button"
                    onClick={() =>
                      actions.form('تأكيد التحصيل الفعلي', 'settle_payment', [accountField], {
                        id: r.id,
                      })
                    }
                  >
                    تسوية الدفعة
                  </button>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (confirm('إلغاء الدفعة المعلقة؟'))
                        actions.act('void_payment', { id: r.id });
                    }}
                  >
                    إلغاء
                  </button>
                </>
              )
            }
          />
        ) : tab === 'expenses' ? (
          <Table
            data={rows(data, 'expenses').filter((e) => inside(e.expense_date))}
            name="المصاريف"
            columns={[
              { key: 'description', label: 'المصروف' },
              {
                key: 'category_id',
                label: 'الفئة',
                render: (r) => byId(data, 'expense_categories', r.category_id)?.name,
              },
              { key: 'amount', label: 'المبلغ', render: (r) => money(r.amount) },
              { key: 'expense_date', label: 'التاريخ', render: (r) => date(r.expense_date) },
              {
                key: 'receipt_path',
                label: 'المرفق',
                render: (r) => (r.receipt_path ? <Attachment path={r.receipt_path} /> : '—'),
              },
              { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
            ]}
            actions={(r) =>
              r.status === 'posted' && (
                <>
                  <button className="text-button" onClick={() => ledger('expense', r.id)}>
                    دفع قسط
                  </button>
                  <button
                    className="text-button"
                    onClick={() => {
                      if (confirm('إلغاء المصروف؟ يجب عكس دفعاته أولًا.'))
                        actions.act('void_expense', { id: r.id });
                    }}
                  >
                    إلغاء
                  </button>
                </>
              )
            }
          />
        ) : tab === 'ledger' ? (
          <Table
            data={[...rows(data, 'financial_transactions')]
              .filter((t) => inside(t.occurred_at))
              .reverse()}
            name="دفتر النقد"
            columns={[
              {
                key: 'account_id',
                label: 'الحساب',
                render: (r) => byId(data, 'cash_accounts', r.account_id)?.name,
              },
              { key: 'kind', label: 'النوع', render: (r) => statuses[r.kind] },
              {
                key: 'direction',
                label: 'الاتجاه',
                render: (r) => (
                  <span className={r.direction === 'in' ? 'stock-ok' : 'stock-low'}>
                    {r.direction === 'in' ? 'داخل' : 'خارج'}
                  </span>
                ),
              },
              { key: 'amount', label: 'المبلغ', render: (r) => money(r.amount) },
              { key: 'occurred_at', label: 'التاريخ', render: (r) => date(r.occurred_at) },
              { key: 'notes', label: 'ملاحظات' },
            ]}
            actions={(r) =>
              !['customer_payment', 'refund', 'reversal'].includes(r.kind) &&
              !rows(data, 'financial_transactions').some(
                (t) => t.event_key === 'reversal:' + r.id,
              ) && (
                <button
                  className="text-button"
                  onClick={() =>
                    actions.form(
                      'عكس قيد نقدي',
                      'reverse_ledger',
                      [{ key: 'reason', label: 'سبب التصحيح', required: true, type: 'textarea' }],
                      { id: r.id },
                    )
                  }
                >
                  عكس القيد
                </button>
              )
            }
          />
        ) : tab === 'suppliers' ? (
          <Table
            data={rows(data, 'stock_receipts')
              .filter((r) => r.status === 'posted')
              .map((r) => ({
                ...r,
                total: sum(
                  rows(data, 'stock_receipt_items').filter((i) => i.receipt_id === r.id),
                  (i) => i.quantity * i.unit_cost,
                ),
                paid: sum(
                  rows(data, 'financial_transactions').filter((t) => t.receipt_id === r.id),
                  (t) => (t.direction === 'out' ? t.amount : -t.amount),
                ),
              }))}
            name="دفعات الموردين"
            columns={[
              { key: 'reference_number', label: 'سند الاستلام' },
              {
                key: 'supplier_id',
                label: 'المورد',
                render: (r) => byId(data, 'suppliers', r.supplier_id)?.name || '—',
              },
              { key: 'total', label: 'القيمة', render: (r) => money(r.total) },
              { key: 'paid', label: 'المدفوع', render: (r) => money(r.paid) },
              { key: 'balance', label: 'المتبقي', render: (r) => money(r.total - r.paid) },
            ]}
            actions={(r) => (
              <button className="text-button" onClick={() => ledger('supplier_payment', r.id)}>
                دفعة للمورد
              </button>
            )}
          />
        ) : (
          <Table
            data={rows(data, 'orders')
              .filter((o) => !['draft', 'cancelled'].includes(o.status))
              .map((o) => ({ ...o, balance: balance(data, o) }))
              .filter((o) => o.balance !== 0)}
            name="المبالغ المستحقة"
            columns={[
              { key: 'order_number', label: 'الطلب' },
              {
                key: 'customer_id',
                label: 'الزبون',
                render: (r) => byId(data, 'customers', r.customer_id)?.name,
              },
              { key: 'status', label: 'الحالة', render: (r) => <Badge value={r.status} /> },
              {
                key: 'balance',
                label: 'المتبقي (+ تحصيل / - رد)',
                render: (r) => money(r.balance),
              },
            ]}
          />
        )}
      </Panel>
      <p className="footnote">
        الدفعات المعلّقة لا تُعتبر نقدًا. دفعات الموردين لا تُحتسب ضمن المصاريف التشغيلية. التحويلات
        الداخلية لا تزيد التدفق النقدي الموحّد.
      </p>
    </>
  );
}
