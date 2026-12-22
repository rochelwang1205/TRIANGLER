import { useState } from 'react';
import AdminPage from '../components/AdminPage';
import { ANNOUNCEMENT_TYPES } from '@/lib/api/services/platform';
import {
  useAnnouncements,
  useDeleteAnnouncement,
  usePublishAnnouncement,
  useSaveAnnouncement,
} from '../api/useAdmin';

const EMPTY = { title: '', type: ANNOUNCEMENT_TYPES[0], content: '' };

function AnnouncementForm({ announcement, onClose, onSaved }) {
  const [form, setForm] = useState(announcement);
  const saveAnnouncement = useSaveAnnouncement();
  const handleChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    saveAnnouncement.mutate(form, { onSuccess: onSaved });
  };

  return (
    <form className="course-editor admin-form" onSubmit={handleSubmit}>
      <div className="course-editor__field">
        <label htmlFor="announcement-title">標題</label>
        <input id="announcement-title" name="title" maxLength={50} value={form.title} onChange={handleChange} />
      </div>
      <div className="course-editor__field">
        <label htmlFor="announcement-type">通知類型</label>
        <select id="announcement-type" name="type" value={form.type} onChange={handleChange}>
          {ANNOUNCEMENT_TYPES.map((type) => <option key={type}>{type}</option>)}
        </select>
      </div>
      <div className="course-editor__field">
        <label htmlFor="announcement-content">內文描述</label>
        <textarea
          id="announcement-content"
          name="content"
          rows={4}
          maxLength={500}
          value={form.content}
          onChange={handleChange}
        />
      </div>
      {saveAnnouncement.error && (
        <p className="inquiry-form__error" role="alert">{saveAnnouncement.error.message}</p>
      )}
      <div className="course-editor__actions">
        <button type="submit" className="btn-primary" disabled={saveAnnouncement.isPending}>
          儲存為草稿
        </button>
        <button type="button" className="btn-outline" onClick={onClose}>取消</button>
      </div>
    </form>
  );
}

export default function AnnouncementManagement() {
  const { data: announcements, isPending, error } = useAnnouncements();
  const publish = usePublishAnnouncement();
  const remove = useDeleteAnnouncement();
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);

  const edit = (announcement) => {
    setMessage(null);
    setEditing(announcement);
  };

  const handlePublish = ({ id, title }) => {
    if (!window.confirm(`確定發布「${title}」給所有用戶？發布後無法修改。`)) return;
    publish.mutate(id, { onSuccess: () => setMessage('已發布，所有用戶都會收到通知') });
  };

  const handleDelete = ({ id, title }) => {
    if (!window.confirm(`確定刪除草稿「${title}」？`)) return;
    remove.mutate(id, { onSuccess: () => setMessage('已刪除草稿') });
  };

  return (
    <AdminPage
      title="編輯平台通知"
      isPending={isPending}
      error={error ?? publish.error ?? remove.error}
    >
      {!editing && (
        <div className="admin-toolbar">
          <button type="button" className="btn-primary" onClick={() => edit(EMPTY)}>新增通知</button>
        </div>
      )}
      {editing && (
        <AnnouncementForm
          key={editing.id ?? 'new'}
          announcement={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); setMessage('儲存成功'); }}
        />
      )}
      {message && <p className="settings-message" role="status">{message}</p>}
      {announcements?.length === 0 && <p>還沒有平台通知</p>}
      <div className="ad-list">
        {announcements?.map((item) => (
          <div key={item.id} className="ad-item">
            <div className="ad-item__text">
              <strong>【{item.type}】{item.title}</strong>
              <p>{item.content}</p>
              <p>{item.status === 'draft' ? '更新時間' : '發布時間'}：{item.updatedAt}</p>
            </div>
            <div className="ad-item__actions">
              <span className={`status-tag status-tag--${item.status}`}>
                {item.status === 'draft' ? '草稿' : '已發布'}
              </span>
              {item.status === 'draft' && !editing && (
                <>
                  <button type="button" className="btn-outline btn-outline--sm" onClick={() => edit(item)}>
                    編輯
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-primary--sm"
                    disabled={publish.isPending}
                    onClick={() => handlePublish(item)}
                  >
                    發布
                  </button>
                  <button type="button" className="btn-outline btn-outline--sm" onClick={() => handleDelete(item)}>
                    刪除
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </AdminPage>
  );
}
