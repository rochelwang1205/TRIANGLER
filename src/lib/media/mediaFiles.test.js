import { describe, it, expect } from 'vitest';
import { checkVideoFile } from './mediaFiles';

describe('checkVideoFile', () => {
  it('accepts MP4 and WebM within the size limit only', () => {
    expect(checkVideoFile({ type: 'video/mp4', size: 1000 })).toBeNull();
    expect(checkVideoFile({ type: 'video/webm', size: 1000 })).toBeNull();
    expect(checkVideoFile({ type: 'application/pdf', size: 1000 })).toMatch('格式錯誤');
    expect(checkVideoFile({ type: 'video/mp4', size: 201 * 1024 * 1024 })).toMatch('200 MB');
  });
});
