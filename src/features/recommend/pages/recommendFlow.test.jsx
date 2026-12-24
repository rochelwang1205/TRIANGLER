import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { api } from '@/lib/api/api';
import RecommendLoading from './RecommendLoading';
import RecommendQuiz from './RecommendQuiz';
import RecommendResult from './RecommendResult';

vi.mock('@/lib/api/api', () => ({
  api: { getQuizQuestions: vi.fn(), submitRecommend: vi.fn() },
}));

const QUESTIONS = [
  { id: 1, title: '第一題', options: ['甲', '乙'] },
  { id: 2, title: '第二題', options: ['丙', '丁'] },
];

function open(path) {
  const router = createMemoryRouter(
    [
      { path: '/recommend', element: <p>測驗首頁</p> },
      { path: '/recommend/quiz/:step', element: <RecommendQuiz /> },
      { path: '/recommend/loading', element: <RecommendLoading /> },
      { path: '/recommend/result', element: <RecommendResult /> },
    ],
    { initialEntries: [path] }
  );
  render(
    <StrictMode>
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>
  );
  return router;
}

describe('recommend quiz', () => {
  beforeEach(() => {
    sessionStorage.clear();
    api.getQuizQuestions.mockResolvedValue(QUESTIONS);
    api.submitRecommend.mockResolvedValue({
      courses: [{ id: 7, title: '商務會話技巧', image: '/a.png', students: 3 }],
    });
  });
  afterEach(cleanup);

  it('submits every answer, and Back from the result returns to the last question', async () => {
    const user = userEvent.setup();
    const router = open('/recommend/quiz/1');
    await user.click(await screen.findByRole('button', { name: '乙' }));
    await user.click(screen.getByRole('button', { name: '下一題' }));
    expect(await screen.findByRole('heading', { name: '第二題' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '丙' }));
    await user.click(screen.getByRole('button', { name: '獲得我的專屬課程' }));

    expect(await screen.findByText('商務會話技巧', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(api.submitRecommend).toHaveBeenLastCalledWith([
      { questionId: 1, selectedIndex: 1 },
      { questionId: 2, selectedIndex: 0 },
    ]);

    await router.navigate(-1);
    expect(await screen.findByRole('heading', { name: '第二題' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '丙' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers a retry when the recommendation fails', async () => {
    sessionStorage.setItem('recommendAnswers', '[{"questionId":1,"selectedIndex":0}]');
    api.submitRecommend.mockRejectedValue(new Error('請求失敗'));
    open('/recommend/loading');
    expect(await screen.findByRole('alert')).toHaveTextContent('請求失敗');
    api.submitRecommend.mockResolvedValue({ courses: [] });
    await userEvent.click(screen.getByRole('button', { name: '再試一次' }));
    expect(await screen.findByText(/尚無推薦結果/, {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it.each(['/recommend/loading', '/recommend/quiz/9', '/recommend/quiz/abc'])(
    '%s without answers or a valid step goes back to the start',
    async (path) => {
      open(path);
      expect(await screen.findByText('測驗首頁')).toBeInTheDocument();
    }
  );
});
