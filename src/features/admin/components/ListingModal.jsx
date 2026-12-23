import { useState } from 'react';
import ModalOverlay from '@/components/ModalOverlay';
import { useTags } from '@/features/courses/api/useCourses';
import { timestamp } from '@/lib/api/services/common';
import { useReviewCourse, useUpdateListing } from '../api/useAdmin';

export default function ListingModal({ course, onClose, onSaved }) {
  const isReview = course.status === 'pending_review';
  const { data: tags = [] } = useTags();
  const review = useReviewCourse();
  const updateListing = useUpdateListing();
  const save = isReview ? review : updateListing;
  const [publishAt, setPublishAt] = useState(
    course.publishAt ? timestamp(new Date(course.publishAt)).replace(' ', 'T') : ''
  );
  const [tagIds, setTagIds] = useState(course.tagIds ?? []);

  const toggle = (id) =>
    setTagIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );

  const handleSubmit = (event) => {
    event.preventDefault();
    save.mutate(
      {
        id: course.id,
        ...(isReview ? { action: 'approve' } : {}),
        // datetime-local 是這台裝置的當地時間，儲存時轉成 UTC
        publishAt: publishAt ? new Date(publishAt).toISOString() : null,
        tagIds,
      },
      { onSuccess: onSaved }
    );
  };

  return (
    <ModalOverlay show onClose={onClose} size="form" label="上架設定">
      <form className="listing-form" onSubmit={handleSubmit}>
        <h2>{isReview ? '核准上架' : '上架設定'}：{course.title}</h2>
        <div className="course-editor__field">
          <label htmlFor="publish-at">上架時間</label>
          <input
            id="publish-at"
            type="datetime-local"
            value={publishAt}
            onChange={(event) => setPublishAt(event.target.value)}
          />
          <p className="course-editor__hint">留空表示立即上架。</p>
        </div>
        <fieldset>
          <legend>分類標籤</legend>
          <div className="tag-styles">
            {tags.map((tag) => (
              <label key={tag.id}>
                <input type="checkbox" checked={tagIds.includes(tag.id)} onChange={() => toggle(tag.id)} />
                <span className={`tag tag--${tag.style}`}>{tag.name}</span>
              </label>
            ))}
          </div>
          {tags.length === 0 && <p className="course-editor__hint">還沒有標籤，可到「編輯標籤」新增。</p>}
        </fieldset>
        {save.error && <p className="inquiry-form__error" role="alert">{save.error.message}</p>}
        <div className="course-editor__actions">
          <button type="submit" className="btn-primary" disabled={save.isPending}>確認</button>
          <button type="button" className="btn-outline" onClick={onClose}>取消</button>
        </div>
      </form>
    </ModalOverlay>
  );
}
