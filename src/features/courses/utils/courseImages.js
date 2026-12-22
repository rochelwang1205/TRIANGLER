import imgCourseAll from '@/assets/optimized/illustration/img_course-all.webp';
import imgCourseLife from '@/assets/optimized/illustration/img_course-life.webp';
import imgCourseTravel from '@/assets/optimized/illustration/img_course-travel.webp';
import imgCourseBusiness from '@/assets/optimized/illustration/img_course-business.webp';
import imgCourseAcademic from '@/assets/optimized/illustration/img_course-academic.webp';
import imgCourseTest from '@/assets/optimized/illustration/img_course-test.webp';
import imgCourseIssue from '@/assets/optimized/illustration/img_course-issue.webp';
import imgCourseOther from '@/assets/optimized/illustration/img_course-other.webp';

const courseImages = import.meta.glob('@/assets/optimized/courses/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});

// db.json 的圖片路徑（/images/courses/hot-1.png）→ 打包後的 WebP 網址
const courseImageMap = Object.fromEntries(
  Object.entries(courseImages).map(([file, url]) => {
    const name = file.split('/').pop().replace(/\.webp$/, '');
    return [`/images/courses/${name}.png`, url];
  })
);

export const themeIcons = {
  all: imgCourseAll,
  life: imgCourseLife,
  travel: imgCourseTravel,
  business: imgCourseBusiness,
  academic: imgCourseAcademic,
  test: imgCourseTest,
  language: imgCourseIssue,
  other: imgCourseOther,
};

export const THEME_TAG_MAP = {
  all: null,
  life: '生活',
  travel: '旅遊',
  business: '商務',
  academic: '學術',
  test: '檢定',
  language: '語言',
  other: '其他',
};

export const SORT_PARAMS = {
  latest: { _sort: 'createdAt', _order: 'desc' },
  popular: { _sort: 'students', _order: 'desc' },
  price: { _sort: 'price', _order: 'asc' },
};

export function resolveCourseImage(imagePath) {
  return courseImageMap[imagePath] || imagePath;
}

export function resolveCourse(course) {
  return {
    ...course,
    image: resolveCourseImage(course.image),
  };
}

export function resolveCourses(courses) {
  return courses.map(resolveCourse);
}
