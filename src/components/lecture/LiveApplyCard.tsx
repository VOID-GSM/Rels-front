"use client";

import Button from "@/components/common/Button";
import Camera from "@/assets/svg/Camera";

export interface LiveApplyCardProps {
  /** 라이브 신청 인원(수강 확정자 포함). 정원은 없습니다. undefined면 인원 줄을 숨김 */
  applicantCount?: number;
  /** 수강 확정(ENROLLED)이라 이미 포함된 학생 */
  isEnrolled: boolean;
  isApplied: boolean;
  /** 사설 강연에서 개설자의 수락을 기다리는 중 */
  isRequested?: boolean;
  /** 신청해도 개설자가 수락해야 볼 수 있는 강연(사설 강연) */
  needsAcceptance?: boolean;
  /** 지금은 신청할 수 없는 까닭. 있으면 신청 버튼 대신 보여 줍니다. */
  blockedNotice?: string | null;
  /** 강연이 끝나 더 이상 신청할 수 없음 */
  isClosed: boolean;
  onApply: () => void;
  onCancel: () => void;
  isPending: boolean;
  /**
   * 신청 기간이 아닐 때 버튼 자리에 쓰는 문구. 취소까지 막히는 강연이면 cancelNotice로
   * 이미 신청한 사람에게 까닭을 알려 주고, 없으면 취소 버튼을 그대로 둡니다.
   */
  closedLabel?: string | null;
  cancelNotice?: string | null;
  /** 라이브로만 진행하는 강연이면 "자리가 없어도" 같은 안내가 맞지 않습니다. */
  liveOnly?: boolean;
}

/**
 * 자리 신청과 따로 받는 라이브 시청 신청입니다. 정원이 없어서 게이지 없이
 * 인원만 보여 줍니다.
 */
export default function LiveApplyCard({
  applicantCount,
  isEnrolled,
  isApplied: isAccepted,
  isRequested = false,
  needsAcceptance = false,
  blockedNotice,
  isClosed,
  onApply,
  onCancel,
  isPending,
  closedLabel,
  cancelNotice,
  liveOnly = false,
}: LiveApplyCardProps) {
  // 수락을 기다리는 신청도 취소할 수 있어서 신청한 상태로 함께 다룹니다.
  const isApplied = isAccepted || isRequested;
  const appliedNotice = (
    <p className="rounded-xl bg-main-soft py-2.5 text-center text-sm font-bold text-gray-900">
      {isRequested
        ? "라이브 수락 대기 중입니다"
        : needsAcceptance
          ? "라이브 신청이 확정되었습니다"
          : "라이브를 신청했습니다"}
    </p>
  );

  // 수강 확정자는 서버가 자동으로 넣어 두므로 따로 신청·취소할 수 없습니다.
  const action = isEnrolled ? (
    <p className="rounded-xl bg-gray-50 py-2.5 text-center text-sm text-gray-600">
      강연을 신청해서 라이브도 볼 수 있습니다.
    </p>
  ) : isClosed ? (
    isApplied ? (
      appliedNotice
    ) : (
      <p className="text-center text-xs text-gray-500">
        강연이 끝나 라이브 신청을 받지 않습니다.
      </p>
    )
  ) : closedLabel && (cancelNotice || !isApplied) ? (
    isApplied ? (
      <>
        {appliedNotice}
        <p className="text-center text-xs text-gray-500">{cancelNotice}</p>
      </>
    ) : (
      <Button variant="waiting" disabled className="w-full py-3">
        {closedLabel}
      </Button>
    )
  ) : isApplied ? (
    <>
      {appliedNotice}
      <Button
        variant="cancel"
        onClick={onCancel}
        disabled={isPending}
        className="w-full py-3"
      >
        {isPending ? "취소하는 중" : "라이브 신청 취소"}
      </Button>
      {isRequested && (
        <p className="text-center text-xs text-gray-500">
          개설자가 수락하면 라이브를 볼 수 있습니다.
        </p>
      )}
    </>
  ) : blockedNotice ? (
    <p className="text-center text-xs text-gray-500">{blockedNotice}</p>
  ) : (
    <Button onClick={onApply} disabled={isPending} className="w-full py-3">
      {isPending ? "신청하는 중" : "라이브 신청"}
    </Button>
  );

  return (
    <section className="flex w-full flex-col gap-4 rounded-2xl bg-surface p-5 shadow-e2">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <span className="text-main">
            <Camera />
          </span>
          <h2 className="text-sm font-bold text-gray-900">라이브로 보기</h2>
          {applicantCount !== undefined && (
            <span className="tnum ml-auto text-xs text-gray-500">
              {applicantCount}명 신청
            </span>
          )}
        </div>
        <p className="text-xs text-gray-600">
          {liveOnly
            ? "라이브로만 진행하는 강연입니다. 신청 인원 제한은 없습니다."
            : "자리가 없어도 라이브로 강연을 볼 수 있습니다. 신청 인원 제한은 없습니다."}
          {needsAcceptance && " 개설자가 수락해야 확정됩니다."}
        </p>
      </div>

      <div className="flex flex-col gap-2">{action}</div>
    </section>
  );
}
