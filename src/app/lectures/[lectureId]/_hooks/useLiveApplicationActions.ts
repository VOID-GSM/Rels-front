import { toast } from "sonner";
import { useApplyLive, useCancelLiveApplication } from "@/entities/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

const showLiveApplicationError = (error: Error, fallback: string) =>
  toast.error(
    getApiErrorMessage(error, {
      preferServerMessage: true,
      statusMessages: { 400: fallback, 409: fallback },
    }) || fallback,
  );

/**
 * 강연 상세의 라이브 시청 신청·취소를 묶습니다. 결과 토스트를 여기서 띄웁니다.
 */
export function useLiveApplicationActions(lectureId: number) {
  const { mutate: apply, isPending: isApplying } = useApplyLive(lectureId, {
    onSuccess: () =>
      toast.success(
        "라이브를 신청했습니다. 강연 시작 10분 전부터 볼 수 있습니다.",
      ),
    onError: (error) =>
      showLiveApplicationError(error, "라이브를 신청하지 못했습니다."),
  });

  const { mutate: cancel, isPending: isCancelling } = useCancelLiveApplication(
    lectureId,
    {
      onSuccess: () => toast.success("라이브 신청을 취소했습니다."),
      onError: (error) =>
        showLiveApplicationError(error, "라이브 신청을 취소하지 못했습니다."),
    },
  );

  return {
    apply: () => apply(),
    cancel: () => cancel(),
    isPending: isApplying || isCancelling,
  };
}
