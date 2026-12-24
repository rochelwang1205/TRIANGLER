import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useAdminCourses, useReviewCourse } from '@/features/admin/api/useAdmin';
import { COURSE_STATUS_LABELS } from '@/features/courses/constants/courseStatus';
import { resolveCourseImage } from '@/features/courses/utils/courseImages';
import CourseTags from '@/features/courses/components/CourseTags';
import PublishTime from '@/features/courses/components/PublishTime';
import ListingModal from '../components/ListingModal';
import ModalOverlay from '@/components/ModalOverlay';
import { ListSkeleton } from '@/components/Skeleton';

const LISTS = { pending_review: '待審核', published: '已核准' };

export default function CourseReview() {
  const { isAdmin } = useAuth();
  const [status, setStatus] = useState('pending_review');
  const { data: courses, isPending } = useAdminCourses({ status }, { enabled: isAdmin });
  const [listingTarget, setListingTarget] = useState(null);
  const [message, setMessage] = useState(null);
  const reviewCourse = useReviewCourse();
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const openRejectModal = (course) => {
    setRejectTarget(course);
    setRejectReason('');
  };

  const closeRejectModal = () => {
    setRejectTarget(null);
    setRejectReason('');
  };

  const handleRejectConfirm = async () => {
    if (!rejectTarget) return;
    try {
      await reviewCourse.mutateAsync({
        id: rejectTarget.id,
        action: 'reject',
        reason: rejectReason.trim() || undefined,
      });
      setMessage('已退回課程，老師會收到通知');
      closeRejectModal();
    } catch (err) {
      alert(err.message);
    }
  };

  if (!isAdmin) {
    return (
      <main className="profile-page">
        <div className="container"><p>此頁面僅限管理員存取。</p></div>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="container">
        <h1 className="page-title">課程審核</h1>
        <Link to="/admin" className="back-link">← 返回管理後台</Link>

        <div className="admin-toolbar">
          {Object.entries(LISTS).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={status === value ? 'btn-primary btn-primary--sm' : 'btn-outline btn-outline--sm'}
              aria-pressed={status === value}
              onClick={() => { setStatus(value); setMessage(null); }}
            >
              {label}
            </button>
          ))}
        </div>
        {message && <p className="settings-message" role="status">{message}</p>}

        {isPending && <ListSkeleton />}
        {!isPending && courses?.length === 0 && <p>目前沒有{LISTS[status]}的課程</p>}

        <div className="review-list">
          {courses?.map((course) => (
            <div key={course.id} className="review-card">
              <img src={resolveCourseImage(course.image)} alt={course.title} />
              <div className="review-card__body">
                <h5>{course.title}</h5>
                <p>{course.author} · {course.tag} · {course.level}</p>
                <p>${course.price.toLocaleString()}</p>
                <span className={`status-tag status-tag--${course.status}`}>
                  {COURSE_STATUS_LABELS[course.status]}
                </span>
                <PublishTime course={course} />
                <div className="review-list__tags"><CourseTags ids={course.tagIds} /></div>
                <div className="review-card__actions">
                  <button
                    type="button"
                    className="btn-primary btn-primary--sm"
                    onClick={() => { setListingTarget(course); setMessage(null); }}
                  >
                    {status === 'pending_review' ? '核准' : '上架設定'}
                  </button>
                  {status === 'pending_review' && (
                    <button
                      type="button"
                      className="btn-outline btn-outline--sm"
                      disabled={reviewCourse.isPending}
                      onClick={() => openRejectModal(course)}
                    >
                      退回
                    </button>
                  )}
                  <Link to={`/learn/${course.id}`} className="btn-outline btn-outline--sm">預覽課程</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {listingTarget && (
        <ListingModal
          course={listingTarget}
          onClose={() => setListingTarget(null)}
          onSaved={() => { setListingTarget(null); setMessage('設定完成'); }}
        />
      )}
      <ModalOverlay show={Boolean(rejectTarget)} onClose={closeRejectModal} size="sm" label="退回課程">
        <div className="reject-modal">
          <h5>退回課程</h5>
          <p>確定要退回「{rejectTarget?.title}」嗎？</p>
          <label htmlFor="reject-reason">退回原因（選填）</label>
          <textarea
            id="reject-reason"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="請說明退回原因，將通知老師"
          />
          <div className="reject-modal__actions">
            <button
              type="button"
              className="btn-primary btn-primary--sm"
              disabled={reviewCourse.isPending}
              onClick={handleRejectConfirm}
            >
              確認退回
            </button>
            <button type="button" className="btn-outline btn-outline--sm" onClick={closeRejectModal}>
              取消
            </button>
          </div>
        </div>
      </ModalOverlay>
    </main>
  );
}
