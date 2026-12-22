import { useState } from 'react';
import { useMediaUrl } from '@/lib/media/useMediaUrl';

export default function VideoPlayer({ url, label, onEnded }) {
  const { src, missing } = useMediaUrl(url);
  const [failed, setFailed] = useState(false);

  if (missing) return <p>影片檔案存在老師上傳時使用的裝置上，這台裝置無法播放。</p>;
  if (failed) return <p>影片無法播放，請重新整理頁面或更換瀏覽器。</p>;
  if (!src) return <p>影片載入中…</p>;
  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onEnded={onEnded}
      onError={() => setFailed(true)}
    />
  );
}
