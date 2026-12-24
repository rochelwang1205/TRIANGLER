import { isLive } from './common.js';

const isTrue = (value) => value === true || value === 'true';

// 前台只列出已上架的課程；指定 status 時改為依狀態篩選
export function filterCourses(courses, params = {}) {
  const keyword = params.q ? String(params.q).toLowerCase() : '';
  const result = courses.filter(
    (course) =>
      (params.status ? course.status === params.status : isLive(course)) &&
      (!params.teacherId || course.teacherId === Number(params.teacherId)) &&
      (params.isHot === undefined || params.isHot === '' || course.isHot === isTrue(params.isHot)) &&
      (!params.dept || course.dept === params.dept) &&
      (!params.tag || course.tag === params.tag) &&
      (!params.level || course.level === params.level) &&
      (!keyword ||
        [course.title, course.author, course.dept].some((text) =>
          text.toLowerCase().includes(keyword)
        ))
  );

  const { _sort: sort, _order: order } = params;
  if (!sort) return result;
  const direction = order === 'desc' ? -1 : 1;
  return result.sort((a, b) => {
    if (a[sort] === b[sort]) return 0;
    return a[sort] < b[sort] ? -direction : direction;
  });
}
