import { Link, useParams } from 'react-router-dom';
import { ListSkeleton } from '@/components/Skeleton';
import { useTeacherCourseReviews } from '@/features/teacher/api/useTeacherCourses';

export default function CourseReviews() {
  const { id } = useParams();
  const { data, isPending, error } = useTeacherCourseReviews(Number(id));

  return (
    <main className="profile-page">
      <div className="container">
        <h1 className="page-title">課程評價</h1>
        <Link to="/teacher" className="back-link">← 返回老師中心</Link>

        {isPending && <ListSkeleton />}
        {error && <p>{error.message}</p>}
        {data && (
          <>
            <h2 className="course-reviews__title">{data.course.title}</h2>
            <div className="kpi-grid course-reviews__summary">
              <div className="kpi-card">
                <p className="kpi-card__label">評價數</p>
                <strong className="kpi-card__value">{data.reviews.length}</strong>
              </div>
              <div className="kpi-card">
                <p className="kpi-card__label">平均滿意度</p>
                <strong className="kpi-card__value">{data.satisfaction ?? '—'}</strong>
              </div>
              <div className="kpi-card">
                <p className="kpi-card__label">平均推薦度</p>
                <strong className="kpi-card__value">{data.recommend ?? '—'}</strong>
              </div>
            </div>
            {data.reviews.length === 0 && <p>還沒有學生評價這門課</p>}
            <div className="student-list">
              {data.reviews.map((review, index) => (
                <article key={review.id ?? `seed-${index}`} className="student-item course-reviews__item">
                  <div>
                    <strong>{review.name}</strong>
                    <p>{review.text}</p>
                  </div>
                  <div className="student-item__meta">
                    <span>滿意度：{review.rating} / 5</span>
                    {review.recommend && <span>推薦度：{review.recommend} / 5</span>}
                    {review.createdAt && <span>{review.createdAt}</span>}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
