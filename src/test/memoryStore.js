export function createMemoryStore({ profiles = {}, details = {}, ...collections } = {}) {
  const data = { ...collections };
  return {
    list: (name) => data[name] ?? [],
    save: (name, items) => {
      data[name] = items;
    },
    getProfile: (userId) =>
      profiles[userId] ?? { userId, achievements: [], myCourses: [], savedCourses: [] },
    saveProfile: (profile) => {
      profiles[profile.userId] = profile;
    },
    getCourseDetail: (course) => details[course.id] ?? { units: [], reviews: [] },
  };
}
