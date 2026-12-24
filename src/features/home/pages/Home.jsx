import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdSection from '../components/AdSection';
import HeroCarousel from '../components/HeroCarousel';
import CourseCardWide from '@/features/courses/components/CourseCardWide';
import CourseGrid from '@/features/courses/components/CourseGrid';
import CourseCarousel from '@/features/courses/components/CourseCarousel';
import EmblaCarousel from '@/components/EmblaCarousel';
import Reveal from '@/components/Reveal';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { useAuth } from '@/features/auth/context/AuthContext';
import { getDashboardPath } from '@/features/auth/constants/roles';
import { CourseGridSkeleton } from '@/components/Skeleton';
import { useCourses } from '@/features/courses/api/useCourses';
import { useTestimonials } from '@/features/home/api/useTestimonials';
import { resolveCourses } from '@/features/courses/utils/courseImages';
import aboutBg from '@/assets/optimized/illustration/img_home-about-bg-lg.webp';
import reviewBg from '@/assets/optimized/illustration/img_home-review-bg-lg.webp';
import recommandImg from '@/assets/optimized/illustration/img_home-recommand-lg.webp';

const HOME_COURSE_COUNT = 6;

// 各區塊各自載入，一個失敗時不影響其他內容
function QueryContent({ query, children }) {
  if (query.isPending) return <CourseGridSkeleton count={3} />;
  if (query.error) {
    return (
      <div className="text-center" role="alert">
        <p>載入失敗：{query.error.message}</p>
        <button type="button" className="btn-outline" onClick={() => query.refetch()}>重新載入</button>
      </div>
    );
  }
  return children(query.data);
}

export default function Home() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const [showRegister, setShowRegister] = useState(false);
  const hotQuery = useCourses({ isHot: true });
  const testQuery = useCourses({ dept: '檢定英文' });
  const dailyQuery = useCourses({ dept: '生活英文' });
  const testimonialsQuery = useTestimonials();

  return (
    <main className="home-page">
      <HeroCarousel />
      <AdSection />

      <section className="about-section">
        <img src={aboutBg} alt="" loading="lazy" className="about-section__bg" aria-hidden="true" />
        <Reveal className="container">
          <div className="about-section__deco about-section__deco--top" aria-hidden="true">▲</div>
          <h2 className="section-title">關於我們</h2>
          <div className="about-card">
            <h3>Triangle makes Perfect !</h3>
            <p>
              Triangle 是一個專為現代人設計的線上英文學習平台。我們相信，學習不應該是枯燥的背誦，
              而應該是充滿樂趣和成就感的旅程。
            </p>
            <p>
              我們運用遺忘曲線和間隔重複的科學原理，幫助你在最適合的時間複習，
              讓記憶更持久。無論你是忙碌的上班族還是積極的學生，
              Triangle 都能為你量身打造最適合的學習計畫。
            </p>
          </div>
          <div className="about-section__deco about-section__deco--bottom" aria-hidden="true">▼</div>
        </Reveal>
      </section>

      <section className="recommend-banner">
        <Reveal className="container">
          <div className="recommend-banner__card">
            <div className="recommend-banner__image">
              <img src={recommandImg} alt="客製化課程推薦" className="float-y" />
            </div>
            <div className="recommend-banner__text">
              <h3>客製化課程推薦</h3>
              <p>免費、免註冊。推薦適合您的課程與學習建議！</p>
              <Link to="/recommend" className="btn-yellow">立即體驗</Link>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="popular-section">
        <Reveal className="container">
          <h2 className="section-title">熱門課程</h2>
          <QueryContent query={hotQuery}>
            {(courses) => (
              <CourseCarousel className="popular-carousel">
                {resolveCourses(courses).map((course) => (
                  <CourseCardWide key={course.id} course={course} />
                ))}
              </CourseCarousel>
            )}
          </QueryContent>
        </Reveal>
      </section>

      <section className="course-grid-section">
        <Reveal className="container">
          <h2 className="section-title">檢定英文</h2>
          <QueryContent query={testQuery}>
            {(courses) => <CourseGrid courses={resolveCourses(courses.slice(0, HOME_COURSE_COUNT))} />}
          </QueryContent>
          <p className="more-link"><Link to="/explore?theme=test">更多課程</Link></p>
        </Reveal>
      </section>

      <section className="course-grid-section">
        <Reveal className="container">
          <h2 className="section-title">生活英文</h2>
          <QueryContent query={dailyQuery}>
            {(courses) => <CourseGrid courses={resolveCourses(courses.slice(0, HOME_COURSE_COUNT))} />}
          </QueryContent>
          <p className="more-link"><Link to="/explore?theme=life">更多課程</Link></p>
        </Reveal>
      </section>

      <section className="review-section">
        <img src={reviewBg} alt="" loading="lazy" className="review-section__bg" aria-hidden="true" />
        <Reveal className="container">
          <h2 className="section-title">學員好評</h2>
          <QueryContent query={testimonialsQuery}>
            {(testimonials) => (
              <EmblaCarousel
                className="review-carousel"
                autoplayDelay={5000}
                options={{
                  slidesToScroll: 3,
                  breakpoints: {
                    '(max-width: 576px)': { slidesToScroll: 1 },
                  },
                }}
              >
                {testimonials.map((item) => (
                  <div key={item.id} className="review-card d-flex flex-column">
                    <div className="d-lg-flex justify-content-between">
                      <h6 className="review-card__name">{item.name}</h6>
                      <div className="review-card__stars">
                        {'★'.repeat(item.rating)}{'☆'.repeat(5 - item.rating)}
                      </div>
                    </div>
                    {item.title && <p className="review-card__headline fw-bold">{item.title}</p>}
                    <p>{item.text}</p>
                  </div>
                ))}
              </EmblaCarousel>
            )}
          </QueryContent>
        </Reveal>
      </section>

      <section className="cta-section">
        <Reveal className="container text-center">
          <h2>現在加入 Triangle 學習！</h2>
          {isLoggedIn ? (
            <Link to="/explore" className="btn-yellow btn-yellow--lg">尋找課程</Link>
          ) : (
            <button
              type="button"
              className="btn-yellow btn-yellow--lg"
              onClick={() => setShowRegister(true)}
            >
              立即註冊
            </button>
          )}
        </Reveal>
      </section>

      <AuthLoginModal
        initialModal="register"
        show={showRegister}
        onClose={() => setShowRegister(false)}
        onSuccess={(user) => navigate(getDashboardPath(user.role))}
      />
    </main>
  );
}
