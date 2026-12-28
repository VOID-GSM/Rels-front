export type LectureStatusType = "OPEN" | "CONFIRMED" | "CLOSED" | "UNCONFIRMED";

/**
 * 서버가 실제로 내려주는 상태값입니다. 백엔드 enum은 CLOSED가 아니라 CLOSE라서,
 * 화면에 쓰기 전에 normalizeLectureStatus로 LectureStatusType에 맞춰 옮깁니다.
 * 원본을 그대로 상태 맵의 키로 쓰면 값이 없어 화면이 통째로 죽습니다.
 */
export type RawLectureStatusType = LectureStatusType | "CLOSE";

/**
 * 내 신청 상태. 신청하지 않았으면 서버가 null로 내려줍니다.
 * REJECTED는 대기자였다가 학생회가 거절한 경우입니다.
 * REQUESTED는 사설 강연에서 개설자의 수락을 기다리는 중입니다. 거절되면 신청이 지워져 null이 됩니다.
 */
export type EnrollmentStatusType =
  | "ENROLLED"
  | "WAITING"
  | "REJECTED"
  | "REQUESTED";

/** 함께 강연하는 사람들. 서버가 개설자까지 포함해서 내려줍니다. */
export interface LectureSpeaker {
  userId: number;
  name: string;
  studentNumber: string;
}

/** 대기자 한 명에 대한 수락/거절. */
export interface EnrollmentDecisionRequest {
  approved: boolean;
}

export interface EnrollmentApplicant {
  userId: number;
  name: string;
  studentNumber: string;
  requestedAt: string;
}

/**
 * 사설 강연에서 개설자의 수락을 기다리는 신청 하나 (GET /api/lectures/{id}/requests).
 * 한 사람이 좌석과 라이브를 둘 다 신청하면 두 줄로 옵니다.
 */
export interface PrivateLectureRequest {
  userId: number;
  name: string;
  /** 선생님·졸업생이면 null입니다. */
  studentNumber: string | null;
  type: "SEAT" | "LIVE";
  requestedAt: string | null;
}

/**
 * 라이브 시청 신청자 한 명 (GET /api/lectures/{id}/live/applications).
 * appliedAt은 서버가 찍는 오프셋 없는 UTC라 parseServerDateTime으로 읽습니다.
 */
export interface LiveApplicant {
  userId: number;
  name: string;
  /** 선생님·졸업생이면 null입니다. */
  studentNumber: string | null;
  /** 좌석 신청으로 수강 확정돼 자동 포함된 사람 */
  enrolled: boolean;
  /** 수강 확정으로 자동 포함된 사람은 비어 올 수 있습니다. */
  appliedAt: string | null;
}

/**
 * 학생회 승인 상태. 학생이 강연을 만들면 PENDING으로 시작합니다.
 * 거절을 뜻하는 값은 없습니다. 거절된 강연은 PENDING인 채로 rejectionReason이 채워집니다.
 * EXPIRED는 정규 릴스가 승인 마감(목 16:20)까지 승인되지 않아 그 주에 못 열린 상태입니다.
 */
export type LectureApprovalStatusType = "PENDING" | "APPROVED" | "EXPIRED";

/** 화면이 쓰는 승인 상태. PENDING을 사유가 있는지로 대기와 거절로 나눈 값입니다. */
export type LectureApprovalStateType =
  | "pending"
  | "rejected"
  | "approved"
  | "expired";

/**
 * 승인·거절 요청. 거절은 PENDING에 사유를 담아 보냅니다.
 * 사유가 비면 서버에 거절한 흔적이 남지 않아서 반드시 채웁니다.
 */
export type LectureApprovalRequest =
  | { approvalStatus: "APPROVED" }
  | { approvalStatus: "PENDING"; rejectionReason: string };

export type AttendanceStatusType = "NONE" | "ATTENDED" | "ABSENT" | "LATE";

/** 출석부 한 줄. attendedAt은 아직 확인 전이면 비어 있습니다. */
export interface LectureAttendance {
  userId: number;
  name: string;
  studentNumber: string;
  attendanceStatus: AttendanceStatusType;
  attendedAt: string | null;
}

export interface AttendanceUpdate {
  userId: number;
  attendanceStatus: AttendanceStatusType;
}

export interface LectureEnrollmentsType {
  lectureId: number;
  enrolled: EnrollmentApplicant[];
  waiting: EnrollmentApplicant[];
  /** 거절된 신청. 개설자와 학생회에게만 내려오고, 그 외에는 빈 배열입니다. */
  rejected: EnrollmentApplicant[];
}

export interface MyEnrolledLecture {
  lectureId: number;
  title: string;
  lectureStatus: RawLectureStatusType;
  /** 라이브만 신청한 목록에서는 "LIVE", 사설 강연의 수락 전이면 "LIVE_REQUESTED"입니다. */
  enrollmentStatus: EnrollmentStatusType | string;
  creatorName: string;
  creatorStudentNumber?: string;
  lectureLocation: string | null;
  lectureDate: string | null;
  lectureTime: string | null;
  applicationDeadline: string | null;
  requestedAt: string;
}

export interface MyCreatedLecture {
  lectureId: number;
  title: string;
  /** 내가 개설자인지. false면 연사자로 참여하는 강연입니다. */
  creator?: boolean;
  lectureStatus: RawLectureStatusType;
  approvalStatus?: LectureApprovalStatusType;
  /** 학생회가 거절하며 남긴 사유. 거절되지 않았으면 비어 있습니다. */
  rejectionReason?: string | null;
  lectureLocation: string | null;
  lectureDate: string | null;
  lectureTime: string | null;
  applicationDeadline: string | null;
  createdAt: string;
}

export interface MyLectureEnrollmentsType {
  enrolledLectures: MyEnrolledLecture[];
  createdLectures: MyCreatedLecture[];
  /** 라이브만 신청한 강연. 백엔드 응답에 아직 없어서, 없으면 빈 목록처럼 다룹니다. */
  liveAppliedLectures?: MyEnrolledLecture[];
}

/**
 * 정규 릴스(주간 고정 일정)인지, 학생회가 일정을 직접 정하는 특별 강연인지,
 * 누구나 승인 없이 열고 개설자가 신청을 수락하는 사설 강연인지.
 */
export type LectureKindType = "REGULAR" | "SPECIAL" | "PRIVATE";

/**
 * 신청 단계. LOCKED와 ADDITIONAL은 정규 릴스에만 있습니다.
 * 1차 마감까지 확정되지 않은 정규 릴스는 추가 모집 없이 계속 CLOSED입니다.
 */
export type ApplicationPhaseType =
  | "BEFORE_OPEN"
  | "FIRST"
  | "LOCKED"
  | "ADDITIONAL"
  | "CLOSED";

export interface GradeCapacities {
  "1": number;
  "2": number;
  "3": number;
}

export interface LectureType {
  lectureId: number;
  title: string;
  description: string;
  creatorId: number;
  creatorName: string;
  creatorStudentNumber?: string;
  /** 개설자를 포함한 연사자 목록입니다. */
  speakers?: LectureSpeaker[];
  lectureStatus: RawLectureStatusType;
  approvalStatus?: LectureApprovalStatusType;
  /** 학생회가 거절하며 남긴 사유. 거절되지 않았으면 비어 있습니다. */
  rejectionReason?: string | null;
  capacityByGrade?: GradeCapacities;
  totalCapacity?: number | null;
  enrolledCount: number;
  waitingCount: number;
  /** 목록 응답에는 없고 상세 응답에만 옵니다. */
  myEnrollmentStatus?: EnrollmentStatusType | null;
  /** 학생회가 수락한 시각. 신청이 열리는 시각을 여기서 셉니다. 수락 전에는 null입니다. */
  approvedAt?: string | null;
  lectureLocation: string | null;
  lectureDate: string | null;
  lectureTime: string | null;
  applicationDeadline?: string | null;
  /**
   * 강연자가 직접 정한 신청 시작 시각. 비어 있으면 학생회가 수락한 날 16:20부터
   * 받습니다. 사용자가 입력한 로컬 시각 문자열이라 parseServerDateTime을 쓰면 안 됩니다.
   */
  applicationOpenAt?: string | null;
  /**
   * 중점 학년(오름차순 숫자). 표시용일 뿐 신청을 막지 않습니다.
   * 비어 있으면 전 학년 대상입니다. 지금은 모든 강연 응답에 내려오지만,
   * 비어 있는 경우와 같게 다루려고 선택값으로 둡니다.
   */
  targetGrades?: number[];
  /** 발표 분류 태그. 최대 LECTURE_TAG_MAX_COUNT개, 1개당 LECTURE_TAG_MAX_LENGTH자. */
  tags?: string[];
  /** 사전질문을 받는 강연인지. 상세 응답에만 옵니다. */
  preQuestionEnabled?: boolean;
  /** 연사가 올린 강연 자료. 상세 응답에만 옵니다. */
  materials?: LectureMaterial[];
  /** 진행 시간(분). 60 또는 120이고, 예전 강연은 서버가 60으로 채워 줍니다. */
  durationMinutes?: number;
  /**
   * 끝나는 시각(시작 + 진행 시간). 이 시각이 지나면 서버가 강연을 자동으로 종료합니다.
   * 서버 로컬 시각(KST) 문자열이라 parseLocalDateTime으로 읽습니다.
   */
  lectureEndDateTime?: string | null;
  /**
   * 개설할 때 정한 라이브 송출 방식. 방송 중에 바뀌는 지금 모드는 라이브 상태(LiveStatusType.mode)로
   * 따로 옵니다. 백엔드 응답에 아직 없을 수 있고, 없으면 방식 표시를 하지 않습니다.
   */
  liveMode?: LiveMode | null;
  /**
   * 라이브 시청 신청자 수(수강 확정자 포함). 상세 응답에만 오고, 백엔드에 아직 없을 수 있습니다.
   * 없으면 인원 표시를 하지 않습니다.
   */
  liveApplicantCount?: number;
  /**
   * 내가 라이브 시청을 신청했는지. 수강 확정이면 true입니다. 상세 응답에만 오고,
   * 백엔드에 아직 없을 수 있습니다. 없으면 신청 버튼을 띄우지 않고 지금처럼 동작합니다.
   */
  myLiveApplied?: boolean;
  /** 사설 강연에서 내 라이브 신청이 개설자의 수락을 기다리는 중인지. 상세 응답에만 옵니다. */
  myLiveRequested?: boolean;
  /** 아래 값들은 주간 일정을 지원하지 않는 서버에는 없습니다. 없으면 특별 강연처럼 다룹니다. */
  lectureType?: LectureKindType;
  /** 서버가 응답할 때의 신청 단계. 화면에는 getApplicationPhase로 읽어 씁니다. */
  applicationPhase?: ApplicationPhaseType;
  /** 개설 확정 여부. 한 번 확정되면 인원이 줄어도 true입니다. */
  confirmed?: boolean;
  /** 라이브로만 진행하는 강연. 장소와 정원이 없고 라이브 신청만 받습니다. */
  liveOnly?: boolean;
  /**
   * 승인 마감과 추가 모집 기간. 정규 릴스에만 있고 특별 강연은 null입니다.
   * 오프셋 없는 한국 시간이라 parseLocalDateTime으로 읽습니다.
   */
  approvalDeadline?: string | null;
  additionalOpenAt?: string | null;
  additionalDeadline?: string | null;
  createdAt: string;
}

/** 강연 자료 파일 하나. 다운로드는 로그인 토큰이 필요해서 링크 대신 파일로 받아 저장합니다. */
export interface LectureMaterial {
  materialId: number;
  originalName: string;
  contentType: string;
  /** 바이트 단위 크기 */
  size: number;
  createdAt: string;
}

/**
 * 사전질문 하나. 작성자 학번은 선생님·졸업생이면 null입니다.
 * createdAt·updatedAt은 서버가 찍는 오프셋 없는 UTC라 parseServerDateTime으로 읽습니다.
 */
export interface PreQuestion {
  preQuestionId: number;
  authorName: string | null;
  authorStudentNumber: string | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

/** 라이브 송출 방식. 캠만, 화면 공유만, 둘 다. 시청 화면 배치를 정하는 데 씁니다. */
export type LiveMode = "CAM" | "SCREEN" | "BOTH";

/**
 * 라이브 상태 (GET /api/lectures/{id}/live).
 * 시각은 모두 오프셋 없는 한국 시간이라 parseLocalDateTime으로 읽습니다.
 */
export interface LiveStatusType {
  live: boolean;
  /** 꺼져 있으면 null입니다. */
  mode: LiveMode | null;
  /** 꺼져 있으면 null입니다. */
  startedAt: string | null;
  /** 켤 수 있는 첫 시각(강연 시작 10분 전). 일정이 없으면 null입니다. */
  availableFrom: string | null;
  /** 강연 종료 시각. 이때 서버가 라이브를 끕니다. */
  endsAt: string | null;
  /** 자동 종료 10분 전부터 true입니다. */
  endingSoon: boolean;
}

/** LiveKit 접속 정보. 유효 시간이 10분이라 들어갈 때마다 새로 받습니다. */
export interface LiveTokenType {
  url: string;
  token: string;
  room: string;
  /** true면 연사(송출), false면 시청만 합니다. */
  canPublish: boolean;
  expiresAt: string;
}
