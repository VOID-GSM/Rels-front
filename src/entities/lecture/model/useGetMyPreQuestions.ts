import { useQuery } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { PreQuestion } from "./types";

/** 내가 이 강연에 남긴 사전질문. 학생은 남의 질문을 볼 수 없어서 이것만 씁니다. */
export const useGetMyPreQuestions = (
  lectureId: number,
  { enabled = true }: { enabled?: boolean } = {},
) => {
  return useQuery({
    queryKey: lectureQueryKeys.getMyPreQuestions(lectureId),
    queryFn: () => get<PreQuestion[]>(lectureUrl.getMyPreQuestions(lectureId)),
    enabled: !!lectureId && enabled,
    staleTime: 0,
    retry: false,
  });
};
