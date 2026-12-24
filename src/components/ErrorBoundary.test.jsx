import { afterEach, describe, it, expect, beforeEach, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import ErrorBoundary from '@/components/ErrorBoundary';

function BrokenComponent() {
  throw new Error('Test render failure');
}

describe('ErrorBoundary', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(cleanup);

  it('renders fallback UI when a child throws', () => {
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <BrokenComponent />
        </ErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: '發生錯誤' })).toBeInTheDocument();
    expect(screen.getByText('頁面載入時發生問題，請稍後再試。')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '返回首頁' })).toHaveAttribute('href', '/');
  });

  it('recovers when the user navigates with a link outside the boundary', async () => {
    render(
      <MemoryRouter>
        <Link to="/explore">尋找課程</Link>
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<BrokenComponent />} />
            <Route path="/explore" element={<p>課程列表</p>} />
          </Routes>
        </ErrorBoundary>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: '發生錯誤' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: '尋找課程' }));
    expect(await screen.findByText('課程列表')).toBeInTheDocument();
  });

  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <p>正常內容</p>
      </ErrorBoundary>
    );

    expect(screen.getByText('正常內容')).toBeInTheDocument();
  });
});
