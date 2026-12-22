import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/api';
import { queryKeys } from '@/lib/react-query/queryKeys';
import { resolveCourseImage } from '@/features/courses/utils/courseImages';

function AdCard({ ad }) {
  const content = (
    <>
      <img src={resolveCourseImage(ad.image)} alt="" loading="lazy" decoding="async" />
      <span className="ad-card__label">廣告</span>
      <span className="ad-card__title">{ad.title}</span>
    </>
  );
  if (ad.link.startsWith('/')) return <Link to={ad.link} className="ad-card">{content}</Link>;
  return (
    <a href={ad.link} className="ad-card" target="_blank" rel="noopener noreferrer">{content}</a>
  );
}

export default function AdSection() {
  const { data: ads = [] } = useQuery({
    queryKey: queryKeys.ads,
    queryFn: () => api.getActiveAds(),
  });

  if (!ads.length) return null;
  return (
    <section className="ad-section" aria-label="優惠活動">
      <div className="container ad-section__list">
        {ads.map((ad) => <AdCard key={ad.id} ad={ad} />)}
      </div>
    </section>
  );
}
