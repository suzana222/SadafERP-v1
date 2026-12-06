import { ProductEditor } from './pages/ProductEditor';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Users,
  Wallet,
  ChartNoAxesCombined,
  Settings,
  Search,
  LogOut,
  Menu,
  X,
  Bell,
  RefreshCw,
  ShieldCheck,
  Eye,
  LoaderCircle,
  ChevronLeft,
  ImagePlus,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import type { Data, Page, Field, Row } from './lib/types';
import { supabase, configured, snapshot, command, upload } from './lib/supabase';
import { demoData } from './lib/demo';
import { today, rows, inventory, byId } from './lib/metrics';
import { entityFields, initialValues, titles } from './lib/forms';
import { Modal, FormModal } from './components/ui';
import { Dashboard } from './pages/Dashboard';
import {
  Catalog,
  Inventory,
  Customers,
  Settings as SettingsPage,
  type Actions,
} from './pages/Operations';
import { Orders, OrderEditor, ReceiptEditor, OrderDetail } from './pages/Orders';
import { Finance } from './pages/Finance';
const nav: { page: Page; label: string; icon: typeof Package; finance?: boolean }[] = [
  { page: 'dashboard', label: 'نظرة عامة', icon: LayoutDashboard },
  { page: 'orders', label: 'الطلبات', icon: ShoppingBag },
  { page: 'products', label: 'المنتجات', icon: Package },
  { page: 'inventory', label: 'المخزون', icon: LayoutDashboard },
  { page: 'customers', label: 'الزبائن', icon: Users },
  { page: 'finance', label: 'المالية', icon: Wallet, finance: true },
  { page: 'reports', label: 'التقارير', icon: ChartNoAxesCombined, finance: true },
  { page: 'settings', label: 'الإعدادات', icon: Settings, finance: true },
];
type DialogState =
  | { kind: 'entity'; table: string; row?: Row; defaults?: Record<string, any> }
  | { kind: 'form'; title: string; action: string; fields: Field[]; initial: Record<string, any> }
  | { kind: 'order'; row?: Row }
  | { kind: 'detail'; row: Row }
  | { kind: 'receipt' }
  | { kind: 'image'; row: Row }
  | null;
export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demo, setDemo] = useState(false);
  const [data, setData] = useState<Data>({});
  const [page, setPage] = useState<Page>('dashboard');
  const [mobile, setMobile] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState<DialogState>(null);
  const [from, setFrom] = useState(today().slice(0, 7) + '-01');
  const [to, setTo] = useState(today());
  const [globalSearch, setGlobalSearch] = useState('');
  const pendingKeys = useRef(new Map<string, string>());
  const requestVersion = useRef(0);
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  const reload = useCallback(async () => {
    const version = ++requestVersion.current;
    if (demo) {
      setData(demoData());
      setError('');
      return;
    }
    if (!session) {
      setData({});
      return;
    }
    setLoading(true);
    setError('');
    try {
      const value = await snapshot();
      if (version === requestVersion.current) setData(value);
    } catch (e: any) {
      if (version === requestVersion.current) setError(e.message || 'تعذر تحميل البيانات');
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [demo, session]);
  useEffect(() => {
    reload();
  }, [reload]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(''), 4500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const mutate = async (action: string, payload: any) => {
    if (demo) throw new Error('هذه معاينة للقراءة فقط. سجّل دخولك لإضافة بيانات حقيقية.');
    const cleaned = JSON.parse(JSON.stringify(payload));
    const fingerprint = JSON.stringify({ action, payload: cleaned });
    const requestId = pendingKeys.current.get(fingerprint) || crypto.randomUUID();
    pendingKeys.current.set(fingerprint, requestId);
    await command(action, cleaned, requestId);
    pendingKeys.current.delete(fingerprint);
    await reload();
    setToast('تم حفظ التغيير بنجاح');
  };
  const act = async (action: string, payload: any) => {
    try {
      await mutate(action, payload);
    } catch (e: any) {
      setToast(e.message || 'تعذرت العملية');
    }
  };
  const actions: Actions = {
    edit: (table, row, defaults) => setModal({ kind: 'entity', table, row, defaults }),
    form: (title, action, fields, initial = {}) =>
      setModal({ kind: 'form', title, action, fields, initial }),
    act,
    image: (row) => setModal({ kind: 'image', row }),
    receipt: () => setModal({ kind: 'receipt' }),
  };
  const navigate = (p: Page) => {
    setPage(p);
    setMobile(false);
    setGlobalSearch('');
    window.scrollTo(0, 0);
  };
  const owner = data.profile?.role === 'owner';
  const close = () => setModal(null);
  const logout = async () => {
    setModal(null);
    setData({});
    setDemo(false);
    setPage('dashboard');
    if (session) await supabase?.auth.signOut();
  };
  if (!authReady)
    return (
      <div className="loading-screen">
        <LoaderCircle className="spin" />
        لحظة، عم نجهّز مساحتك...
      </div>
    );
  if (!session && !demo)
    return (
      <Login
        onDemo={() => {
          setDemo(true);
          setData(demoData());
        }}
      />
    );
  return (
    <div className="app-shell">
      {mobile && <div className="sidebar-backdrop" onClick={() => setMobile(false)} />}
      <aside className={'sidebar ' + (mobile ? 'open' : '')}>
        <div className="sidebar-brand">
          <div className="logo-window">
            <img src="/sadaf-logo.png" alt="صَدَف" />
          </div>
          <span>مساحة إدارة المتجر</span>
        </div>
        <div className="nav-label">المتجر</div>
        <nav>
          {nav
            .filter((n) => !n.finance || owner)
            .map(({ page: p, label, icon: Icon }) => (
              <button key={p} className={page === p ? 'active' : ''} onClick={() => navigate(p)}>
                <Icon size={20} />
                <span>{label}</span>
                {p === 'orders' &&
                  rows(data, 'orders').filter((o) => o.status === 'confirmed').length > 0 && (
                    <small>
                      {rows(data, 'orders').filter((o) => o.status === 'confirmed').length}
                    </small>
                  )}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="brand-quote">
            تفصيلة بتلبقلك<span>SADAF · PALESTINE</span>
          </div>
          <div className="profile">
            <div className="avatar">{data.profile?.name?.[0] || 'ص'}</div>
            <div>
              <b>{data.profile?.name || 'صدف'}</b>
              <span>{owner ? 'مالك المتجر' : 'فريق صدف'}</span>
            </div>
            <button className="icon-button" aria-label="تسجيل الخروج" onClick={logout}>
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button menu-button"
              aria-label="فتح القائمة"
              onClick={() => setMobile(true)}
            >
              <Menu />
            </button>
            <span>مساحة العمل</span>
            <ChevronLeft size={14} />
            <b>{nav.find((n) => n.page === page)?.label}</b>
          </div>
          <div className="topbar-tools">
            <label className="global-search">
              <Search size={17} />
              <input
                placeholder="ابحث عن طلب أو منتج..."
                aria-label="بحث عام"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
              />
              <kbd>/</kbd>
            </label>
            <button
              className="icon-button"
              aria-label="تحديث البيانات"
              onClick={reload}
              disabled={loading}
            >
              <RefreshCw size={19} className={loading ? 'spin' : ''} />
            </button>
            <button
              className="notification icon-button"
              aria-label="تنبيهات المخزون"
              onClick={() => navigate('inventory')}
            >
              <Bell size={20} />
              {inventory(data).some((v) => v.available <= v.reorder_level) && <i />}
            </button>
            <div className="topbar-date">
              {new Intl.DateTimeFormat('ar-PS-u-ca-gregory-nu-latn', {
                calendar: 'gregory',
                numberingSystem: 'latn',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Hebron',
              }).format(new Date())}
            </div>
          </div>
        </header>
        {demo && (
          <div className="demo-strip">
            <Eye size={16} />
            <span>وضع المعاينة · بيانات تجريبية للعرض فقط، منفصلة عن قاعدة بياناتك</span>
            <button onClick={logout}>الدخول إلى متجري</button>
          </div>
        )}
        {globalSearch && (
          <div className="global-results">
            <h3>نتائج البحث</h3>
            {rows(data, 'orders')
              .filter((o) => o.order_number.toLowerCase().includes(globalSearch.toLowerCase()))
              .slice(0, 5)
              .map((o) => (
                <button
                  key={o.id}
                  onClick={() => {
                    setModal({ kind: 'detail', row: o });
                    setGlobalSearch('');
                  }}
                >
                  {o.order_number} · {byId(data, 'customers', o.customer_id)?.name}
                </button>
              ))}
            {rows(data, 'products')
              .filter((p) =>
                (p.name + p.product_code).toLowerCase().includes(globalSearch.toLowerCase()),
              )
              .slice(0, 5)
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    navigate('products');
                    actions.edit('products', p);
                  }}
                >
                  {p.name} · {p.product_code}
                </button>
              ))}
            <button onClick={() => setGlobalSearch('')}>إغلاق البحث</button>
          </div>
        )}
        <main>
          {error ? (
            <div className="connection-error">
              <ShieldCheck size={40} />
              <h1>تعذّر الوصول لبيانات المتجر</h1>
              <p>تأكد من تفعيل حسابك وصلاحياته، ثم أعد المحاولة.</p>
              <p className="error" dir="auto">
                {error}
              </p>
              <button className="primary" onClick={reload}>
                إعادة المحاولة
              </button>
            </div>
          ) : !data.profile ? (
            <div className="loading-screen">
              <LoaderCircle className="spin" />
              جاري تحميل البيانات...
            </div>
          ) : (
            <>
              {page === 'dashboard' && (
                <Dashboard
                  {...{ data, from, to, setFrom, setTo, navigate }}
                  newOrder={() => setModal({ kind: 'order' })}
                />
              )}{' '}
              {page === 'products' && <Catalog {...{ data, actions }} />}
              {page === 'inventory' && <Inventory {...{ data, actions }} />}
              {page === 'customers' && <Customers {...{ data, actions }} />}
              {page === 'orders' && (
                <Orders
                  {...{ data, actions }}
                  editOrder={(row) => setModal({ kind: 'order', row })}
                  openOrder={(row) => setModal({ kind: 'detail', row })}
                />
              )}{' '}
              {owner && page === 'finance' && <Finance {...{ data, actions }} />}
              {owner && page === 'reports' && (
                <Dashboard
                  reports
                  {...{ data, from, to, setFrom, setTo, navigate }}
                  newOrder={() => setModal({ kind: 'order' })}
                />
              )}{' '}
              {owner && page === 'settings' && <SettingsPage {...{ data, actions }} />}
            </>
          )}
        </main>
        <footer className="app-footer">
          <span>صَدَف · كل تفصيلة بمكانها</span>
          <span>
            <ShieldCheck size={14} />
            مساحة خاصة بفريق المتجر
          </span>
        </footer>
      </div>
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button className="icon-button" aria-label="إغلاق التنبيه" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      )}
      {modal?.kind === 'entity' && modal.table === 'products' && (
        <ProductEditor
          data={data}
          product={modal.row}
          demo={demo}
          onClose={close}
          onSave={(p) => mutate('save_product', p)}
        />
      )}{' '}
      {modal?.kind === 'entity' && modal.table !== 'products' && (
        <FormModal
          title={(modal.row ? 'تعديل ' : 'إضافة ') + (titles[modal.table] || 'سجل')}
          fields={entityFields(modal.table, data)}
          initial={{
            ...initialValues(entityFields(modal.table, data), modal.row),
            ...modal.defaults,
          }}
          onClose={close}
          onSave={async (values) => {
            const nullable = [
              'color_id',
              'size_id',
              'barcode',
              'brand',
              'description',
              'end_date',
              'budget',
            ];
            const clean = Object.fromEntries(
              Object.entries(values).map(([k, v]) => [
                k,
                nullable.includes(k) && v === '' ? null : v,
              ]),
            );
            await mutate('save', { table: modal.table, id: modal.row?.id, data: clean });
          }}
        />
      )}
      {modal?.kind === 'form' && (
        <FormModal
          title={modal.title}
          fields={modal.fields}
          initial={modal.initial}
          onClose={close}
          onSave={async (values) => {
            if (modal.action === 'save' && values.table === 'users') {
              const { id, table, ...rest } = values;
              await mutate('save', { id, table, data: { ...rest, is_active: true } });
            } else {
              if (modal.action === 'expense' && values.receipt_file) {
                if (demo) throw new Error('المعاينة للقراءة فقط');
                values.receipt_path = await upload(values.receipt_file, 'receipts');
                delete values.receipt_file;
              }
              await mutate(modal.action, values);
            }
          }}
        />
      )}
      {modal?.kind === 'order' && (
        <OrderEditor
          data={data}
          order={modal.row}
          onClose={close}
          onSave={(p) => mutate('save_order', p)}
        />
      )}{' '}
      {modal?.kind === 'receipt' && (
        <ReceiptEditor data={data} onClose={close} onSave={(p) => mutate('receive_stock', p)} />
      )}{' '}
      {modal?.kind === 'detail' && (
        <OrderDetail
          data={data}
          order={modal.row}
          onClose={close}
          actions={actions}
          editOrder={(row) => setModal({ kind: 'order', row })}
        />
      )}{' '}
      {modal?.kind === 'image' && (
        <ImageModal
          product={modal.row}
          onClose={close}
          onSave={async (file) => {
            if (demo) throw new Error('رفع الصور متاح بعد تسجيل الدخول');
            const path = await upload(file, 'products');
            await mutate('save', {
              table: 'product_images',
              data: {
                product_id: modal.row.id,
                storage_path: path,
                sort_order: rows(data, 'product_images').filter(
                  (i) => i.product_id === modal.row.id,
                ).length,
                is_primary: !rows(data, 'product_images').some(
                  (i) => i.product_id === modal.row.id,
                ),
              },
            });
          }}
        />
      )}
    </div>
  );
}
function Login({ onDemo }: { onDemo: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="login">
      <section className="login-brand">
        <div className="login-logo">
          <img src="/sadaf-logo.png" alt="صَدَف" />
        </div>
        <span className="tiny-label">SADAF · BUSINESS SPACE</span>
        <h1>
          كل تفصيلة،
          <br />
          بمكانها.
        </h1>
        <p>
          مساحتك الخاصة لإدارة المتجر.
          <br />
          من أول قطعة، لآخر طلب.
        </p>
        <div className="login-footer">
          تفصيلة بتلبقلك <span>فلسطين</span>
        </div>
      </section>
      <section className="login-form">
        <div className="login-form-inner">
          <div className="eyebrow">أهلًا فيك في صَدَف</div>
          <h2>يوم جديد، تفاصيل جديدة.</h2>
          <p>سجّل دخولك وتابع حكاية متجرك.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              if (!supabase) {
                setError('إعدادات Supabase غير مكتملة');
                return;
              }
              setBusy(true);
              const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
              });
              if (error) setError('تعذّر تسجيل الدخول. تأكد من البريد وكلمة المرور وتفعيل الحساب.');
              setBusy(false);
            }}
          >
            <label>
              <span>البريد الإلكتروني</span>
              <input
                autoComplete="username"
                type="email"
                dir="ltr"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              <span>كلمة المرور</span>
              <input
                autoComplete="current-password"
                type="password"
                dir="ltr"
                placeholder="••••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="primary login-submit" disabled={busy || !configured}>
              {busy ? <LoaderCircle size={18} className="spin" /> : null}تسجيل الدخول
            </button>
          </form>
          <div className="login-divider">
            <span>اكتشف مساحة العمل</span>
          </div>
          <button className="secondary login-submit" onClick={onDemo}>
            <Eye size={18} />
            استعراض نسخة تجريبية
          </button>
          <p className="private-note">
            <ShieldCheck size={15} />
            الدخول مخصص لفريق صَدَف فقط. لا يوجد تسجيل عام.
          </p>
        </div>
      </section>
    </div>
  );
}
function ImageModal({
  product,
  onClose,
  onSave,
}: {
  product: Row;
  onClose: () => void;
  onSave: (file: File) => Promise<void>;
}) {
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Modal title={'صورة ' + product.name} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!file) return;
          setBusy(true);
          try {
            await onSave(file);
            onClose();
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="upload-area">
          <ImagePlus size={36} />
          <b>اختَر صورة حقيقية للقطعة</b>
          <span>PNG أو JPG أو WebP · حتى 5 ميجابايت</span>
          <input
            required
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setFile(e.target.files?.[0])}
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="primary" disabled={busy}>
            رفع الصورة
          </button>
        </div>
      </form>
    </Modal>
  );
}
