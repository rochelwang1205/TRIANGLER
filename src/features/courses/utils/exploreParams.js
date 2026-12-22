const LIST_KEYS = { types: 'type', themes: 'dept', levels: 'level', prices: 'price' };

// 尋找課程的搜尋條件都放在網址上，才能從其他頁面連結、分享與重新整理
export function parseExploreParams(searchParams) {
  const filters = {
    q: searchParams.get('q') ?? '',
    theme: searchParams.get('theme') ?? 'all',
    sort: searchParams.get('sort') ?? 'latest',
  };
  Object.entries(LIST_KEYS).forEach(([key, param]) => {
    filters[key] = searchParams.getAll(param);
  });
  return filters;
}

export function buildExploreSearch(filters) {
  const params = new URLSearchParams();
  const q = filters.q?.trim();
  if (q) params.set('q', q);
  if (filters.theme && filters.theme !== 'all') params.set('theme', filters.theme);
  if (filters.sort && filters.sort !== 'latest') params.set('sort', filters.sort);
  Object.entries(LIST_KEYS).forEach(([key, param]) => {
    filters[key]?.forEach((value) => params.append(param, value));
  });
  return params.toString();
}
