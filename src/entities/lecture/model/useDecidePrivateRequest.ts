import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";

interface DecidePrivateRequestVariables {
  userId: number;
  accepted: boolean;
}

const decidePrivateRequest = (
  lectureId: number,
  { userId, accepted }: DecidePrivateRequestVariables,
): Promise<void> => {
  return post<void>(
    accepted
      ? lectureUrl.acceptPrivateRequest(lectureId, userId)
      : lectureUrl.rejectPrivateRequest(lectureId, userId),
  );
};

interface UseDecidePrivateRequestOptions {
  onSuccess?: (variables: DecidePrivateRequestVariables) => void;
  onError?: (error: Error, variables: DecidePrivateRequestVariables) => void;
}

/**
 * 사설 강연 신청을 수락하거나 거절합니다. 거절하면 신청이 지워집니다.
 * 요청에 좌석·라이브 구분이 없어서, 둘 다 신청한 사람은 서버가 좌석부터 처리합니다.
 */
export const useDecidePrivateRequest = (
  lectureId: number,
  options?: UseDecidePrivateRequestOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: DecidePrivateRequestVariables) =>
      decidePrivateRequest(lectureId, variables),
    onSuccess: (_, variables) => {
      options?.onSuccess?.(variables);
    },
    onError: (error: Error, variables) => {
      options?.onError?.(error, variables);
    },
    // 이미 취소된 신청이라 실패한 경우에도 목록을 맞춰야 해서 결과와 상관없이 새로 받습니다.
    // 수락 대기·명단·출석부·라이브 신청자 키가 모두 강연 상세 키 아래에 있어 함께 무효화됩니다.
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getOne(lectureId),
      });
      queryClient.invalidateQueries({ queryKey: lectureQueryKeys.getAll() });
    },
  });
};
