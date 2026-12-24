import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MdExpandMore, MdStar, MdStarOutline } from 'react-icons/md';
import { RiShoppingBag4Line } from 'react-icons/ri';
import { resolveCourse } from '../utils/courseImages';
import { buildExploreSearch } from '../utils/exploreParams';
import { useCourse, useCourses, useToggleLike } from '@/features/courses/api/useCourses';
import { useProfile } from '@/features/profile/api/useProfile';
import { useCart } from '@/features/cart/context/CartContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import CourseTags from '../components/CourseTags';
import CourseCard from '../components/CourseCard';
import SearchFilter from '../components/SearchFilter';
import AuthLoginModal from '@/features/auth/components/AuthLoginModal';
import { formatTitle } from '@/components/PageTitle';
import VideoPlayer from '@/components/VideoPlayer';
import LoadingScreen from '@/components/LoadingScreen';

function UnitItem({ unit, open, onToggle }) {
  if (!unit.items?.length) {
    return (
      <div className="unit-item">
        <div className="unit-item__header">{unit.title}</div>
      </div>
    );
  }

  return (
    <div className={`unit-item ${open ? 'unit-item--open' : ''}`}>
      <button type="button" className="unit-item__header" aria-expanded={open} onClick={onToggle}>
        <span>{unit.title}</span>
        <MdExpandMore size={24} />
      </button>
      {open && (
        <ul className="unit-item__body">
          {unit.items.map((item, idx) => <li key={idx}>{item}</li>)}
        </ul>
      )}
    </div>
  );
}

function CourseContent({ id }) {
  const navigate = useNavigate();
  const [openUnit, setOpenUnit] = useState(1);
  const [cartMsg, setCartMsg] = useState(null);
  const [likeMsg, setLikeMsg] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const { addItem } = useCart();
  const { isLoggedIn } = useAuth();

  const { data: courseData, isPending: courseLoading, error: courseError } = useCourse(id);
  const { data: relatedData = [] } = useCourses(
    { _sort: 'students', _order: 'desc' },
    { enabled: Boolean(id) }
  );
  const { data: profile } = useProfile({ enabled: isLoggedIn && Boolean(courseData) });
  const toggleLike = useToggleLike();

  const course = courseData ? resolveCourse(courseData) : null;
  const related = useMemo(
    () =>
      relatedData
        .filter((item) => item.id !== Number(id))
        .slice(0, 3)
        .map(resolveCourse),
    [relatedData, id]
  );
  const isSaved =
    profile?.savedCourses.some((item) => item.courseId === course?.id) ?? false;

  const isEnrolled =
    profile?.myCourses.some((item) => item.courseId === course?.id) ?? false;

  useEffect(() => {
    if (courseData) document.title = formatTitle(courseData.title);
  }, [courseData]);

  const handleAddCart = async () => {
    const err = await addItem(course);
    setCartMsg(err || '已加入購物車');
    setTimeout(() => setCartMsg(null), 2000);
  };

  const handleToggleLike = async () => {
    if (!isLoggedIn) {
      setShowLogin(true);
      return;
    }

    try {
      await toggleLike.mutateAsync({ courseId: course.id, isSaved });
      setLikeMsg(isSaved ? '已取消收藏' : '已加入收藏');
      setTimeout(() => setLikeMsg(null), 2000);
    } catch (err) {
      setLikeMsg(err.message);
      setTimeout(() => setLikeMsg(null), 2000);
    }
  };

  if (courseLoading) {
    return (
      <main className="course-detail-page">
        <LoadingScreen />
      </main>
    );
  }

  if (courseError || !course) {
    return (
      <main className="course-detail-page">
        <div className="container">
          <p>{courseError?.message || '找不到課程'}</p>
          <p className="more-link"><Link to="/explore">返回課程列表</Link></p>
        </div>
      </main>
    );
  }

  const descriptionParagraphs = Array.isArray(course.description)
    ? course.description
    : course.description
      ? [course.description]
      : [];

  return (
    <main className="course-detail-page">
      <div className="container">
        <SearchFilter
          filters={{}}
          onChange={(filters) => navigate(`/explore?${buildExploreSearch(filters)}`)}
          onSearch={(q) => navigate(`/explore?${buildExploreSearch({ q })}`)}
        />

        <section className="course-hero">
          <div className="course-hero__image">
            <img src={course.image} alt={course.title} />
          </div>
          <div className="course-hero__info">
            <h1>{course.title}</h1>
            <div className="course-hero__tags">
              <span className="tag tag--yellow">{course.courseType || '影音課'}</span>
              <span className="tag tag--blue">{course.level}</span>
              <CourseTags ids={course.tagIds} />
            </div>
            <p className="course-hero__author">{course.author}</p>
            <p className="course-hero__dept">{course.dept}</p>
            <p className="course-hero__price">$ {course.price.toLocaleString()}</p>
            <div className="course-hero__actions">
              <button
                type="button"
                className={`btn-outline btn-outline--sm ${isSaved ? 'btn-outline--active' : ''}`}
                onClick={handleToggleLike}
                disabled={toggleLike.isPending}
              >
                {isSaved ? <MdStar size={18} /> : <MdStarOutline size={18} />}
                {isSaved ? '已收藏' : '收藏'}
              </button>
              {isEnrolled ? (
                <Link to={`/learn/${course.id}`} className="btn-primary btn-primary--sm">開始上課</Link>
              ) : (
                <button type="button" className="btn-outline btn-outline--sm" onClick={handleAddCart}>
                  <RiShoppingBag4Line size={18} /> 加入購物車
                </button>
              )}
            </div>
            {cartMsg && <p className="course-hero__msg" role="status">{cartMsg}</p>}
            {likeMsg && <p className="course-hero__msg" role="status">{likeMsg}</p>}
          </div>
        </section>

        <section className="course-stats">
          <div className="course-stat"><span>📖</span><p>章節：{course.chapters || '—'}</p></div>
          <div className="course-stat"><span>⏱</span><p>時長：{course.duration || '—'}</p></div>
          <div className="course-stat"><span>👥</span><p>修課人數：{course.students} 人已購買</p></div>
        </section>

        <section className="course-section">
          <h2>課程介紹</h2>
          <div className="course-intro-box">
            {descriptionParagraphs.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </section>

        {course.previewVideo && (
          <section className="course-section">
            <h2>課程預覽</h2>
            <div className="lesson-player course-preview">
              <VideoPlayer url={course.previewVideo} label={`${course.title} 預覽影片`} />
            </div>
          </section>
        )}

        <section className="course-section">
          <h2>單元</h2>
          <div className="unit-accordion">
            {(course.units || []).map((unit) => (
              <UnitItem
                key={unit.id}
                unit={unit}
                open={openUnit === unit.id}
                onToggle={() => setOpenUnit(openUnit === unit.id ? null : unit.id)}
              />
            ))}
          </div>
        </section>

        <section className="course-section">
          <h2>學員評價</h2>
          {!course.reviews?.length && <p>還沒有學員評價這門課</p>}
          <div className="review-grid">
            {(course.reviews || []).map((r, i) => (
              <div key={i} className="review-card">
                <h6>{r.name}</h6>
                {r.title && <p className="review-card__title">{r.title}</p>}
                <div className="review-card__stars" role="img" aria-label={`滿意度 ${r.rating} 分`}>
                  {'★'.repeat(r.rating)}
                </div>
                {r.recommend && <p>推薦度 {r.recommend} / 5</p>}
                <p>{r.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="course-section">
          <h2>猜你喜歡</h2>
          <div className="course-grid course-grid--3">
            {related.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
          <p className="more-link"><Link to="/explore">更多課程</Link></p>
        </section>
      </div>

      <AuthLoginModal
        show={showLogin}
        onClose={() => setShowLogin(false)}
        onSuccess={() => setShowLogin(false)}
      />
    </main>
  );
}

// 換課程時重新掛載，展開的單元、提示訊息與影片狀態才不會留到下一門課
export default function CourseDetail() {
  const { id } = useParams();
  return <CourseContent key={id} id={id} />;
}
