import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X, Search, Download, Package, LoaderCircle } from 'lucide-react';
import type { Field, Row } from '../lib/types';
import { csv, statuses } from '../lib/metrics';
export function Badge({ value }: { value: string }) {
  return <span className={'badge ' + value}>{statuses[value] || value}</span>;
}
export function Empty({ text = 'لا توجد سجلات بعد' }: { text?: string }) {
  return (
    <div className="empty">
      <Package size={32} />
      <h3>{text}</h3>
      <p>ابدأ بإضافة أول سجل، ورح تلاقيه هون.</p>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? 'modal wide' : 'modal'}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-button" aria-label="إغلاق" onClick={onClose}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Fields({
  fields,
  values,
  setValues,
}: {
  fields: Field[];
  values: Record<string, any>;
  setValues: (v: Record<string, any>) => void;
}) {
  return (
    <div className="form-grid">
      {fields.map((f) => (
        <label key={f.key} className={f.type === 'textarea' ? 'full' : ''}>
          <span>
            {f.label}
            {f.required && <b className="required"> *</b>}
          </span>
          {f.options ? (
            <select
              required={f.required}
              value={values[f.key] ?? ''}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            >
              <option value="">اختر...</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === 'textarea' ? (
            <textarea
              required={f.required}
              value={values[f.key] ?? ''}
              maxLength={4000}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            />
          ) : f.type === 'file' ? (
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => setValues({ ...values, [f.key]: e.target.files?.[0] })}
            />
          ) : f.type === 'checkbox' ? (
            <input
              type="checkbox"
              checked={values[f.key] ?? true}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.checked })}
            />
          ) : (
            <input
              lang={f.type === 'date' ? 'en-GB' : undefined}
              type={f.type || 'text'}
              required={f.required}
              value={values[f.key] ?? ''}
              min={f.type === 'number' ? 0 : undefined}
              step={f.type === 'number' ? '0.01' : undefined}
              maxLength={500}
              onChange={(e) =>
                setValues({
                  ...values,
                  [f.key]:
                    f.type === 'number'
                      ? e.target.value === ''
                        ? ''
                        : Number(e.target.value)
                      : e.target.value,
                })
              }
            />
          )}
        </label>
      ))}
    </div>
  );
}
export function FormModal({
  title,
  fields,
  initial = {},
  onSave,
  onClose,
  children,
}: {
  title: string;
  fields: Field[];
  initial?: Record<string, any>;
  onSave: (v: Record<string, any>) => Promise<void>;
  onClose: () => void;
  children?: ReactNode;
}) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await onSave(values);
            onClose();
          } catch (e: any) {
            setError(e.message || 'تعذّر الحفظ');
          } finally {
            setBusy(false);
          }
        }}
      >
        <Fields fields={fields} values={values} setValues={setValues} />
        {children}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="primary" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={18} /> : null}حفظ البيانات
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </form>
    </Modal>
  );
}
export type Column = {
  label: string;
  key: string;
  render?: (r: Row) => ReactNode;
  export?: (r: Row) => unknown;
};
export function Table({
  data,
  columns,
  actions,
  name = 'السجلات',
  search = true,
}: {
  data: Row[];
  columns: Column[];
  actions?: (r: Row) => ReactNode;
  name?: string;
  search?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const filtered = data.filter((r) =>
    columns.some((c) =>
      String(c.export ? c.export(r) : (r[c.key] ?? ''))
        .toLowerCase()
        .includes(query.toLowerCase()),
    ),
  );
  const paged = filtered.slice(page * 12, (page + 1) * 12);
  useEffect(() => setPage(0), [query, data.length]);
  return (
    <>
      <div className="table-toolbar">
        {search && (
          <label className="search">
            <Search size={18} />
            <input
              aria-label={'بحث في ' + name}
              placeholder={'بحث في ' + name + '...'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <span className="muted">{filtered.length} سجل</span>
        <button
          className="secondary compact"
          onClick={() =>
            csv(
              name,
              columns.map((c) => c.label),
              filtered.map((r) => columns.map((c) => (c.export ? c.export(r) : r[c.key]))),
            )
          }
        >
          <Download size={16} />
          تصدير CSV
        </button>
      </div>
      {!filtered.length ? (
        <Empty />
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key}>{c.label}</th>
                ))}
                {actions && <th>الإجراءات</th>}
              </tr>
            </thead>
            <tbody>
              {paged.map((r) => (
                <tr key={r.id}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(r) : String(r[c.key] ?? '—')}</td>
                  ))}
                  {actions && (
                    <td>
                      <div className="row-actions">{actions(r)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {filtered.length > 12 && (
        <div className="pagination">
          <button
            className="secondary compact"
            disabled={!page}
            onClick={() => setPage((p) => p - 1)}
          >
            السابق
          </button>
          <span>
            {page + 1} / {Math.ceil(filtered.length / 12)}
          </span>
          <button
            className="secondary compact"
            disabled={(page + 1) * 12 >= filtered.length}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </button>
        </div>
      )}
    </>
  );
}
export function Panel({
  title,
  subtitle,
  action,
  children,
  className = '',
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'panel ' + className}>
      {title && (
        <div className="panel-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function ProductArt({
  color = '#ad8d74',
  small = false,
}: {
  color?: string;
  small?: boolean;
}) {
  return (
    <div className={small ? 'product-art small' : 'product-art'}>
      <svg viewBox="0 0 120 110" aria-hidden="true">
        <path d="M40 40V30C40 6 80 6 80 30V40" fill="none" stroke={color} strokeWidth="6" />
        <path d="M23 37Q60 30 97 37L104 91Q60 105 16 91Z" fill={color} />
        <path d="M25 41Q60 75 95 41" fill="none" stroke="#ffffff77" strokeWidth="2" />
        <rect x="55" y="58" width="10" height="9" rx="2" fill="#d3b779" />
      </svg>
    </div>
  );
}
