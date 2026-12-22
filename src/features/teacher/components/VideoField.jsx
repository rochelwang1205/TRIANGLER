import { useId, useState } from 'react';
import { api } from '@/lib/api/api';
import VideoPlayer from '@/components/VideoPlayer';
import { checkVideoFile, readVideoDuration, VIDEO_ACCEPT } from '@/lib/media/mediaFiles';

export default function VideoField({ label, url, onChange, onBusy }) {
  const id = useId();
  const [status, setStatus] = useState(null);

  const handleFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkVideoFile(file);
    if (problem) {
      setStatus({ type: 'error', text: problem });
      return;
    }
    setStatus({ type: 'busy', text: '上傳中…' });
    onBusy(1);
    try {
      const duration = await readVideoDuration(file);
      const { url: uploaded } = await api.uploadVideo(file);
      onChange({ video: uploaded, duration });
      setStatus({ type: 'done', text: '上傳成功' });
    } catch (error) {
      setStatus({ type: 'error', text: error.message });
    } finally {
      onBusy(-1);
    }
  };

  return (
    <div className="course-editor__field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="file"
        accept={VIDEO_ACCEPT}
        disabled={status?.type === 'busy'}
        onChange={handleFile}
      />
      {status && (
        <p
          className={status.type === 'error' ? 'inquiry-form__error' : 'course-editor__hint'}
          role={status.type === 'error' ? 'alert' : 'status'}
        >
          {status.text}
        </p>
      )}
      {url && (
        <div className="course-editor__video">
          <VideoPlayer key={url} url={url} label={label} />
          <button
            type="button"
            className="btn-outline btn-outline--sm"
            onClick={() => { onChange({ video: null, duration: 0 }); setStatus(null); }}
          >
            移除影片
          </button>
        </div>
      )}
    </div>
  );
}
