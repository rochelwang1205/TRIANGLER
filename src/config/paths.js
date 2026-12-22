export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '') || '';

export function publicAsset(path) {
  return `${import.meta.env.BASE_URL}${path}`;
}
