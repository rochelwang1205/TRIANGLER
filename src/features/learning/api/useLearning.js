import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/api';
import { queryKeys } from '@/lib/react-query/queryKeys';

export function useLearning(courseId, options = {}) {
  return useQuery({
    queryKey: queryKeys.learning(courseId),
    queryFn: () => api.getLearning(courseId),
    retry: false,
    ...options,
  });
}

export function useSaveProgress(courseId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.saveProgress(courseId, data),
    onSuccess: ({ completedLessons }) => {
      queryClient.setQueryData(queryKeys.learning(courseId), (current) =>
        current ? { ...current, completedLessons } : current
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.profile });
    },
  });
}

const STUDY_SECONDS = 30;

// 學習頁顯示在畫面上時，每 30 秒記錄一次學習時間；漏記一次不影響上課，不顯示錯誤
export function useStudyTimer(courseId, enabled) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      api
        .recordStudy(courseId, STUDY_SECONDS)
        .then(() =>
          queryClient.invalidateQueries({ queryKey: queryKeys.profile, refetchType: 'none' })
        )
        .catch(() => {});
    }, STUDY_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [courseId, enabled, queryClient]);
}

export function useSaveReview(courseId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.saveReview(courseId, data),
    onSuccess: (myReview) => {
      queryClient.setQueryData(queryKeys.learning(courseId), (current) =>
        current ? { ...current, myReview } : current
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all });
    },
  });
}

export function useDiscussions(courseId, options = {}) {
  return useQuery({
    queryKey: queryKeys.discussions(courseId),
    queryFn: () => api.getDiscussions(courseId),
    ...options,
  });
}

export function useCreateDiscussion(courseId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.createDiscussion(courseId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.discussions(courseId) }),
  });
}

export function useAddReply(courseId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ discussionId, text }) => api.addReply(courseId, discussionId, { text }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.discussions(courseId) }),
  });
}
