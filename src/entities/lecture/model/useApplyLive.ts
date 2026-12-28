import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LectureType } from "./types";

// 응답 모양이 아직 정해지지 않아 본문은 쓰지 않습니다.
const applyLive = (id: number): Promise<void> => {
  return post<void>(lectureUrl.applyLive(id));
};

interface UseApplyLiveOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export const useApplyLive = (
  lectureId: number,
  options?: UseApplyLiveOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => applyLive(lectureId),
    onSuccess: () => {
      // 상세를 다시 받기 전에도 버튼과 인원이 바로 바뀌도록 먼저 고쳐 둡니다.
      queryClient.setQueryData<LectureType>(
        lectureQueryKeys.getOne(lectureId),
        (prev) => {
          if (!prev) return prev;
          // 사설 강연은 개설자가 수락해야 확정되고, 그전에는 인원에도 세지 않습니다.
          if (prev.lectureType === "PRIVATE") {
            return { ...prev, myLiveRequested: true };
          }
          return {
            ...prev,
            myLiveApplied: true,
            // 백엔드가 아직 인원을 안 주면 없는 값을 만들지 않습니다.
            ...(prev.liveApplicantCount !== undefined && {
              liveApplicantCount: prev.liveApplicantCount + 1,
            }),
          };
        },
      );
      queryClient.invalidateQueries({ queryKey: lectureQueryKeys.getOne(lectureId) });
      // getLive 아래에 신청자 목록 키가 있어 함께 무효화됩니다.
      queryClient.invalidateQueries({ queryKey: lectureQueryKeys.getLive(lectureId) });
      queryClient.invalidateQueries({ queryKey: lectureQueryKeys.getMyEnrollments() });
      options?.onSuccess?.();
    },
    onError: (error: Error) => {
      options?.onError?.(error);
    },
  });
};
