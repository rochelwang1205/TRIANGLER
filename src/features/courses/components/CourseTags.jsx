import { useTags } from '../api/useCourses';

export default function CourseTags({ ids }) {
  const { data: tags = [] } = useTags({ enabled: Boolean(ids?.length) });

  return tags
    .filter((tag) => ids?.includes(tag.id))
    .map((tag) => (
      <span key={tag.id} className={`tag tag--${tag.style}`} title={tag.description}>
        {tag.name}
      </span>
    ));
}
