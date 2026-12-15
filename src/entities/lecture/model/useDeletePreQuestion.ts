import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { del } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";

interface UseDeletePreQuestionOptions {
  onSuccess?: (preQuestionId: number) => void;
  onError?: (error: Error, preQuestionId: number) => void;
}

/**
 * 사전질문을 지웁니다. 작성자는 강연 시작 전까지, 학생회는 언제든 지울 수 있습니다.
 */
export const useDeletePreQuestion = (
  lectureId: number,
  options?: UseDeletePreQuestionOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (preQuestionId: number) =>
      del<void>(lectureUrl.deletePreQuestion(lectureId, preQuestionId)),
    onSuccess: (_, preQuestionId) => {
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getPreQuestions(lectureId),
      });
      options?.onSuccess?.(preQuestionId);
    },
    onError: (error: Error, preQuestionId) =>
      options?.onError?.(error, preQuestionId),
  });
};
