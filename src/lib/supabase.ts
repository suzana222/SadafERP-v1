import type { Database, Json } from './database.types';
import type { Data } from './types';
import { createClient } from '@supabase/supabase-js';
const env = import.meta.env;
export const configured = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY);
export const supabase = configured
  ? createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;
export async function command(action: string, payload: unknown, requestId: string) {
  if (!supabase) throw new Error('أضف إعدادات Supabase أولًا');
  const { data, error } = await supabase.rpc('erp_command', {
    action,
    payload: payload as Json,
    request_id: requestId,
  });
  if (error) throw error;
  return data;
}
export async function snapshot() {
  if (!supabase) throw new Error('بيانات الربط غير موجودة');
  const { data, error } = await supabase.rpc('erp_snapshot');
  if (error) throw error;
  if (!data || typeof data !== 'object' || Array.isArray(data) || !('profile' in data))
    throw new Error('استجابة قاعدة البيانات غير صالحة');
  return data as unknown as Data;
}
export async function upload(file: File, folder: 'products' | 'receipts') {
  if (!supabase) throw new Error('الاتصال غير جاهز');
  if (file.size > 5 * 1024 * 1024) throw new Error('الحد الأقصى للملف 5 ميجابايت');
  const allowed =
    folder === 'products'
      ? ['image/jpeg', 'image/png', 'image/webp']
      : ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowed.includes(file.type)) throw new Error('نوع الملف غير مدعوم');
  const path =
    folder +
    '/' +
    crypto.randomUUID() +
    '.' +
    file.name
      .split('.')
      .pop()
      ?.replace(/[^a-zA-Z0-9]/g, '');
  const { error } = await supabase.storage
    .from('sadaf-private')
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return path;
}
