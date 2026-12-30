export const LECTURE_TITLE_MAX_LENGTH = 100;
export const LECTURE_DESCRIPTION_MAX_LENGTH = 800;
export const LECTURE_MIN_CAPACITY = 10;
export const LECTURE_MAX_CAPACITY = 30;
/** 사전질문은 한 개에 200자까지. */
export const PRE_QUESTION_MAX_LENGTH = 200;
/** 강연 자료는 PPT·PDF만, 파일당 50MB, 강연당 10개까지. 서버도 같은 규칙으로 막습니다. */
export const LECTURE_MATERIAL_MAX_COUNT = 10;
export const LECTURE_MATERIAL_MAX_BYTES = 50 * 1024 * 1024;
export const LECTURE_MATERIAL_EXTENSIONS = ["ppt", "pptx", "pdf"] as const;
/** 강연 진행 시간(분). 서버는 이 두 값만 받습니다. */
export const LECTURE_DURATION_OPTIONS = [60, 120] as const;
export type LectureDurationMinutes = (typeof LECTURE_DURATION_OPTIONS)[number];
export const DEFAULT_LECTURE_DURATION_MINUTES: LectureDurationMinutes = 60;
/** 서버 값을 폼이 고를 수 있는 진행 시간으로 맞춥니다. 모르는 값이면 기본 60분입니다. */
export const toLectureDuration = (minutes?: number | null): LectureDurationMinutes =>
  LECTURE_DURATION_OPTIONS.find((option) => option === minutes) ??
  DEFAULT_LECTURE_DURATION_MINUTES;
/** 발표 분류 태그는 강연 하나에 최대 5개, 1개당 10자까지. */
export const LECTURE_TAG_MAX_COUNT = 5;
export const LECTURE_TAG_MAX_LENGTH = 10;
/** 태그를 나누는 문자. 쉼표와 줄바꿈입니다. */
export const LECTURE_TAG_SEPARATOR = /[,\r\n]/;

/** 태그를 넣으려 했을 때의 결과입니다. 입력칸을 비울지 정하는 데 씁니다. */
export type LectureTagAddResult =
  | "added"
  | "empty"
  | "duplicate"
  | "tooLong"
  | "full";

export interface LectureTagAddOutcome {
  /** 모두 넣었으면 "added", 하나라도 못 넣었으면 처음 실패한 까닭입니다. */
  result: LectureTagAddResult;
  /**
   * 너무 길거나 개수가 꽉 차서 못 넣은 조각. 입력칸에 남겨 고칠 수 있게 합니다.
   * 이미 있는 태그는 다시 넣을 필요가 없어서 담지 않습니다.
   */
  leftover: string[];
}

export const LECTURE_STATUS_LABEL = {
  OPEN: "개설 미정",
  CONFIRMED: "개설 확정",
  CLOSED: "강연 종료",
  UNCONFIRMED: "개설 불확정",
} as const;

export const ENROLLMENT_STATUS_LABEL = {
  ENROLLED: "신청 완료",
  WAITING: "대기 중",
  REJECTED: "거절됨",
  REQUESTED: "수락 대기 중",
} as const;

/**
 * 개설자에게 보여 주는 승인 상태 문구입니다.
 * 학생회가 누르는 버튼(수락·거절)과 달리, 개설자 입장에서는
 * "아직 안 올라갔다"는 결과보다 "학생회가 보고 있다"는 진행 상황이 필요합니다.
 */
export const LECTURE_APPROVAL_NOTICE = {
  pending: "학생회가 확인 중",
  rejected: "개설 거절됨",
  expired: "승인 마감",
} as const;

/** 승인 마감까지 승인되지 않은 정규 릴스의 개설자에게 다음에 할 일을 알려 줍니다. */
export const APPROVAL_EXPIRED_GUIDE =
  "승인 마감으로 이번 주 미개설. 다음 주 월~수에 다시 개설해 주세요.";

export const ATTENDANCE_STATUS_LABEL = {
  NONE: "미확인",
  ATTENDED: "출석",
  ABSENT: "결석",
  LATE: "지각",
} as const;

export const LECTURE_STATUS_TO_BADGE = {
  OPEN: "open",
  CONFIRMED: "confirmed",
  CLOSED: "closed",
  UNCONFIRMED: "unconfirmed",
} as const;

export const LECTURE_STATUS_SORT_ORDER = {
  CONFIRMED: 0,
  OPEN: 1,
  UNCONFIRMED: 2,
  CLOSED: 3,
} as const;

/**
 * 라이브 송출 방식. 개설 폼, 라이브 페이지, 강연 상세가 같은 이름을 씁니다.
 * 키는 백엔드 LiveMode(CAM·SCREEN·BOTH)와 같습니다.
 */
export const LIVE_MODE_LABEL = {
  CAM: "캠",
  SCREEN: "화면 공유",
  BOTH: "캠 + 화면 공유",
} as const;

/** 송출 방식을 고르는 버튼 순서와 문구. */
export const LIVE_MODE_OPTIONS = [
  { mode: "CAM", label: "캠만" },
  { mode: "SCREEN", label: "화면 공유만" },
  { mode: "BOTH", label: "캠 + 화면 공유" },
] as const;

/** 개설할 때 기본 송출 방식. 캠과 화면 공유를 함께 내보냅니다. */
export const DEFAULT_LIVE_MODE = "BOTH" as const;

/** 사설 강연은 학생회 확인 없이 공개돼서, 개설 전에 이 내용을 읽고 동의해야 합니다. */
export const PRIVATE_LECTURE_RULES = [
  "학생회 승인 없이 개설하는 즉시 전체 강연 목록에 공개됩니다.",
  "좌석과 라이브 신청 모두 개설자가 직접 수락해야 확정됩니다. 강연이 시작되기 전까지 수락해 주세요.",
  "수락한 사람이 한 명 이상 있어야 강연이 열립니다. 신청 마감까지 없으면 개설 불확정으로 표시됩니다.",
  "장소 사용 허락과 강연 진행은 개설자가 책임집니다. 장소와 시간을 쓸 수 있는지 먼저 확인해 주세요.",
  "강연과 관계없는 내용이나 다른 사람에게 불쾌감을 주는 내용은 올리지 않습니다.",
] as const;

/** 라이브 이모티콘 반응. 화면에는 이 순서로 놓고, 방에는 key만 보냅니다. */
export const LIVE_REACTIONS = [
  { key: "like", emoji: "👍", label: "좋아요" },
  { key: "clap", emoji: "👏", label: "박수" },
  { key: "heart", emoji: "❤️", label: "하트" },
  { key: "laugh", emoji: "😂", label: "웃겨요" },
  { key: "wow", emoji: "😮", label: "놀라워요" },
  { key: "party", emoji: "🎉", label: "축하해요" },
] as const;
export type LiveReactionKey = (typeof LIVE_REACTIONS)[number]["key"];
/** 이 간격 안에 다시 누른 반응은 보내지 않습니다. */
export const LIVE_REACTION_INTERVAL_MS = 300;
/** 떠오르는 시간. globals.css의 animate-reaction과 같은 값이어야 합니다. */
export const LIVE_REACTION_DURATION_MS = 2600;
/** 한 화면에 동시에 띄우는 최대 개수. 넘치면 새로 온 것을 버립니다. */
export const LIVE_REACTION_MAX_VISIBLE = 30;
