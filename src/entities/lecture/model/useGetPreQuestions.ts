import { useQuery } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { PreQuestion } from "./types";

/**
 * 강연의 사전질문 전체. 연사와 학생회만 볼 수 있고, 그 밖의 사람은 403입니다.
 * 서버가 수강이 확정된 학생의 질문만 골라 줍니다.
 */
export const useGetPreQuestions = (
  lectureId: number,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  return useQuery({
    queryKey: lectureQueryKeys.getPreQuestions(lectureId),
    queryFn: () => get<PreQuestion[]>(lectureUrl.getPreQuestions(lectureId)),
    enabled: !!lectureId && enabled,
    staleTime: 0,
    retry: false,
  });
};
