import { useState } from 'react';
import { MdAssignment } from 'react-icons/md';
import { publicAsset } from '@/config/paths';

const DEMO_VIDEO = publicAsset('videos/demo-lesson.mp4');

export default function LessonPlayer({ lesson, onEnded }) {
  const [failed, setFailed] = useState(false);

  if (lesson.kind === 'assignment') {
    return (
      <div className="lesson-player lesson-player--assignment">
        <MdAssignment size={48} aria-hidden="true" />
        <p>這是課後作業。完成練習後，請按「標記為完成」。</p>
      </div>
    );
  }

  return (
    <>
      <div className="lesson-player">
        {failed ? (
          <p>影片無法播放，請重新整理頁面或更換瀏覽器。</p>
        ) : (
          <video
            src={lesson.video ?? DEMO_VIDEO}
            controls
            playsInline
            preload="metadata"
            aria-label={lesson.title}
            onEnded={onEnded}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      {!lesson.video && <p className="lesson-player__note">這個章節還沒有影片，目前播放示範影片。</p>}
    </>
  );
}
