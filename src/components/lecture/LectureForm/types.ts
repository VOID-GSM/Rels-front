import type { UserSummary } from "@/entities/user";
import type { GradeKey } from "@/shared/lib/gradeCapacity";
import type { LectureDurationMinutes } from "@/constants/lecture";
import type { LiveMode } from "@/entities/lecture";

export interface LectureFormValues {
  title: string;
  description: string;
  capacityMode: "total" | "grade";
  totalCapacity: string;
  grade1: string;
  grade2: string;
  grade3: string;
  lectureLocation: string;
  lectureDate: string;
  lectureTime: string;
  /** 진행 시간(분). 시작 + 진행 시간이 지나면 강연이 자동으로 종료됩니다. */
  durationMinutes: LectureDurationMinutes;
  /** "YYYY-MM-DDTHH:mm". 사용자가 고른 로컬 시각 그대로입니다. */
  applicationDeadline: string;
  /**
   * 신청 시작 시각을 직접 정할지. 끄면 학생회가 수락한 날 16:20부터 받습니다.
   * 넘기지 않으면 applicationOpenAt이 있는지로 정합니다.
   */
  useCustomOpenAt?: boolean;
  /** "YYYY-MM-DDTHH:mm". useCustomOpenAt일 때만 보냅니다. */
  applicationOpenAt: string;
  /** 개설자를 뺀, 함께 진행하는 사람들. */
  speakers: UserSummary[];
  /** 표시용 중점 학년입니다. 신청은 모든 학년이 할 수 있습니다. */
  focusGrades: GradeKey[];
  /** 발표 분류 태그. 최대 5개, 1개당 10자입니다. */
  tags: string[];
  /**
   * 사전질문을 받을지. 수정 화면에서 값을 모르면(승인 대기 목록처럼 응답에 없으면)
   * 넘기지 않습니다. 그러면 설정을 숨기고 요청에서도 빼서 서버 값을 그대로 둡니다.
   */
  preQuestionEnabled?: boolean;
  /**
   * 라이브 송출 방식. 새로 만들 때는 기본값(캠 + 화면 공유)으로 시작합니다.
   * 수정인데 서버가 값을 주지 않으면 넘기지 않습니다. 그러면 선택 영역을 숨기고 요청에서도 뺍니다.
   */
  liveMode?: LiveMode;
  /**
   * 라이브로만 진행할지. 수정인데 서버가 값을 주지 않으면 넘기지 않습니다.
   * 그러면 선택 영역을 숨기고 요청에서도 뺍니다.
   */
  liveOnly?: boolean;
}

export interface LectureFormData {
  title: string;
  description: string;
  totalCapacity?: number | null;
  capacityByGrade?: { "1": number; "2": number; "3": number } | null;
  lectureLocation?: string | null;
  lectureDate?: string | null;
  lectureTime?: string | null;
  /**
   * 특별 강연은 서버가 계산해 주지 않아서 생성·수정 모두 보내야 합니다.
   * 정규 릴스는 일정을 서버가 정하므로 날짜·시간·신청 기간·진행 시간을 모두 뺍니다.
   */
  applicationDeadline?: string | null;
  /** null이면 서버가 수락한 날 16:20 규칙으로 엽니다. */
  applicationOpenAt?: string | null;
  speakerIds?: number[];
  preQuestionEnabled?: boolean;
  durationMinutes?: number;
  /** 중점 학년 숫자 배열. 빈 배열이면 전 학년 대상입니다. */
  targetGrades?: number[];
  tags?: string[];
  liveMode?: LiveMode;
  liveOnly?: boolean;
}

export type FormErrors = {
  title?: string;
  description?: string;
  totalCapacity?: string;
  grade1?: string;
  grade2?: string;
  grade3?: string;
  lectureLocation?: string;
  lectureDate?: string;
  lectureTime?: string;
  applicationDeadline?: string;
  applicationOpenAt?: string;
  focusGrades?: string;
};
