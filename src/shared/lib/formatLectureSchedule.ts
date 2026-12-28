import { parseLocalDateTime } from "./serverDateTime";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/**
 * "2026-08-29" → "8월 29일 (토)"
 * 문자열을 직접 쪼개서 로컬 자정으로 만듭니다. new Date("2026-08-29")는 UTC로
 * 해석돼서 시간대에 따라 하루가 밀립니다.
 */
export function formatLectureDate(date?: string | null) {
  if (!date) return "";

  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;

  const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()];
  return `${month}월 ${day}일 (${weekday})`;
}

/** "16:30:00" → "16:30" */
export function formatLectureTime(time?: string | null) {
  if (!time) return "";

  const [hour, minute] = time.split(":");
  if (hour === undefined || minute === undefined) return time;

  return `${hour}:${minute}`;
}

/** "2026-08-27T16:20:00" → "목 16:20". 매주 되풀이되는 시각을 짧게 가리킬 때 씁니다. */
export function formatWeekdayTime(dateTime?: string | null) {
  const date = parseLocalDateTime(dateTime);
  if (!date) return "";

  const pad = (value: number) => String(value).padStart(2, "0");
  return `${WEEKDAYS[date.getDay()]} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "16:30" + 60분 → "17:30". 자정을 넘기면 다음 날 시각으로 돌립니다. 못 읽으면 빈 문자열. */
export function addMinutesToTime(time: string | null | undefined, minutes: number) {
  const [hour, minute] = (time ?? "").split(":").map(Number);
  if (!time || Number.isNaN(hour) || Number.isNaN(minute)) return "";

  const total = (((hour * 60 + minute + minutes) % 1440) + 1440) % 1440;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/**
 * "2026-08-28T18:00:00" → "8월 28일 (금) 18:00"
 * 마감 일시는 사용자가 입력한 로컬 시각이라 문자열을 그대로 쪼갭니다.
 */
export function formatLectureDeadline(deadline?: string | null) {
  if (!deadline) return "";

  const [date, time] = deadline.split("T");
  return [formatLectureDate(date), formatLectureTime(time)]
    .filter(Boolean)
    .join(" ");
}
