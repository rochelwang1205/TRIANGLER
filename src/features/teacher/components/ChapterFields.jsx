import VideoField from './VideoField';

export default function ChapterFields({ units, onChange, onBusy }) {
  // 上傳需要時間，期間其他欄位可能已變動，所以用更新函式而不是目前的值
  const update = (id, changes) =>
    onChange((current) => current.map((unit) => (unit.id === id ? { ...unit, ...changes } : unit)));

  const move = (index, offset) =>
    onChange((current) => {
      const next = [...current];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });

  const add = () =>
    onChange((current) => [
      ...current,
      {
        id: Math.max(0, ...current.map((unit) => unit.id)) + 1,
        title: '',
        video: null,
        duration: 0,
      },
    ]);

  return (
    <fieldset className="course-editor__chapters">
      <legend>課程章節</legend>
      {units.length === 0 && <p className="course-editor__hint">還沒有章節</p>}
      {units.map((unit, index) => (
        <div key={unit.id} className="course-editor__chapter">
          <div className="course-editor__chapter-head">
            <strong>第 {index + 1} 章</strong>
            <button
              type="button"
              className="btn-outline btn-outline--sm"
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              上移
            </button>
            <button
              type="button"
              className="btn-outline btn-outline--sm"
              disabled={index === units.length - 1}
              onClick={() => move(index, 1)}
            >
              下移
            </button>
            <button
              type="button"
              className="btn-outline btn-outline--sm"
              onClick={() => onChange((current) => current.filter((item) => item.id !== unit.id))}
            >
              刪除
            </button>
          </div>
          <div className="course-editor__field">
            <label htmlFor={`chapter-${unit.id}`}>章節名稱</label>
            <input
              id={`chapter-${unit.id}`}
              value={unit.title}
              maxLength={100}
              onChange={(event) => update(unit.id, { title: event.target.value })}
            />
          </div>
          <VideoField
            label="章節影片"
            url={unit.video}
            onChange={(changes) => update(unit.id, changes)}
            onBusy={onBusy}
          />
        </div>
      ))}
      <button type="button" className="btn-outline btn-outline--sm" onClick={add}>新增章節</button>
    </fieldset>
  );
}
