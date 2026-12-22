import { MdAssignment } from 'react-icons/md';
import VideoPlayer from '@/components/VideoPlayer';
import { publicAsset } from '@/config/paths';

const DEMO_VIDEO = publicAsset('videos/demo-lesson.mp4');

export default function LessonPlayer({ lesson, onEnded }) {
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
        <VideoPlayer url={lesson.video ?? DEMO_VIDEO} label={lesson.title} onEnded={onEnded} />
      </div>
      {!lesson.video && <p className="lesson-player__note">這個章節還沒有影片，目前播放示範影片。</p>}
    </>
  );
}
