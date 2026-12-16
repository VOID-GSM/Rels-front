import { useQuery } from "@tanstack/react-query";
import { signupRequestQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { signupRequestUrl } from "@/shared/api/apiUrls";
import type { SignupRequestType, SignupStatusType } from "./types";

// 서버가 오래된 신청 순으로 정렬해 배열 그대로 내려주므로 다시 정렬하지 않습니다.
const getSignupRequests = async (
  status: SignupStatusType,
): Promise<SignupRequestType[]> => {
  const res = await get<SignupRequestType[]>(signupRequestUrl.getAll(), {
    params: { status },
  });
  return res ?? [];
};

interface UseGetSignupRequestsOptions {
  /** 학생회가 아닌 계정은 요청 자체를 보내지 않습니다. */
  enabled?: boolean;
}

export const useGetSignupRequests = (
  status: SignupStatusType,
  options?: UseGetSignupRequestsOptions,
) => {
  return useQuery({
    queryKey: signupRequestQueryKeys.getAll(status),
    queryFn: () => getSignupRequests(status),
    enabled: options?.enabled ?? true,
    staleTime: 0,
    retry: false,
  });
};
