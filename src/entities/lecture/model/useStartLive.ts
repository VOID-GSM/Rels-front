import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LiveMode, LiveStatusType } from "./types";

const startLive = (id: number, mode: LiveMode): Promise<LiveStatusType> => {
  return post<LiveStatusType, { mode: LiveMode }>(lectureUrl.startLive(id), {
    mode,
  });
};

interface UseStartLiveOptions {
  onSuccess?: (data: LiveStatusType) => void;
  onError?: (error: Error) => void;
}

/** 연사가 라이브를 켭니다. 이미 켜져 있으면 송출 방식(mode)만 바꿉니다. */
export const useStartLive = (
  lectureId: number,
  options?: UseStartLiveOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (mode: LiveMode) => startLive(lectureId, mode),
    onSuccess: (data) => {
      queryClient.setQueryData(lectureQueryKeys.getLive(lectureId), data);
      options?.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
};
