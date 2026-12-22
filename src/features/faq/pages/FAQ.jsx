import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FaqAccordion from '../components/FaqAccordion';
import InquiryModal from '../components/InquiryModal';
import { useFaqCategories } from '@/features/faq/api/useFaq';
import { ListSkeleton } from '@/components/Skeleton';

export default function FAQ() {
  const [searchParams] = useSearchParams();
  const [showInquiry, setShowInquiry] = useState(false);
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
          <button type="button" className="btn-yellow" onClick={() => setShowInquiry(true)}>來信詢問</button>
        </div>
      </div>
      {showInquiry && <InquiryModal onClose={() => setShowInquiry(false)} />}
    </main>
  );
}
