import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/api';
import { queryKeys } from '@/lib/react-query/queryKeys';

export function useAdminStats(options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: () => api.getAdminStats(),
    ...options,
  });
}

export function useAdminCourses(params = {}, options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.courses(params),
    queryFn: () => api.getAdminCourses(params),
    ...options,
  });
}

export function useReviewCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }) => api.reviewAdminCourse(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all });
    },
  });
}

export function useAdminOrders(options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.orders,
    queryFn: () => api.getAdminOrders(),
    ...options,
  });
}

export function useUpdateAdminOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => api.updateAdminOrder(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders });
    },
  });
}

export function useAdminUsers(options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.users,
    queryFn: () => api.getAdminUsers(),
    ...options,
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.updateAdminUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.users });
    },
  });
}

export function useAdminAds(options = {}) {
  return useQuery({
    queryKey: queryKeys.admin.ads,
    queryFn: () => api.getAdminAds(),
    ...options,
  });
}

export function useCreateAdminAd() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.createAdminAd(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.ads });
      queryClient.invalidateQueries({ queryKey: queryKeys.ads });
    },
  });
}

export function useUpdateAdminAd() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.updateAdminAd(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.ads });
      queryClient.invalidateQueries({ queryKey: queryKeys.ads });
    },
  });
}

export function useDeleteAdminAd() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteAdminAd(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.ads });
      queryClient.invalidateQueries({ queryKey: queryKeys.ads });
    },
  });
}

function useAdminMutation(mutationFn, ...keys) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
  });
}

export function useUpdateListing() {
  return useAdminMutation(
    ({ id, ...data }) => api.updateCourseListing(id, data),
    ['admin', 'courses'],
    queryKeys.courses.all
  );
}

export function useSaveTag() {
  return useAdminMutation(
    ({ id, ...data }) => (id ? api.updateTag(id, data) : api.createTag(data)),
    queryKeys.tags
  );
}

export function useDeleteTag() {
  return useAdminMutation(
    (id) => api.deleteTag(id),
    queryKeys.tags,
    ['admin', 'courses'],
    queryKeys.courses.all
  );
}

export function useAnnouncements() {
  return useQuery({
    queryKey: queryKeys.admin.announcements,
    queryFn: () => api.getAnnouncements(),
  });
}

export function useSaveAnnouncement() {
  return useAdminMutation(
    ({ id, ...data }) => (id ? api.updateAnnouncement(id, data) : api.createAnnouncement(data)),
    queryKeys.admin.announcements
  );
}

export function usePublishAnnouncement() {
  return useAdminMutation(
    (id) => api.publishAnnouncement(id),
    queryKeys.admin.announcements,
    queryKeys.notifications
  );
}

export function useDeleteAnnouncement() {
  return useAdminMutation((id) => api.deleteAnnouncement(id), queryKeys.admin.announcements);
}

export function useAdminPaymentMethods() {
  return useQuery({
    queryKey: queryKeys.admin.paymentMethods,
    queryFn: () => api.getAdminPaymentMethods(),
  });
}

export function useUpdatePaymentMethod() {
  return useAdminMutation(
    ({ id, ...data }) => api.updatePaymentMethod(id, data),
    queryKeys.admin.paymentMethods,
    queryKeys.paymentMethods
  );
}

export function useAdminCoupons() {
  return useQuery({
    queryKey: queryKeys.admin.coupons,
    queryFn: () => api.getAdminCoupons(),
  });
}

export function useSaveCoupon() {
  return useAdminMutation(
    ({ id, ...data }) => (id ? api.updateCoupon(id, data) : api.createCoupon(data)),
    queryKeys.admin.coupons,
    ['coupons']
  );
}
