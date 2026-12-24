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
    hashPassword: (password) => `hashed:${password}`,
    verifyPassword: (password, hash) => hash === `hashed:${password}`,
    hashToken: (token) => `hashed:${token}`,
    getCourseDetail: (course) => details[course.id] ?? { units: [], reviews: [] },
  };
}
