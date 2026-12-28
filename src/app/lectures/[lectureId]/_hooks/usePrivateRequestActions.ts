import { useState } from "react";
import { toast } from "sonner";
import { useDecidePrivateRequest } from "@/entities/lecture";
import type { PrivateLectureRequest } from "@/entities/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

/**
 * 사설 강연 신청의 수락·거절을 묶습니다. 거절하면 신청이 지워져서 한 번 더 묻습니다.
 */
export function usePrivateRequestActions(lectureId: number) {
  const [rejectTarget, setRejectTarget] =
    useState<PrivateLectureRequest | null>(null);
  const {
    mutate: decide,
    isPending,
    variables,
  } = useDecidePrivateRequest(lectureId, {
    onSuccess: ({ accepted }) => {
      setRejectTarget(null);
      toast.success(accepted ? "신청을 수락했습니다." : "신청을 거절했습니다.");
    },
    onError: (error) => {
      setRejectTarget(null);
      // 정원이 찼거나 이미 취소된 신청이면 서버가 까닭을 알려 줍니다.
      toast.error(getApiErrorMessage(error, { preferServerMessage: true }));
    },
  });

  return {
    accept: ({ userId }: PrivateLectureRequest) =>
      decide({ userId, accepted: true }),
    decidingUserId: isPending ? (variables?.userId ?? null) : null,
    rejectTarget,
    requestReject: setRejectTarget,
    cancelReject: () => setRejectTarget(null),
    confirmReject: () => {
      if (rejectTarget) {
        decide({ userId: rejectTarget.userId, accepted: false });
      }
    },
    isPending,
  };
}
