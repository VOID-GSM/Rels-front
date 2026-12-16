import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signupRequestQueryKeys } from "@/shared/api/queryKeys";
import { patch } from "@/shared/api";
import { signupRequestUrl } from "@/shared/api/apiUrls";
import type { SignupDecisionReqType, SignupRequestType } from "./types";

type DecideSignupRequestVariables = { userId: number } & SignupDecisionReqType;

const decideSignupRequest = ({
  userId,
  ...body
}: DecideSignupRequestVariables): Promise<SignupRequestType> => {
  return patch<SignupRequestType, SignupDecisionReqType>(
    signupRequestUrl.decide(userId),
    body,
  );
};

interface UseDecideSignupRequestOptions {
  onSuccess?: (
    data: SignupRequestType,
    variables: DecideSignupRequestVariables,
  ) => void;
  onError?: (error: Error, variables: DecideSignupRequestVariables) => void;
}

export const useDecideSignupRequest = (
  options?: UseDecideSignupRequestOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: decideSignupRequest,
    onSuccess: async (data, variables) => {
      // 처리된 신청은 대기 목록에서 빠지고 승인·거절 목록으로 옮겨 갑니다.
      // 목록을 다시 받은 뒤에 알려야, 그 사이 처리한 카드의 버튼이 다시 눌리지 않습니다.
      await queryClient.invalidateQueries({
        queryKey: signupRequestQueryKeys.all,
      });
      options?.onSuccess?.(data, variables);
    },
    onError: (error: Error, variables) => {
      options?.onError?.(error, variables);
    },
  });
};
