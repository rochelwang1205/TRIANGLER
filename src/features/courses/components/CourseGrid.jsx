import CourseCard from './CourseCard';
import CourseCardRow from './CourseCardRow';

// 桌機顯示卡片格線，手機改為橫式列表
export default function CourseGrid({ courses }) {
  return (
    <>
      <div className="course-grid course-grid--desktop">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
      <div className="course-list-mobile">
        {courses.map((course) => (
          <CourseCardRow key={course.id} course={course} />
        ))}
      </div>
    </>
  );
}
