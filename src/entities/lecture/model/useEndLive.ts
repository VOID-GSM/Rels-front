import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LiveStatusType } from "./types";

const endLive = (id: number): Promise<LiveStatusType> => {
  return post<LiveStatusType>(lectureUrl.endLive(id));
};

interface UseEndLiveOptions {
  onSuccess?: (data: LiveStatusType) => void;
  onError?: (error: Error) => void;
}

/** 연사나 학생회가 라이브를 끕니다. 서버가 방을 닫아 보던 사람도 나가게 됩니다. */
export const useEndLive = (lectureId: number, options?: UseEndLiveOptions) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => endLive(lectureId),
    onSuccess: (data) => {
      queryClient.setQueryData(lectureQueryKeys.getLive(lectureId), data);
      options?.onSuccess?.(data);
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
};
