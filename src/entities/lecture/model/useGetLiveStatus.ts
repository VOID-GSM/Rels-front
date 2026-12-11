import { useQuery } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LiveStatusType } from "./types";

/** 방송 시작·종료를 알아채려고 이 간격으로 다시 묻습니다. */
const LIVE_STATUS_POLL_MS = 12000;

const getLiveStatus = (id: number): Promise<LiveStatusType> => {
  return get<LiveStatusType>(lectureUrl.getLive(id));
};

export const useGetLiveStatus = (
  lectureId: number,
  options?: { enabled?: boolean },
) => {
  return useQuery({
    queryKey: lectureQueryKeys.getLive(lectureId),
    queryFn: () => getLiveStatus(lectureId),
    enabled: !!lectureId && (options?.enabled ?? true),
    refetchInterval: LIVE_STATUS_POLL_MS,
    // 탭을 다시 보면 바로 최신 상태로 맞춥니다.
    refetchOnWindowFocus: true,
    retry: false,
  });
};
