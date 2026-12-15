import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { patch } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { PreQuestion } from "./types";

interface UpdatePreQuestionVariables {
  preQuestionId: number;
  content: string;
}

interface UseUpdatePreQuestionOptions {
  onSuccess?: (preQuestion: PreQuestion) => void;
  onError?: (error: Error) => void;
}

/** 내가 남긴 사전질문을 고칩니다. 강연 시작 전까지만 됩니다. */
export const useUpdatePreQuestion = (
  lectureId: number,
  options?: UseUpdatePreQuestionOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ preQuestionId, content }: UpdatePreQuestionVariables) =>
      patch<PreQuestion, { content: string }>(
        lectureUrl.updatePreQuestion(lectureId, preQuestionId),
        { content },
      ),
    onSuccess: (preQuestion) => {
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getPreQuestions(lectureId),
      });
      options?.onSuccess?.(preQuestion);
    },
    onError: (error: Error) => options?.onError?.(error),
  });
};
