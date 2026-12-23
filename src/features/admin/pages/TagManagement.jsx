import { useState } from 'react';
import AdminPage from '../components/AdminPage';
import { useTags } from '@/features/courses/api/useCourses';
import { TAG_STYLES } from '@/lib/api/services/platform';
import { useDeleteTag, useSaveTag } from '../api/useAdmin';

const STYLE_LABELS = { yellow: '黃色', blue: '藍色', purple: '紫色', green: '綠色', red: '紅色' };
const EMPTY_TAG = { name: '', description: '', style: TAG_STYLES[0] };

function TagForm({ tag, onClose, onSaved }) {
  const [form, setForm] = useState(tag);
  const saveTag = useSaveTag();
  const update = (changes) => setForm((current) => ({ ...current, ...changes }));

  const handleSubmit = (event) => {
    event.preventDefault();
    saveTag.mutate(form, { onSuccess: onSaved });
  };

  return (
    <form className="course-editor admin-form" onSubmit={handleSubmit}>
      <div className="course-editor__field">
        <label htmlFor="tag-name">標籤名稱</label>
        <input
          id="tag-name"
          maxLength={12}
          value={form.name}
          onChange={(event) => update({ name: event.target.value })}
        />
      </div>
      <div className="course-editor__field">
        <label htmlFor="tag-description">用途描述</label>
        <input
          id="tag-description"
          maxLength={100}
          value={form.description}
          onChange={(event) => update({ description: event.target.value })}
        />
      </div>
      <fieldset className="course-editor__field">
        <legend>標籤樣式</legend>
        <div className="tag-styles">
          {TAG_STYLES.map((style) => (
            <label key={style}>
              <input
                type="radio"
                name="tag-style"
                checked={form.style === style}
                onChange={() => update({ style })}
              />
              <span className={`tag tag--${style}`}>{STYLE_LABELS[style]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {saveTag.error && <p className="inquiry-form__error" role="alert">{saveTag.error.message}</p>}
      <div className="course-editor__actions">
        <button type="submit" className="btn-primary" disabled={saveTag.isPending}>確認</button>
        <button type="button" className="btn-outline" onClick={onClose}>取消</button>
      </div>
    </form>
  );
}

export default function TagManagement() {
  const { data: tags, isPending, error } = useTags();
  const deleteTag = useDeleteTag();
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState(null);

  const edit = (tag) => {
    setMessage(null);
    setEditing(tag);
  };

  const handleDelete = (tag) => {
    if (!window.confirm(`確定刪除「${tag.name}」？使用中的課程也會移除這個標籤。`)) return;
    setEditing(null);
    deleteTag.mutate(tag.id, { onSuccess: () => setMessage('已刪除標籤') });
  };

  return (
    <AdminPage title="編輯標籤" isPending={isPending} error={error ?? deleteTag.error}>
      {!editing && (
        <div className="admin-toolbar">
          <button type="button" className="btn-primary" onClick={() => edit(EMPTY_TAG)}>新增標籤</button>
        </div>
      )}
      {editing && (
        <TagForm
          key={editing.id ?? 'new'}
          tag={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setMessage(editing.id ? '已更新標籤' : '新增成功');
            setEditing(null);
          }}
        />
      )}
      {message && <p className="settings-message" role="status">{message}</p>}
      {tags?.length === 0 && <p>還沒有標籤</p>}
      <div className="ad-list">
        {tags?.map((tag) => (
          <div key={tag.id} className="ad-item">
            <div>
              <span className={`tag tag--${tag.style}`}>{tag.name}</span>
              <p>{tag.description}</p>
            </div>
            <div className="ad-item__actions">
              <button type="button" className="btn-outline btn-outline--sm" onClick={() => edit(tag)}>
                編輯
              </button>
              <button type="button" className="btn-outline btn-outline--sm" onClick={() => handleDelete(tag)}>
                刪除
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminPage>
  );
}
