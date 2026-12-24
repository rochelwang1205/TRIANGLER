import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MdCheckCircle, MdRadioButtonUnchecked } from 'react-icons/md';
import { useAuth } from '@/features/auth/context/AuthContext';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import LoadingScreen from '@/components/LoadingScreen';
import Discussion from '../components/Discussion';
import LessonPlayer from '../components/LessonPlayer';
import ReviewModal from '../components/ReviewModal';
import { useLearning, useSaveProgress, useStudyTimer } from '../api/useLearning';

function LessonList({ units, lessons, currentId, completed, showStatus, onSelect }) {
  return (
    <nav className="lesson-list" aria-label="課程章節">
      {units.map((unit) => {
        const items = lessons.filter((lesson) => lesson.unitId === unit.id);
        const isSingle = items.length === 1 && items[0].title === unit.title;
        return (
          <div key={unit.id} className="lesson-list__unit">
            {!isSingle && <h3>{unit.title}</h3>}
            {items.map((lesson) => {
              const done = completed.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  className="lesson-list__item"
                  aria-current={lesson.id === currentId ? 'true' : undefined}
                  onClick={() => onSelect(lesson.id)}
                >
                  {showStatus && done && <MdCheckCircle size={20} aria-label="已完成" />}
                  {showStatus && !done && <MdRadioButtonUnchecked size={20} aria-label="未完成" />}
                  <span>{lesson.title}</span>
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function LearnContent({ data, courseId }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { hash } = useLocation();
  const [showReview, setShowReview] = useState(false);
  const { mutate: saveProgress, isPending, error } = useSaveProgress(courseId);
  const { course, units, lessons, enrolled, completedLessons, lastLessonId, myReview } = data;

  useStudyTimer(courseId, enrolled);

  const wanted = searchParams.get('lesson') ?? lastLessonId;
  const index = Math.max(0, lessons.findIndex((lesson) => lesson.id === wanted));
  const lesson = lessons[index];
  const isDone = completedLessons.includes(lesson.id);
  const percent = Math.round((completedLessons.length / lessons.length) * 100);

  const selectLesson = (lessonId) => setSearchParams({ lesson: lessonId }, { replace: true });

  useEffect(() => {
    if (enrolled) saveProgress({ lessonId: lesson.id });
  }, [enrolled, lesson.id, saveProgress]);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="container">
      <Link to={`/course/${course.id}`} className="back-link">← 課程介紹</Link>
      <h1 className="learn-page__title">{course.title}</h1>
      {enrolled && (
        <div className="learn-page__progress">
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="學習進度"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-bar__fill" style={{ width: `${percent}%` }} />
          </div>
          <span>已完成 {completedLessons.length} / {lessons.length}（{percent}%）</span>
        </div>
      )}

      <div className="learn-layout">
        <div className="learn-layout__main">
          <LessonPlayer
            key={lesson.id}
            lesson={lesson}
            onEnded={() => enrolled && saveProgress({ lessonId: lesson.id, completed: true })}
          />
          <h2 className="learn-page__lesson">{lesson.title}</h2>
          {error && <p className="auth-error" role="alert">{error.message}</p>}
          <div className="learn-page__actions">
            {enrolled && (
              <button
                type="button"
                className={isDone ? 'btn-outline' : 'btn-yellow'}
                disabled={isPending}
                onClick={() => saveProgress({ lessonId: lesson.id, completed: !isDone })}
              >
                {isDone ? '取消完成' : '標記為完成'}
              </button>
            )}
            {index < lessons.length - 1 && (
              <button
                type="button"
                className="btn-outline"
                onClick={() => selectLesson(lessons[index + 1].id)}
              >
                下一個章節
              </button>
            )}
            {enrolled && (
              <button type="button" className="btn-outline" onClick={() => setShowReview(true)}>
                {myReview ? '修改評價' : '評價課程'}
              </button>
            )}
          </div>
        </div>
        <LessonList
          units={units}
          lessons={lessons}
          currentId={lesson.id}
          completed={completedLessons}
          showStatus={enrolled}
          onSelect={selectLesson}
        />
      </div>

      <Discussion courseId={courseId} lesson={lesson} />
      {showReview && <ReviewModal courseId={courseId} onClose={() => setShowReview(false)} />}
    </div>
  );
}

export default function Learn() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { data, isPending, error } = useLearning(courseId, { enabled: isLoggedIn });

  if (!isLoggedIn) {
    return (
      <main className="learn-page">
        <div className="container text-center">
          <h1 className="page-title">課程學習</h1>
          <p className="auth-gate-hint">請先登入以開始上課</p>
        </div>
        <AuthLoginModal show onClose={() => navigate('/')} />
      </main>
    );
  }

  return (
    <main className="learn-page">
      {isPending && <LoadingScreen />}
      {error && (
        <div className="container text-center">
          <h1 className="page-title">課程學習</h1>
          <p>{error.message}</p>
          <Link to={`/course/${courseId}`} className="btn-yellow">查看課程介紹</Link>
        </div>
      )}
      {data && <LearnContent key={courseId} data={data} courseId={courseId} />}
    </main>
  );
}
