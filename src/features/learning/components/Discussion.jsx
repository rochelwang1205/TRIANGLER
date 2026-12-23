import { useState } from 'react';
import { ListSkeleton } from '@/components/Skeleton';
import { ROLE_LABELS } from '@/features/auth/constants/roles';
import { useAddReply, useCreateDiscussion, useDiscussions } from '../api/useLearning';

const GUIDELINES = [
  '請描述你遇到的問題，並附上相關的句子或題目。',
  '請尊重老師與同學，不張貼與課程無關的內容。',
  '請勿留下電話、地址等個人資料。',
];

function Post({ post, children }) {
  return (
    <article className="discussion-post">
      <header>
        <strong>{post.name}</strong>
        {post.role !== 'student' && (
          <span className={`role-badge role-badge--${post.role}`}>{ROLE_LABELS[post.role]}</span>
        )}
        <time>{post.createdAt}</time>
      </header>
      {post.lessonTitle && <p className="discussion-post__lesson">{post.lessonTitle}</p>}
      <p className="discussion-post__text">{post.text}</p>
      {children}
    </article>
  );
}

function QuestionForm({ courseId, lesson, onClose, onSent }) {
  const [text, setText] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState(null);
  const createDiscussion = useCreateDiscussion(courseId);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      await createDiscussion.mutateAsync({ lessonId: lesson.id, text, agreed });
      onSent();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="discussion-form" onSubmit={handleSubmit}>
      <p className="discussion-post__lesson">{lesson.title}</p>
      <label htmlFor="question-text">問題描述</label>
      <textarea
        id="question-text"
        rows={4}
        maxLength={1000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        autoFocus
      />
      <h4>發問規範</h4>
      <ul>
        {GUIDELINES.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <label className="discussion-form__agree">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        已了解發問規範
      </label>
      {error && <p className="inquiry-form__error" role="alert">{error}</p>}
      <div className="discussion-form__actions">
        <button type="submit" className="btn-yellow" disabled={createDiscussion.isPending}>送出</button>
        <button type="button" className="btn-outline" onClick={onClose}>取消</button>
      </div>
    </form>
  );
}

function ReplyForm({ courseId, discussionId }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const addReply = useAddReply(courseId);

  if (!open) {
    return (
      <button type="button" className="auth-link discussion-post__reply" onClick={() => setOpen(true)}>
        回覆
      </button>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      await addReply.mutateAsync({ discussionId, text });
      setText('');
      setOpen(false);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="discussion-form discussion-form--reply" onSubmit={handleSubmit}>
      <label htmlFor={`reply-${discussionId}`}>回覆內容</label>
      <textarea
        id={`reply-${discussionId}`}
        rows={3}
        maxLength={1000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        autoFocus
      />
      {error && <p className="inquiry-form__error" role="alert">{error}</p>}
      <div className="discussion-form__actions">
        <button type="submit" className="btn-primary btn-primary--sm" disabled={addReply.isPending}>
          送出回覆
        </button>
        <button type="button" className="btn-outline btn-outline--sm" onClick={() => setOpen(false)}>
          取消
        </button>
      </div>
    </form>
  );
}

export default function Discussion({ courseId, lesson }) {
  const { data: posts, isPending, error } = useDiscussions(courseId);
  const [asking, setAsking] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <section id="discussion" className="learn-discussion">
      <div className="learn-discussion__head">
        <h2>討論區</h2>
        {!asking && (
          <button
            type="button"
            className="btn-primary btn-primary--sm"
            onClick={() => { setAsking(true); setSent(false); }}
          >
            我要發問
          </button>
        )}
      </div>
      {asking && (
        <QuestionForm
          key={lesson.id}
          courseId={courseId}
          lesson={lesson}
          onClose={() => setAsking(false)}
          onSent={() => { setAsking(false); setSent(true); }}
        />
      )}
      {sent && <p className="settings-message" role="status">留言成功，老師會收到通知。</p>}
      {isPending && <ListSkeleton rows={2} />}
      {error && <p>{error.message}</p>}
      {posts?.length === 0 && !asking && <p>還沒有人發問，來問第一個問題吧！</p>}
      {posts?.map((post) => (
        <Post key={post.id} post={post}>
          {post.replies.length > 0 && (
            <div className="discussion-post__replies">
              {post.replies.map((reply) => <Post key={reply.id} post={reply} />)}
            </div>
          )}
          <ReplyForm courseId={courseId} discussionId={post.id} />
        </Post>
      ))}
    </section>
  );
}
