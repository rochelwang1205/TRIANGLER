import { useId, useState } from 'react';
import { resolveCourseImage } from '@/features/courses/utils/courseImages';
import { createCover, IMAGE_ACCEPT } from '@/lib/media/mediaFiles';

export default function ImageField({ image, onChange, label }) {
  const id = useId();
  const [error, setError] = useState(null);

  const handleFile = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    try {
      onChange(await createCover(file));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="course-editor__field">
      <label htmlFor={id}>{label}</label>
      {image && <img className="course-editor__cover" src={resolveCourseImage(image)} alt={`目前的${label}`} />}
      <input id={id} type="file" accept={IMAGE_ACCEPT} onChange={handleFile} />
      {error && <p className="inquiry-form__error" role="alert">{error}</p>}
    </div>
  );
}
