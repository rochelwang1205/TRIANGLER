import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import CourseCardWide from '../components/CourseCardWide';
import CourseCarousel from '../components/CourseCarousel';
import CourseGrid from '../components/CourseGrid';
import SearchFilter from '../components/SearchFilter';
import { CourseGridSkeleton } from '@/components/Skeleton';
import {
  useCourses,
  useThemes,
  usePopularSearches,
} from '@/features/courses/api/useCourses';
import { resolveCourses, themeIcons, THEME_TAG_MAP, SORT_PARAMS } from '../utils/courseImages';
import { applyExploreFilters } from '../utils/courseFilters';
import { buildExploreSearch, parseExploreParams } from '../utils/exploreParams';
import recommandImg from '@/assets/optimized/illustration/img_home-recommand-lg.webp';

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { id: 'latest', label: '最新' },
  { id: 'popular', label: '最熱門' },
  { id: 'price', label: '價格最佳' },
];

function CourseResults({ courses, onClear }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (courses.length === 0) {
    return (
      <div className="explore-empty">
        <p>找不到符合條件的課程</p>
        <button type="button" className="btn-outline" onClick={onClear}>清除搜尋條件</button>
      </div>
    );
  }

  return (
    <>
      <CourseGrid courses={courses.slice(0, visibleCount)} />
      {visibleCount < courses.length && (
        <p className="more-link">
          <button type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
            更多課程
          </button>
        </p>
      )}
    </>
  );
}

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const filters = useMemo(
    () => parseExploreParams(new URLSearchParams(searchKey)),
    [searchKey]
  );

  const updateFilters = (changes) =>
    setSearchParams(buildExploreSearch({ ...filters, ...changes }), { replace: true });

  const { data: themes = [] } = useThemes();
  const { data: hotSearches = [] } = usePopularSearches();
  const { data: hotData = [] } = useCourses({ isHot: true });

  const courseParams = useMemo(() => {
    const params = { ...(SORT_PARAMS[filters.sort] ?? SORT_PARAMS.latest) };
    const tag = THEME_TAG_MAP[filters.theme];
    if (tag) params.tag = tag;
    if (filters.q) params.q = filters.q;
    return params;
  }, [filters]);

  const {
    data: exploreData = [],
    isPending: loading,
    error,
  } = useCourses(courseParams);

  const hotCourses = useMemo(() => resolveCourses(hotData), [hotData]);
  const exploreCourses = useMemo(
    () => applyExploreFilters(resolveCourses(exploreData), filters),
    [exploreData, filters]
  );

  return (
    <main className="explore-page">
      <div className="container">
        <h1 className="page-title">尋找課程</h1>

        <div className="explore-recommend">
          <div className="explore-recommend__image">
            <img src={recommandImg} alt="" />
          </div>
          <div className="explore-recommend__text">
            <h3>客製化課程推薦</h3>
            <p>免費、免註冊。推薦適合您的課程與學習建議！</p>
            <Link to="/recommend" className="btn-yellow">立即體驗</Link>
          </div>
        </div>

        <SearchFilter
          filters={filters}
          onChange={updateFilters}
          onSearch={(q) => updateFilters({ q })}
          hotSearches={hotSearches.length ? hotSearches : undefined}
        />

        {error && <p>載入失敗：{error.message}</p>}

        <section className="popular-section">
          <h2 className="section-title">熱門課程</h2>
          <CourseCarousel className="popular-carousel">
            {hotCourses.map((course) => (
              <CourseCardWide key={course.id} course={course} />
            ))}
          </CourseCarousel>
        </section>

        <section className="theme-section">
          <h2 className="section-title">主題</h2>
          <div className="theme-grid">
            {themes.map((theme) => (
              <button
                key={theme.id}
                type="button"
                className={`theme-btn ${filters.theme === theme.id ? 'theme-btn--active' : ''}`}
                aria-pressed={filters.theme === theme.id}
                onClick={() => updateFilters({ theme: theme.id })}
              >
                {themeIcons[theme.id] && <img src={themeIcons[theme.id]} alt="" />}
                <span>{theme.label === 'ALL' ? '全部' : theme.label}</span>
              </button>
            ))}
          </div>
          <div className="sort-filters">
            {SORT_OPTIONS.map((sort, idx) => (
              <span key={sort.id}>
                {idx > 0 && <span className="sort-divider">|</span>}
                <button
                  type="button"
                  className={filters.sort === sort.id ? 'active' : ''}
                  aria-pressed={filters.sort === sort.id}
                  onClick={() => updateFilters({ sort: sort.id })}
                >
                  {sort.label}
                </button>
              </span>
            ))}
          </div>
        </section>

        <section className="course-grid-section">
          {loading && <CourseGridSkeleton />}
          {!loading && !error && (
            <CourseResults
              key={searchKey}
              courses={exploreCourses}
              onClear={() => setSearchParams('', { replace: true })}
            />
          )}
        </section>
      </div>
    </main>
  );
}
