import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, ImagePlus, Package } from 'lucide-react';
import type { Data, Row } from '../lib/types';
import { byId, rows, money } from '../lib/metrics';
import { Modal, Fields } from '../components/ui';
import { PrivateImage } from '../components/PrivateImage';
import { upload } from '../lib/supabase';
type VariantDraft = {
  id?: string;
  key: string;
  color_name: string;
  hex_code: string;
  purchase_price: number;
  sale_price: number;
  reorder_level: number;
  is_active: boolean;
};
export function ProductEditor({
  data,
  product,
  onClose,
  onSave,
  demo,
}: {
  data: Data;
  product?: Row;
  onClose: () => void;
  onSave: (p: unknown) => Promise<void>;
  demo: boolean;
}) {
  const existing = rows(data, 'product_variants').filter((v) => v.product_id === product?.id);
  const first = existing[0];
  const [values, setValues] = useState<Record<string, any>>({
    name: product?.name || '',
    category_id: product?.category_id || '',
    brand: product?.brand || '',
    supplier_url: product?.supplier_url || '',
    length_cm: product?.length_cm || '',
    width_cm: product?.width_cm || '',
    height_cm: product?.height_cm || '',
    description: product?.description || '',
    is_active: product?.is_active ?? true,
  });
  const [variants, setVariants] = useState<VariantDraft[]>(
    existing.length
      ? existing.map((v) => ({
          key: v.id,
          id: v.id,
          color_name: byId(data, 'colors', v.color_id)?.name || '',
          hex_code: byId(data, 'colors', v.color_id)?.hex_code || '#541d35',
          purchase_price: Number(v.purchase_price ?? v.default_cost),
          sale_price: Number(v.sale_price),
          reorder_level: Number(v.reorder_level),
          is_active: v.is_active,
        }))
      : [
          {
            key: crypto.randomUUID(),
            color_name: '',
            hex_code: '#541d35',
            purchase_price: 0,
            sale_price: 0,
            reorder_level: 2,
            is_active: true,
          },
        ],
  );
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const uploaded = useRef<{ file: File; path: string } | undefined>(undefined);
  useEffect(() => {
    if (!file) {
      setPreview('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const prefix = byId(data, 'categories', values.category_id)?.code_prefix;
  const image = rows(data, 'product_images')
    .filter((i) => i.product_id === product?.id)
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0]?.storage_path;
  const update = (key: string, patch: Partial<VariantDraft>) =>
    setVariants(variants.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  return (
    <Modal title={product ? 'تعديل ' + product.name : 'إضافة منتج جديد'} onClose={onClose} wide>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          if (demo) {
            setError('المعاينة للقراءة فقط. سجّل دخولك لإضافة منتج حقيقي.');
            return;
          }
          if (!variants.length || variants.some((v) => !v.color_name.trim())) {
            setError('أدخل اسم كل لون');
            return;
          }
          const names = variants.map((v) => v.color_name.trim());
          if (new Set(names).size !== names.length) {
            setError('لا تكرر نفس اللون داخل المنتج');
            return;
          }
          setBusy(true);
          try {
            let image_path: string | undefined;
            if (file) {
              if (uploaded.current?.file === file) image_path = uploaded.current.path;
              else {
                image_path = await upload(file, 'products');
                uploaded.current = { file, path: image_path };
              }
            }
            await onSave({
              id: product?.id,
              data: {
                ...values,
                supplier_url: values.supplier_url || null,
                length_cm: values.length_cm || null,
                width_cm: values.width_cm || null,
                height_cm: values.height_cm || null,
              },
              variants: variants.map(({ key, ...v }) => v),
              image_path,
            });
            onClose();
          } catch (e: any) {
            setError(e.message || 'تعذر حفظ المنتج');
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="product-editor-top">
          <div>
            <Fields
              fields={[
                { key: 'name', label: 'اسم المنتج', required: true },
                {
                  key: 'category_id',
                  label: 'القسم',
                  required: true,
                  options: rows(data, 'categories')
                    .filter((c) => c.is_active !== false)
                    .map((c) => ({
                      value: c.id,
                      label: c.name + (c.code_prefix ? ' · ' + c.code_prefix : ''),
                    })),
                },
                { key: 'brand', label: 'العلامة التجارية' },
                { key: 'supplier_url', label: 'رابط المنتج عند المورد', type: 'url' },
              ]}
              values={values}
              setValues={setValues}
            />
            <div className="generated-code">
              <Package size={17} />
              <span>رقم المنتج</span>
              <b className="code">
                {product?.product_code || (prefix ? prefix + '|______' : 'اختر القسم')}
              </b>
              <small>{product ? 'رقم ثابت للمنتج' : 'يُولّد تلقائيًا عند الحفظ'}</small>
            </div>
          </div>
          <label className="product-upload">
            {preview ? (
              <img src={preview} alt="معاينة صورة المنتج" />
            ) : image ? (
              <PrivateImage path={image} />
            ) : (
              <>
                <ImagePlus size={34} />
                <b>صورة المنتج</b>
                <span>اضغط لإضافة صورة</span>
              </>
            )}
            <input
              aria-label="صورة المنتج"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                setFile(e.target.files?.[0]);
                uploaded.current = undefined;
              }}
            />
            <small>{file?.name || 'JPG / PNG / WebP · 5MB'}</small>
          </label>
        </div>
        <h3 className="form-section-title">
          مقاسات المنتج <small>بالسنتيمتر</small>
        </h3>
        <div className="dimensions-grid">
          <Fields
            fields={[
              { key: 'length_cm', label: 'الطول (سم)', type: 'number' },
              { key: 'width_cm', label: 'العرض / العمق (سم)', type: 'number' },
              { key: 'height_cm', label: 'الارتفاع (سم)', type: 'number' },
            ]}
            values={values}
            setValues={setValues}
          />
        </div>
        <div className="section-bar">
          <div>
            <h3>الألوان والأسعار</h3>
            <p>أضف الألوان المتوفرة لهذا المنتج مباشرة.</p>
          </div>
          <button
            type="button"
            className="secondary compact"
            onClick={() =>
              setVariants([
                ...variants,
                {
                  key: crypto.randomUUID(),
                  color_name: '',
                  hex_code: '#c3949f',
                  purchase_price: variants[0]?.purchase_price || 0,
                  sale_price: variants[0]?.sale_price || 0,
                  reorder_level: 2,
                  is_active: true,
                },
              ])
            }
          >
            <Plus size={16} />
            إضافة لون
          </button>
        </div>
        <div className="variant-editor-list">
          {variants.map((v, index) => (
            <div className={'variant-editor ' + (!v.is_active ? 'archived' : '')} key={v.key}>
              <div className="variant-fields">
                <label>
                  <span>اللون</span>
                  <div className="color-input">
                    <input
                      type="color"
                      aria-label={'درجة اللون ' + (index + 1)}
                      value={v.hex_code}
                      onChange={(e) => update(v.key, { hex_code: e.target.value })}
                    />
                    <input
                      aria-label={'اسم اللون ' + (index + 1)}
                      required
                      placeholder="مثل أسود، بيج..."
                      value={v.color_name}
                      onChange={(e) => update(v.key, { color_name: e.target.value })}
                    />
                  </div>
                </label>
                <label>
                  <span>السعر الأصلي / الشراء ₪</span>
                  <input
                    aria-label={'سعر الشراء ' + (index + 1)}
                    type="number"
                    required
                    min="0"
                    step=".01"
                    value={v.purchase_price}
                    onChange={(e) => update(v.key, { purchase_price: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <span>سعر البيع ₪</span>
                  <input
                    aria-label={'سعر البيع ' + (index + 1)}
                    type="number"
                    required
                    min="0"
                    step=".01"
                    value={v.sale_price}
                    onChange={(e) => update(v.key, { sale_price: Number(e.target.value) })}
                  />
                </label>
                <label>
                  <span>حد إعادة الطلب</span>
                  <input
                    aria-label={'حد إعادة الطلب ' + (index + 1)}
                    type="number"
                    required
                    min="0"
                    step="1"
                    value={v.reorder_level}
                    onChange={(e) => update(v.key, { reorder_level: Number(e.target.value) })}
                  />
                </label>
              </div>
              <div className="variant-bottom">
                <span>
                  ربح القطعة قبل الخصومات والمصاريف{' '}
                  <b className={v.sale_price < v.purchase_price ? 'stock-low' : 'stock-ok'}>
                    {money(v.sale_price - v.purchase_price)}
                  </b>
                </span>
                {v.id ? (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => update(v.key, { is_active: !v.is_active })}
                  >
                    {v.is_active ? 'تعطيل اللون' : 'تفعيل اللون'}
                  </button>
                ) : variants.length > 1 ? (
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={'حذف اللون ' + (index + 1)}
                    onClick={() => setVariants(variants.filter((x) => x.key !== v.key))}
                  >
                    <Trash2 size={16} />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <p className="footnote">
          السعر الأصلي هو سعر الشراء من المورد. ربح الطلب الفعلي يُحسب من تكلفة المخزون وقت الشحن،
          بعد خصوماته ومرتجعاته.
        </p>
        <div className="product-description">
          <Fields
            fields={[
              { key: 'description', label: 'وصف وملاحظات', type: 'textarea' },
              { key: 'is_active', label: 'المنتج نشط', type: 'checkbox' },
            ]}
            values={values}
            setValues={setValues}
          />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="primary" disabled={busy}>
            {busy ? 'جاري الحفظ...' : 'حفظ المنتج'}
          </button>
          <button type="button" className="secondary" onClick={onClose}>
            إلغاء
          </button>
        </div>
      </form>
    </Modal>
  );
}
