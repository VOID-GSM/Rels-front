import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { PreQuestion } from "./types";

interface UseCreatePreQuestionOptions {
  onSuccess?: (preQuestion: PreQuestion) => void;
  onError?: (error: Error) => void;
}

/**
 * 사전질문을 남깁니다. 사전질문을 받는 강연에서, 수강이 확정된 학생만 강연 시작 전까지
 * 쓸 수 있습니다. 내용은 200자까지입니다.
 */
export const useCreatePreQuestion = (
  lectureId: number,
  options?: UseCreatePreQuestionOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) =>
      post<PreQuestion, { content: string }>(
        lectureUrl.createPreQuestion(lectureId),
        { content },
      ),
    onSuccess: (preQuestion) => {
      // 전체 목록과 내 목록 키가 같은 앞부분을 써서 한 번에 갱신됩니다.
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getPreQuestions(lectureId),
      });
      options?.onSuccess?.(preQuestion);
    },
    onError: (error: Error) => options?.onError?.(error),
  });
};
