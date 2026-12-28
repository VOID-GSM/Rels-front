import type {
  LectureApprovalStateType,
  LectureStatusType,
  LectureType,
  RawLectureStatusType,
} from "./types";
import { parseLocalDateTime } from "@/shared/lib/serverDateTime";

/**
 * 개설이 확정되는 인원. 일반 강연은 현장(좌석 확정) 인원만, 라이브 전용 강연은
 * 라이브 신청 인원만 셉니다. 둘을 합치지 않습니다.
 */
const MIN_CONFIRMED_COUNT = 10;
/** 사설 강연은 수락된 사람이 좌석이든 라이브든 한 명만 있어도 열립니다. */
const PRIVATE_MIN_CONFIRMED_COUNT = 1;
/** 진행 시간이 없는 예전 응답은 서버 기본값처럼 60분으로 봅니다. */
const DEFAULT_DURATION_MINUTES = 60;

/**
 * 승인 상태를 화면이 쓰는 값으로 나눕니다. 서버는 거절을 따로 표시하지 않고
 * PENDING에 사유만 남기므로, 사유가 있는 PENDING을 거절로 봅니다.
 * 승인 상태가 없는 예전 응답은 공개된 강연으로 봅니다.
 */
export const getLectureApprovalState = (
  lecture: Pick<LectureType, "approvalStatus" | "rejectionReason">,
): LectureApprovalStateType => {
  if (lecture.approvalStatus === "EXPIRED") return "expired";
  if (lecture.approvalStatus === "PENDING") {
    return lecture.rejectionReason?.trim() ? "rejected" : "pending";
  }
  return "approved";
};

/**
 * 강연이 끝나는 시각. 서버가 계산한 lectureEndDateTime을 먼저 쓰고, 없으면
 * 시작 시각 + 진행 시간으로 셉니다. 시작 시각을 모르면 null입니다.
 */
const getLectureEndTime = (
  lecture: Pick<
    LectureType,
    "lectureDate" | "lectureTime" | "durationMinutes" | "lectureEndDateTime"
  >,
): number | null => {
  const end = parseLocalDateTime(lecture.lectureEndDateTime);
  if (end) return end.getTime();

  if (!lecture.lectureDate || !lecture.lectureTime) return null;
  const start = new Date(`${lecture.lectureDate}T${lecture.lectureTime}`);
  if (Number.isNaN(start.getTime())) return null;

  const minutes = lecture.durationMinutes ?? DEFAULT_DURATION_MINUTES;
  return start.getTime() + minutes * 60 * 1000;
};

/**
 * 백엔드 enum 이름을 화면이 쓰는 이름으로 옮깁니다. 지금은 CLOSE -> CLOSED 하나뿐입니다.
 * 서버가 이름을 또 바꾸거나 새 상태를 추가하면 여기만 고치면 됩니다.
 */
const SERVER_STATUS_ALIAS: Record<string, LectureStatusType> = {
  CLOSE: "CLOSED",
};

/**
 * 서버가 준 상태를 화면이 아는 상태로 바꿉니다. 모르는 값이 오면 종료로 두는 대신
 * 그대로 흘려보내지 않고 OPEN으로 떨어뜨립니다. 상태 맵에 없는 키가 그대로 넘어가면
 * 배지를 그리다 화면 전체가 죽기 때문입니다.
 */
export const normalizeLectureStatus = (
  status: RawLectureStatusType | string,
): LectureStatusType => {
  if (status in SERVER_STATUS_ALIAS) return SERVER_STATUS_ALIAS[status];
  if (
    status === "OPEN" ||
    status === "CONFIRMED" ||
    status === "CLOSED" ||
    status === "UNCONFIRMED"
  ) {
    return status;
  }
  return "OPEN";
};

export const getDisplayLectureStatus = (
  lecture: Pick<
    LectureType,
    | "lectureStatus"
    | "applicationDeadline"
    | "enrolledCount"
    | "lectureDate"
    | "lectureTime"
    | "durationMinutes"
    | "lectureEndDateTime"
    | "confirmed"
    | "liveOnly"
    | "liveApplicantCount"
    | "lectureType"
  >,
): LectureStatusType => {
  const lectureStatus = normalizeLectureStatus(lecture.lectureStatus);

  if (lectureStatus === "CLOSED") return lectureStatus;

  // 서버는 끝나는 시각이 지나면 자동으로 종료합니다. 목록을 다시 받기 전에도 맞게 보이도록
  // 화면에서도 같은 시각으로 판단합니다.
  const endTime = getLectureEndTime(lecture);
  if (endTime !== null && endTime < Date.now()) return "CLOSED";

  if (lectureStatus !== "OPEN") return lectureStatus;
  // 한 번 확정되면 인원이 줄어도 풀리지 않으므로 지금 인원보다 확정 여부가 먼저입니다.
  if (lecture.confirmed) return "CONFIRMED";
  if (!lecture.applicationDeadline) return lectureStatus;

  const deadline = new Date(lecture.applicationDeadline);
  if (Number.isNaN(deadline.getTime())) return lectureStatus;

  // 목록 응답에는 라이브 신청 수가 없습니다. 위에서 확정이 아니었으므로 못 채운 것으로 봅니다.
  // 라이브 신청 수에는 좌석이 확정된 사람도 들어 있어서 사설 강연은 둘 중 큰 쪽이 전체입니다.
  const isPrivate = lecture.lectureType === "PRIVATE";
  const liveCount = lecture.liveApplicantCount ?? 0;
  const confirmingCount = isPrivate
    ? Math.max(lecture.enrolledCount, liveCount)
    : lecture.liveOnly
      ? liveCount
      : lecture.enrolledCount;

  if (
    deadline.getTime() < Date.now() &&
    confirmingCount <
      (isPrivate ? PRIVATE_MIN_CONFIRMED_COUNT : MIN_CONFIRMED_COUNT)
  ) {
    return "UNCONFIRMED";
  }

  return lectureStatus;
};
