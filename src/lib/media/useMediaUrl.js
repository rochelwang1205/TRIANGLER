import { useEffect, useState } from 'react';
import { isLocalMedia, readLocalMedia } from './localMedia';

// 回傳可直接給 <video> 使用的網址；檔案不在這台裝置時 missing 為 true
export function useMediaUrl(url) {
  const [local, setLocal] = useState({ url: null, src: null, missing: false });

  useEffect(() => {
    if (!isLocalMedia(url)) return undefined;
    let active = true;
    let objectUrl = null;
    readLocalMedia(url)
      .catch(() => null)
      .then((file) => {
        if (!active) return;
        if (file) objectUrl = URL.createObjectURL(file);
        setLocal({ url, src: objectUrl, missing: !file });
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  if (!isLocalMedia(url)) return { src: url ?? null, missing: false };
  return local.url === url ? local : { src: null, missing: false };
}
