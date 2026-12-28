/**
 * 정규 릴스의 주간 고정 일정입니다. 서버의 WeeklySchedule 기본값을 옮긴 것이고,
 * 개설하기 전에 이번 주 일정을 미리 보여 주는 데만 씁니다. 개설된 강연은 서버가 내려준
 * 시각(approvalDeadline, additionalOpenAt 등)을 씁니다.
 */
const MONDAY = 1;
const TUESDAY = 2;
const THURSDAY = 4;
const FRIDAY = 5;
/** 월·화·수 */
const CREATION_DAYS = [1, 2, 3];
/** 추가 모집은 강연 2시간 전에 마감합니다. */
const ADDITIONAL_CLOSE_BEFORE_MS = 2 * 60 * 60 * 1000;
const LECTURE_DURATION_MS = 110 * 60 * 1000;

export interface WeeklyPlan {
  /** 승인 마감이자 1차 신청 시작 */
  approvalDeadline: Date;
  firstDeadline: Date;
  additionalOpenAt: Date;
  additionalDeadline: Date;
  lectureStartAt: Date;
  lectureEndAt: Date;
}

/** from보다 뒤에 오는 가장 가까운 요일·시각. 같은 시각은 넣지 않습니다. */
const nextAfter = (
  from: Date,
  day: number,
  hour: number,
  minute: number,
): Date => {
  const daysAhead = (day - from.getDay() + 7) % 7;
  const candidate = new Date(
    from.getFullYear(),
    from.getMonth(),
    from.getDate() + daysAhead,
    hour,
    minute,
  );
  if (candidate.getTime() <= from.getTime()) {
    candidate.setDate(candidate.getDate() + 7);
  }
  return candidate;
};

/** 정규 릴스를 개설할 수 있는 요일인지. 다른 요일이면 서버가 400을 돌려줍니다. */
export const isWeeklyCreationDay = (now: Date): boolean =>
  CREATION_DAYS.includes(now.getDay());

/** 지금 개설하면 정해지는 일정. 앞 단계 다음에 오는 요일·시각으로 차례로 셉니다. */
export const getWeeklyPlan = (now: Date): WeeklyPlan => {
  const approvalDeadline = nextAfter(now, THURSDAY, 16, 20);
  const firstDeadline = nextAfter(approvalDeadline, FRIDAY, 16, 20);
  const additionalOpenAt = nextAfter(firstDeadline, MONDAY, 16, 20);
  const lectureStartAt = nextAfter(additionalOpenAt, TUESDAY, 19, 30);

  return {
    approvalDeadline,
    firstDeadline,
    additionalOpenAt,
    additionalDeadline: new Date(
      lectureStartAt.getTime() - ADDITIONAL_CLOSE_BEFORE_MS,
    ),
    lectureStartAt,
    lectureEndAt: new Date(lectureStartAt.getTime() + LECTURE_DURATION_MS),
  };
};
