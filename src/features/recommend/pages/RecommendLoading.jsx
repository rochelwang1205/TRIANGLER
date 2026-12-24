import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import LoadingScreen from '@/components/LoadingScreen';
import { useSubmitRecommend } from '@/features/recommend/api/useRecommend';
import { getRecommendAnswers, setRecommendResults } from '../utils/recommendStorage';

const MIN_LOADING_MS = 1500;

export default function RecommendLoading() {
  const navigate = useNavigate();
  const [answers] = useState(getRecommendAnswers);
  const { mutate, data, error } = useSubmitRecommend();

  useEffect(() => {
    if (answers.length) mutate(answers);
  }, [answers, mutate]);

  // 用 replace 換頁，在結果頁按上一頁才不會又回到載入畫面
  useEffect(() => {
    if (!data) return undefined;
    setRecommendResults(data.courses);
    const timer = setTimeout(() => navigate('/recommend/result', { replace: true }), MIN_LOADING_MS);
    return () => clearTimeout(timer);
  }, [data, navigate]);

  if (!answers.length) return <Navigate to="/recommend" replace />;

  return (
    <main className="recommend-page">
      {error ? (
        <div className="container recommend-loading">
          <h1 className="page-title">推薦失敗</h1>
          <p role="alert">{error.message}</p>
          <div className="cart-actions">
            <Link to="/recommend" className="btn-outline">重新測驗</Link>
            <button type="button" className="btn-yellow" onClick={() => mutate(answers)}>再試一次</button>
          </div>
        </div>
      ) : (
        <LoadingScreen text="客製化課程推薦中" />
      )}
    </main>
  );
}
