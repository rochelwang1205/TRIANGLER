const range = (count) => Array.from({ length: count }, (_, i) => i);

export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="skeleton-list" role="status" aria-label="載入中">
      {range(rows).map((i) => (
        <div key={i} className="skeleton skeleton-list__row" />
      ))}
    </div>
  );
}

export function CourseGridSkeleton({ count = 6 }) {
  return (
    <div className="course-grid" role="status" aria-label="載入中">
      {range(count).map((i) => (
        <div key={i} className="skeleton-card">
          <div className="skeleton skeleton-card__image" />
          <div className="skeleton skeleton-card__line" />
          <div className="skeleton skeleton-card__line skeleton-card__line--short" />
        </div>
      ))}
    </div>
  );
}
