import {
  formatEnrollmentOpenAt,
  getLectureEnrollmentOpenAt,
} from "@/shared/lib/enrollmentWindow";
import { formatWeekdayTime } from "@/shared/lib/formatLectureSchedule";
import { parseLocalDateTime } from "@/shared/lib/serverDateTime";
import { getDisplayLectureStatus, getLectureApprovalState } from "./status";
import type { ApplicationPhaseType, LectureType } from "./types";

/** 정규 릴스인지. 유형이 없는 예전 응답은 일정을 직접 정하는 특별 강연처럼 다룹니다. */
export const isRegularLecture = (
  lecture: Pick<LectureType, "lectureType">,
): boolean => lecture.lectureType === "REGULAR";

/** 학생회 승인 없이 열고, 개설자가 신청을 수락하는 사설 강연인지. */
export const isPrivateLecture = (
  lecture: Pick<LectureType, "lectureType">,
): boolean => lecture.lectureType === "PRIVATE";

const isPast = (value?: string | null): boolean => {
  const date = parseLocalDateTime(value);
  return date !== null && date.getTime() <= Date.now();
};

/**
 * 지금 신청 단계입니다. 서버가 준 단계에서 시작해, 화면을 열어 둔 사이 지나간 시각만큼만
 * 앞으로 넘깁니다. 뒤로는 돌리지 않으므로, 1차 마감까지 확정되지 않아 CLOSED가 된 강연은
 * 월요일에 추가 모집 시각이 지나도 CLOSED로 남습니다.
 * 단계를 내려주지 않는 예전 응답이면 null입니다.
 */
export const getApplicationPhase = (
  lecture: LectureType,
): ApplicationPhaseType | null => {
  let phase = lecture.applicationPhase ?? null;
  if (isPrivateLecture(lecture)) {
    if (phase === "BEFORE_OPEN" && isPast(lecture.applicationOpenAt)) {
      phase = "FIRST";
    }
    if (phase === "FIRST" && isPast(lecture.applicationDeadline)) {
      phase = "CLOSED";
    }
    return phase;
  }
  if (!isRegularLecture(lecture)) return phase;
  if (getLectureApprovalState(lecture) !== "approved") return phase;

  if (phase === "BEFORE_OPEN" && isPast(lecture.applicationOpenAt)) {
    phase = "FIRST";
  }
  if (phase === "FIRST" && isPast(lecture.applicationDeadline)) {
    phase = lecture.confirmed ? "LOCKED" : "CLOSED";
  }
  if (phase === "LOCKED" && isPast(lecture.additionalOpenAt)) {
    phase = "ADDITIONAL";
  }
  if (phase === "ADDITIONAL" && isPast(lecture.additionalDeadline)) {
    phase = "CLOSED";
  }
  return phase;
};

/**
 * 목록과 상세에서 배지 옆에 붙이는 신청 단계 문구입니다.
 * 공개 전이거나 끝난 강연은 배지가 이미 상태를 말하고 있어서 null입니다.
 */
export const getApplicationPhaseLabel = (
  lecture: LectureType,
): string | null => {
  if (getLectureApprovalState(lecture) !== "approved") return null;
  if (getDisplayLectureStatus(lecture) === "CLOSED") return null;

  const isRegular = isRegularLecture(lecture);
  switch (getApplicationPhase(lecture)) {
    case "BEFORE_OPEN": {
      if (isRegular) return `${formatWeekdayTime(lecture.applicationOpenAt)} 오픈`;
      // 특별 강연은 몇 주 뒤에 열릴 수도 있어서 요일만으로는 알 수 없습니다.
      const openAt = getLectureEnrollmentOpenAt(lecture);
      return openAt ? `${formatEnrollmentOpenAt(openAt)} 오픈` : null;
    }
    case "FIRST":
      return isRegular ? "1차 신청 중" : "신청 중";
    case "LOCKED":
      return `추가 모집 대기 (${formatWeekdayTime(lecture.additionalOpenAt)})`;
    case "ADDITIONAL":
      return "추가 모집 중";
    case "CLOSED":
      return "마감";
    default:
      return null;
  }
};

export interface ApplicationWindow {
  phase: ApplicationPhaseType;
  /** 좌석·라이브 신청을 받는 기간인지. 정규 릴스는 1차와 추가 모집, 사설 강연은 마감 전까지입니다. */
  isOpen: boolean;
  /** 신청을 못 받을 때 버튼 자리에 쓰는 문구 */
  closedLabel: string | null;
  /**
   * 이미 신청한 사람에게 왜 취소할 수 없는지 알리는 문구. 사설 강연은 확정된 좌석에만
   * 해당하고, 수락 대기 중인 신청과 라이브 신청은 마감 뒤에도 취소할 수 있습니다.
   */
  cancelNotice: string | null;
  /** 다음에 단계가 바뀌는 시각. 더 바뀔 일이 없으면 null입니다. */
  next: {
    at: string;
    label: string;
    endedLabel: string;
    /** 신청이 닫히는 시각이면 true, 열리는 시각이면 false */
    isDeadline: boolean;
  } | null;
}

/**
 * 기간이 아니면 신청을 아예 받지 않는 강연(정규 릴스·사설 강연)의 신청 창구 상태입니다.
 * 홈과 상세가 같은 문구와 규칙을 씁니다. 특별 강연은 마감 뒤에도 대기로 받으므로 null이고,
 * 그때는 기존 신청 시작·마감 규칙을 따릅니다.
 */
export const getApplicationWindow = (
  lecture: LectureType,
): ApplicationWindow | null => {
  const isPrivate = isPrivateLecture(lecture);
  if (!isRegularLecture(lecture) && !isPrivate) return null;

  const phase = getApplicationPhase(lecture) ?? "CLOSED";
  const toNext = (
    at: string | null | undefined,
    label: string,
    endedLabel: string,
    isDeadline: boolean,
  ) => (at ? { at, label, endedLabel, isDeadline } : null);

  switch (phase) {
    case "BEFORE_OPEN": {
      const openAt = parseLocalDateTime(lecture.applicationOpenAt);
      return {
        phase,
        isOpen: false,
        closedLabel: openAt
          ? `${formatEnrollmentOpenAt(openAt)}부터 신청`
          : "신청 시작 전",
        cancelNotice: "신청 기간에만 취소할 수 있습니다.",
        next: toNext(
          lecture.applicationOpenAt,
          "신청 시작까지",
          "신청 시작",
          false,
        ),
      };
    }
    case "FIRST":
      return {
        phase,
        isOpen: true,
        closedLabel: null,
        cancelNotice: null,
        next: toNext(
          lecture.applicationDeadline,
          isPrivate ? "신청 마감까지" : "1차 신청 마감까지",
          "신청 마감",
          true,
        ),
      };
    case "LOCKED": {
      const openText = formatWeekdayTime(lecture.additionalOpenAt);
      return {
        phase,
        isOpen: false,
        closedLabel: `추가 모집 대기 (${openText})`,
        cancelNotice: `추가 모집이 열리는 ${openText}부터 취소할 수 있습니다.`,
        next: toNext(
          lecture.additionalOpenAt,
          "추가 모집 시작까지",
          "추가 모집 시작",
          false,
        ),
      };
    }
    case "ADDITIONAL":
      return {
        phase,
        isOpen: true,
        closedLabel: null,
        cancelNotice: null,
        next: toNext(
          lecture.additionalDeadline,
          "추가 모집 마감까지",
          "신청 마감",
          true,
        ),
      };
    case "CLOSED":
      return {
        phase,
        isOpen: false,
        closedLabel: "신청 마감",
        cancelNotice: isPrivate
          ? "마감되어 취소할 수 없습니다."
          : "신청 기간이 끝나 취소할 수 없습니다.",
        next: null,
      };
  }
};
