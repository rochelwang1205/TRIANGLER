import { useState } from 'react';
import { MdCheckCircle, MdClose } from 'react-icons/md';
import ModalOverlay from '@/components/ModalOverlay';
import LoadingScreen from '@/components/LoadingScreen';
import StarRating from './StarRating';
import { useLearning, useSaveReview } from '../api/useLearning';

function ReviewForm({ courseId, review, onDone }) {
  const [form, setForm] = useState({
    recommend: review?.recommend ?? 0,
    satisfaction: review?.satisfaction ?? 0,
    text: review?.text ?? '',
  });
  const [error, setError] = useState(null);
  const saveReview = useSaveReview(courseId);
  const update = (changes) => setForm((current) => ({ ...current, ...changes }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      await saveReview.mutateAsync(form);
      onDone();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <StarRating
        name="recommend"
        label="推薦度"
        value={form.recommend}
        onChange={(recommend) => update({ recommend })}
      />
      <StarRating
        name="satisfaction"
        label="滿意度"
        value={form.satisfaction}
        onChange={(satisfaction) => update({ satisfaction })}
      />
      <label htmlFor="review-text">評價描述</label>
      <textarea
        id="review-text"
        rows={4}
        maxLength={500}
        value={form.text}
        onChange={(event) => update({ text: event.target.value })}
      />
      {error && <p className="inquiry-form__error" role="alert">{error}</p>}
      <button type="submit" className="btn-yellow btn-yellow--full" disabled={saveReview.isPending}>
        {review ? '更新評價' : '送出評價'}
      </button>
    </form>
  );
}

export default function ReviewModal({ courseId, onClose }) {
  const { data, isPending, error } = useLearning(courseId);
  const [done, setDone] = useState(false);

  return (
    <ModalOverlay show onClose={onClose} size="form" label="評價課程">
      <div className="inquiry-form">
        <div className="policy-modal__header">
          <h2>{data ? `評價「${data.course.title}」` : '評價課程'}</h2>
          <button type="button" className="policy-modal__close" onClick={onClose} aria-label="關閉">
            <MdClose size={24} />
          </button>
        </div>
        {isPending && <LoadingScreen />}
        {error && <p className="inquiry-form__done">{error.message}</p>}
        {data && !done && (
          <ReviewForm courseId={courseId} review={data.myReview} onDone={() => setDone(true)} />
        )}
        {done && (
          <div className="inquiry-form__done" role="status">
            <MdCheckCircle size={56} aria-hidden="true" />
            <h3>已完成評價</h3>
            <p>謝謝你的回饋，評價會顯示在課程介紹頁。</p>
            <button type="button" className="btn-yellow" onClick={onClose}>完成</button>
          </div>
        )}
      </div>
    </ModalOverlay>
  );
}
