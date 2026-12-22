const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO_TYPES = ['video/mp4', 'video/webm'];
const MAX_VIDEO_MB = 200;
const COVER_WIDTH = 800;

export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
export const VIDEO_ACCEPT = VIDEO_TYPES.join(',');

export function checkVideoFile(file) {
  if (!VIDEO_TYPES.includes(file.type)) return '格式錯誤，請上傳 MP4 或 WebM 影片';
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) return `影片不能超過 ${MAX_VIDEO_MB} MB`;
  return null;
}

// 副檔名正確但內容損壞的檔案，要實際載入才會發現
export function readVideoDuration(file) {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const finish = (action) => {
      URL.revokeObjectURL(url);
      action();
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const { duration } = video;
      finish(() => resolve(Number.isFinite(duration) ? Math.round(duration) : 0));
    };
    video.onerror = () => finish(() => reject(new Error('格式錯誤，這個影片檔案無法播放')));
    video.src = url;
  });
}

// 封面縮小後直接隨課程資料儲存
export async function createCover(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('格式錯誤，請上傳 JPG、PNG 或 WebP 圖片');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('格式錯誤，這個圖片檔案無法開啟');
  }
  const scale = Math.min(1, COVER_WIDTH / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}
