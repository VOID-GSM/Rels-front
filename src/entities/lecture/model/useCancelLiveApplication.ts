import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { del } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LectureType } from "./types";

const cancelLiveApplication = (id: number): Promise<void> => {
  return del<void>(lectureUrl.cancelLiveApplication(id));
};

interface UseCancelLiveApplicationOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export const useCancelLiveApplication = (
  lectureId: number,
  options?: UseCancelLiveApplicationOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cancelLiveApplication(lectureId),
    onSuccess: () => {
      // 상세를 다시 받기 전에도 버튼과 인원이 바로 바뀌도록 먼저 고쳐 둡니다.
      queryClient.setQueryData<LectureType>(
        lectureQueryKeys.getOne(lectureId),
        (prev) => {
          if (!prev) return prev;
          // 수락 전 신청은 인원에 세지 않아서 빼지도 않습니다.
          if (prev.myLiveRequested) return { ...prev, myLiveRequested: false };
          return {
            ...prev,
            myLiveApplied: false,
            // 백엔드가 아직 인원을 안 주면 없는 값을 만들지 않습니다.
            ...(prev.liveApplicantCount !== undefined && {
              liveApplicantCount: Math.max(0, prev.liveApplicantCount - 1),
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
