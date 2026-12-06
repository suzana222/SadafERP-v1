import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ProductArt } from './ui';
export function PrivateImage({
  path,
  color,
  small = false,
}: {
  path?: string;
  color?: string;
  small?: boolean;
}) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let live = true;
    setUrl('');
    if (path && supabase)
      supabase.storage
        .from('sadaf-private')
        .createSignedUrl(path, 900)
        .then(({ data }) => {
          if (live) setUrl(data?.signedUrl || '');
        });
    return () => {
      live = false;
    };
  }, [path]);
  return url ? (
    <img
      className={small ? 'private-image small' : 'private-image'}
      src={url}
      alt="صورة القطعة"
      onError={() => setUrl('')}
    />
  ) : (
    <ProductArt color={color} small={small} />
  );
}
export function Attachment({ path }: { path: string }) {
  const [error, setError] = useState('');
  return (
    <>
      <button
        className="text-button"
        onClick={async () => {
          const { data, error } = await supabase!.storage
            .from('sadaf-private')
            .createSignedUrl(path, 60);
          if (error) {
            setError('تعذر فتح المرفق');
            return;
          }
          window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
        }}
      >
        فتح المرفق
      </button>
      {error && <span role="alert">{error}</span>}
    </>
  );
}
