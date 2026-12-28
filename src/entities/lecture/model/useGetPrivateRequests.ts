import { useQuery } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { PrivateLectureRequest } from "./types";

const getPrivateRequests = (id: number): Promise<PrivateLectureRequest[]> => {
  return get<PrivateLectureRequest[]>(lectureUrl.getPrivateRequests(id));
};

/** 사설 강연의 수락 대기 신청. 개설자와 학생회만 볼 수 있고, 서버가 신청 순으로 줍니다. */
export const useGetPrivateRequests = (
  id: number,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: lectureQueryKeys.getPrivateRequests(id),
    queryFn: () => getPrivateRequests(id),
    enabled: !!id && (options?.enabled ?? true),
    staleTime: 0,
    retry: false,
  });
};
