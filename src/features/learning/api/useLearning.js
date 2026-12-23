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
