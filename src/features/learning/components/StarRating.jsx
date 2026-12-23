import { MdStar, MdStarOutline } from 'react-icons/md';

export default function StarRating({ name, label, value, onChange }) {
  return (
    <fieldset className="star-rating">
      <legend>{label}</legend>
      <div className="star-rating__stars">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score}>
            <input
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              aria-label={`${label} ${score} 分`}
            />
            {score <= value ? <MdStar size={32} /> : <MdStarOutline size={32} />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
