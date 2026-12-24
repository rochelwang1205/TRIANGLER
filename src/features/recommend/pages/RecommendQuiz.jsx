import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQuizQuestions } from '@/features/recommend/api/useRecommend';
import { getRecommendAnswers, saveRecommendAnswer } from '../utils/recommendStorage';
import LoadingScreen from '@/components/LoadingScreen';

function QuizQuestion({ question, step, total }) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(
    () => getRecommendAnswers().find((item) => item.questionId === question.id)?.selectedIndex ?? null
  );
  const isLast = step === total;

  const handleNext = () => {
    saveRecommendAnswer(question.id, selected);
    navigate(isLast ? '/recommend/loading' : `/recommend/quiz/${step + 1}`);
  };

  return (
    <div className="container quiz-container">
      <p className="quiz-progress">{step} / {total}</p>
      <h1 className="quiz-title">{question.title}</h1>
      <div className="quiz-options">
        {question.options.map((option, idx) => (
          <button
            key={idx}
            type="button"
            className={`quiz-option ${selected === idx ? 'quiz-option--selected' : ''}`}
            aria-pressed={selected === idx}
            onClick={() => setSelected(idx)}
          >
            {option}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn-yellow btn-yellow--lg"
        disabled={selected === null}
        onClick={handleNext}
      >
        {isLast ? '獲得我的專屬課程' : '下一題'}
      </button>
    </div>
  );
}

export default function RecommendQuiz() {
  const { step } = useParams();
  const { data: questions = [], isPending, error } = useQuizQuestions();

  if (isPending) {
    return (
      <main className="recommend-page">
        <LoadingScreen />
      </main>
    );
  }

  if (error) {
    return (
      <main className="recommend-page">
        <div className="container"><p>載入失敗：{error.message}</p></div>
      </main>
    );
  }

  const currentStep = Number(step);
  const question = questions[currentStep - 1];
  if (!question) return <Navigate to="/recommend" replace />;

  return (
    <main className="recommend-page">
      <QuizQuestion key={question.id} question={question} step={currentStep} total={questions.length} />
    </main>
  );
}
