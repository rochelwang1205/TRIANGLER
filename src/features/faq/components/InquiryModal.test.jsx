import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InquiryModal from './InquiryModal';
import { api } from '@/lib/api/api';

vi.mock('@/lib/api/api', () => ({ api: { submitInquiry: vi.fn() } }));

async function fillAndSubmit() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('稱呼'), '小明');
  await user.type(screen.getByLabelText('聯絡信箱'), 'ming@example.com');
  await user.type(screen.getByLabelText('問題描述'), '影片無法播放');
  await user.click(screen.getByRole('button', { name: '送出' }));
}

describe('InquiryModal', () => {
  beforeEach(() => {
    api.submitInquiry.mockReset();
  });
  afterEach(cleanup);

  it('shows required messages and does not submit an empty form', async () => {
    render(<InquiryModal onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: '送出' }));
    expect(await screen.findAllByRole('alert')).toHaveLength(3);
    expect(api.submitInquiry).not.toHaveBeenCalled();
  });

  it('says that nothing was sent when the site is static', async () => {
    api.submitInquiry.mockResolvedValue({ delivered: false });
    render(<InquiryModal onClose={() => {}} />);
    await fillAndSubmit();
    expect(await screen.findByText(/內容不會寄出/)).toBeTruthy();
    expect(api.submitInquiry).toHaveBeenCalledWith({
      name: '小明',
      email: 'ming@example.com',
      message: '影片無法播放',
    });
  });

  it('keeps the form open and shows the error when submitting fails', async () => {
    api.submitInquiry.mockRejectedValue(new Error('請求失敗'));
    render(<InquiryModal onClose={() => {}} />);
    await fillAndSubmit();
    expect(await screen.findByText('請求失敗')).toBeTruthy();
    expect(screen.getByLabelText('稱呼').value).toBe('小明');
  });
});
