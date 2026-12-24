const BASE_URL = '/api';

// 登入過期時通知 AuthContext 清除畫面上的登入狀態
export const SESSION_EXPIRED = 'triangle:session-expired';

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED));
    throw new Error(data.message || '請求失敗');
  }

  return data;
}

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value);
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const serverApi = {
  getCourses(params) {
    return request(`/courses${buildQuery(params)}`);
  },

  getCourse(id) {
    return request(`/courses/${id}`);
  },

  getFaqCategories() {
    return request('/faqCategories');
  },

  submitInquiry(data) {
    return request('/inquiries', { method: 'POST', body: JSON.stringify(data) });
  },

  getQuizQuestions() {
    return request('/quizQuestions');
  },

  getTestimonials() {
    return request('/testimonials');
  },

  getThemes() {
    return request('/themes');
  },

  submitRecommend(answers) {
    return request('/recommend', {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  },

  getSession() {
    return request('/auth/session');
  },

  logout() {
    return request('/auth/logout', { method: 'POST' });
  },

  login(account, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ account, password }),
    });
  },

  register(data) {
    return request('/auth/register', { method: 'POST', body: JSON.stringify(data) });
  },

  socialLogin(provider) {
    return request('/auth/social', { method: 'POST', body: JSON.stringify({ provider }) });
  },

  requestPasswordReset(account) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ account }),
    });
  },

  resetPassword(data) {
    return request('/auth/reset-password', { method: 'POST', body: JSON.stringify(data) });
  },

  getPopularSearches() {
    return request('/popularSearches');
  },

  getCart() {
    return request('/cart');
  },

  addToCart(courseId) {
    return request('/cart', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  },

  removeFromCart(courseId) {
    return request(`/cart/${courseId}`, { method: 'DELETE' });
  },

  clearCart() {
    return request('/cart', { method: 'DELETE' });
  },

  mergeGuestCart() {
    return request('/cart/merge-guest', { method: 'POST' });
  },

  getProfile() {
    return request('/profile');
  },

  addLikeGoods(courseId) {
    return request('/likeGoods', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  },

  removeLikeGoods(courseId) {
    return request(`/likeGoods/${courseId}`, { method: 'DELETE' });
  },

  getCoupons() {
    return request('/coupons');
  },

  checkCoupon(code) {
    return request('/coupons/check', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  purchase(data) {
    return request('/purchase', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getPurchaseHistory() {
    return request('/purchaseHistory');
  },

  getPurchaseOne(id) {
    return request(`/purchaseHistory/${id}`);
  },

  updatePurchaseStatus(id, status) {
    return request(`/purchaseHistory/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getLearning(courseId) {
    return request(`/learning/${courseId}`);
  },

  saveProgress(courseId, data) {
    return request(`/learning/${courseId}/progress`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  recordStudy(courseId, seconds) {
    return request(`/learning/${courseId}/time`, {
      method: 'POST',
      body: JSON.stringify({ seconds }),
    });
  },

  saveReview(courseId, data) {
    return request(`/learning/${courseId}/review`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getDiscussions(courseId) {
    return request(`/learning/${courseId}/discussions`);
  },

  createDiscussion(courseId, data) {
    return request(`/learning/${courseId}/discussions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  addReply(courseId, discussionId, data) {
    return request(`/learning/${courseId}/discussions/${discussionId}/replies`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  getNotifications() {
    return request('/notifications');
  },

  markNotificationRead(id) {
    return request(`/notifications/${id}/read`, { method: 'PATCH' });
  },

  markAllNotificationsRead() {
    return request('/notifications/read-all', { method: 'PATCH' });
  },

  updateProfile(data) {
    return request('/settings/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  updatePassword(data) {
    return request('/settings/password', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getTeacherCourses() {
    return request('/teacher/courses');
  },

  createTeacherCourse(data) {
    return request('/teacher/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateTeacherCourse(id, data) {
    return request(`/teacher/courses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  submitTeacherCourse(id) {
    return request(`/teacher/courses/${id}/submit`, { method: 'POST' });
  },

  getTeacherCourseReviews(id) {
    return request(`/teacher/courses/${id}/reviews`);
  },

  uploadVideo(file) {
    return request('/media', {
      method: 'POST',
      headers: { 'Content-Type': file.type },
      body: file,
    });
  },

  getTeacherCourseStudents(id) {
    return request(`/teacher/courses/${id}/students`);
  },

  getAdminStats() {
    return request('/admin/stats');
  },

  getAdminCourses(params) {
    return request(`/admin/courses${buildQuery(params)}`);
  },

  reviewAdminCourse(id, data) {
    return request(`/admin/courses/${id}/review`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  updateCourseListing(id, data) {
    return request(`/admin/courses/${id}/listing`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getAdminOrders() {
    return request('/admin/orders');
  },

  updateAdminOrder(id, data) {
    return request(`/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getAdminCoupons() {
    return request('/admin/coupons');
  },

  createCoupon(data) {
    return request('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateCoupon(id, data) {
    return request(`/admin/coupons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getAdminUsers() {
    return request('/admin/users');
  },

  updateAdminUser(id, data) {
    return request(`/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getTags() {
    return request('/tags');
  },

  createTag(data) {
    return request('/admin/tags', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateTag(id, data) {
    return request(`/admin/tags/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteTag(id) {
    return request(`/admin/tags/${id}`, { method: 'DELETE' });
  },

  getAnnouncements() {
    return request('/admin/announcements');
  },

  createAnnouncement(data) {
    return request('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAnnouncement(id, data) {
    return request(`/admin/announcements/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  publishAnnouncement(id) {
    return request(`/admin/announcements/${id}/publish`, { method: 'POST' });
  },

  deleteAnnouncement(id) {
    return request(`/admin/announcements/${id}`, { method: 'DELETE' });
  },

  getPaymentMethods() {
    return request('/payment-methods');
  },

  getAdminPaymentMethods() {
    return request('/admin/payment-methods');
  },

  updatePaymentMethod(id, data) {
    return request(`/admin/payment-methods/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  getActiveAds() {
    return request('/active-ads');
  },

  getAdminAds() {
    return request('/admin/ads');
  },

  createAdminAd(data) {
    return request('/admin/ads', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  updateAdminAd(id, data) {
    return request(`/admin/ads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteAdminAd(id) {
    return request(`/admin/ads/${id}`, { method: 'DELETE' });
  },
};
