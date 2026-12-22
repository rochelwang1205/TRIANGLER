import { useSearchParams } from 'react-router-dom';
import FaqAccordion from '../components/FaqAccordion';
import { useFaqCategories } from '@/features/faq/api/useFaq';
import { ListSkeleton } from '@/components/Skeleton';

export default function FAQ() {
  const [searchParams] = useSearchParams();
  const category = searchParams.get('category');
  const { data: categories = [], isPending, error } = useFaqCategories();

  return (
    <main className="faq-page">
      <div className="container">
        <h1 className="page-title">FAQ</h1>
        {isPending && <ListSkeleton />}
        {error && <p>載入失敗：{error.message}</p>}
        {!isPending && !error && <FaqAccordion key={category} categories={categories} defaultOpenId={category} />}
        <div className="faq-page__cta">
          <a href="mailto:support@triangle.com" className="btn-yellow">來信詢問</a>
        </div>
      </div>
    </main>
  );
}
