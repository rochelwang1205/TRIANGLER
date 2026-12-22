import { useState } from 'react';
import { resolveCourseImage } from '@/features/courses/utils/courseImages';
import { createCover, IMAGE_ACCEPT } from '../utils/mediaFiles';

export default function CoverField({ image, onChange, label = '課程封面' }) {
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
      <label htmlFor="cover">{label}</label>
      {image && <img className="course-editor__cover" src={resolveCourseImage(image)} alt={`目前的${label}`} />}
      <input id="cover" type="file" accept={IMAGE_ACCEPT} onChange={handleFile} />
      {error && <p className="inquiry-form__error" role="alert">{error}</p>}
    </div>
  );
}
