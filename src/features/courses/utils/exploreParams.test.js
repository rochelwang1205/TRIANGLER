import { describe, it, expect } from 'vitest';
import { buildExploreSearch, parseExploreParams } from '@/features/courses/utils/exploreParams';

describe('exploreParams', () => {
  it('falls back to defaults for an empty query string', () => {
    expect(parseExploreParams(new URLSearchParams(''))).toEqual({
      q: '',
      theme: 'all',
      sort: 'latest',
      types: [],
      themes: [],
      levels: [],
      prices: [],
    });
  });

  it('omits default values from the URL', () => {
    expect(buildExploreSearch({ q: ' ', theme: 'all', sort: 'latest', types: [] })).toBe('');
  });

  it('round-trips every filter', () => {
    const filters = {
      q: '商務英文',
      theme: 'business',
      sort: 'price',
      types: ['影音課', '直播課'],
      themes: ['商務英文'],
      levels: ['B1', 'B2'],
      prices: ['$1,000 - 3,000'],
    };
    expect(parseExploreParams(new URLSearchParams(buildExploreSearch(filters)))).toEqual(filters);
  });
});
