import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import CourseEditor from './CourseEditor';

const mocks = vi.hoisted(() => ({ status: 'draft' }));

vi.mock('@/features/auth/context/AuthContext', () => ({ useAuth: () => ({ isTeacher: true }) }));
vi.mock('@/features/teacher/api/useTeacherCourses', () => {
  const useMutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  const course = { id: 7, title: '商務會話', tag: '商務', level: 'B1', dept: '商務英文', price: 1200, courseType: '影音課', description: '', image: '', previewVideo: null, units: [] };
  return {
    useTeacherCourses: () => ({ data: [{ ...course, status: mocks.status }], isPending: false }),
    useCreateTeacherCourse: useMutation,
    useUpdateTeacherCourse: useMutation,
    useSubmitTeacherCourse: useMutation,
  };
});

afterEach(cleanup);

const open = (status) => {
  mocks.status = status;
  render(
    <MemoryRouter initialEntries={['/teacher/courses/7/edit']}>
      <Routes>
        <Route path="/teacher/courses/:id/edit" element={<CourseEditor />} />
      </Routes>
    </MemoryRouter>
  );
};

it.each([
  ['pending_review', '審核中的課程無法編輯，請等待審核結果。'],
  ['published', '已上架課程無法直接編輯，請聯繫管理員。'],
])('%s 的課程不能編輯', (status, message) => {
  open(status);
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.queryByLabelText('課程標題 *')).toBeNull();
});

it.each(['draft', 'rejected'])('%s 的課程可以編輯', (status) => {
  open(status);
  expect(screen.getByLabelText('課程標題 *').value).toBe('商務會話');
});
