import { isLive, timestamp } from '@/lib/api/services/common';

export default function PublishTime({ course }) {
  if (course.status !== 'published' || isLive(course)) return null;
  return <p className="teacher-course-card__meta">預定上架：{timestamp(new Date(course.publishAt))}</p>;
}
