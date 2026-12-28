import { formatDateTimeLabel } from "@/shared/lib/enrollmentWindow";
import { getWeeklyPlan, isWeeklyCreationDay } from "@/shared/lib/weeklySchedule";

const toTime = (date: Date) =>
  `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;

/**
 * 정규 릴스는 일정을 고르지 않습니다. 개설하기 전에 언제 승인·신청·강연이 되는지
 * 알려 주고, 개설할 수 없는 요일이면 언제 다시 오면 되는지 먼저 말합니다.
 */
export default function WeeklyScheduleNotice({ now }: { now: Date }) {
  const canCreate = isWeeklyCreationDay(now);
  const plan = getWeeklyPlan(now);
  const rows = [
    { label: "승인 마감 · 1차 신청 시작", value: formatDateTimeLabel(plan.approvalDeadline) },
    { label: "1차 신청 마감", value: formatDateTimeLabel(plan.firstDeadline) },
    {
      label: "추가 모집 (확정된 강연만)",
      value: `${formatDateTimeLabel(plan.additionalOpenAt)} – ${formatDateTimeLabel(plan.additionalDeadline)}`,
    },
    {
      label: "강연",
      value: `${formatDateTimeLabel(plan.lectureStartAt)} – ${toTime(plan.lectureEndAt)}`,
    },
  ];

  if (!canCreate) {
    return (
      <section className="rounded-xl bg-error-soft px-4 py-3.5 text-sm leading-relaxed text-gray-700">
        <h2 className="font-bold text-gray-900">
          지금은 강연을 개설할 수 없습니다
        </h2>
        <p className="mt-1">
          릴스는 매주 월~수에만 개설할 수 있습니다. 돌아오는 월요일에 다시 와
          주세요.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl bg-gray-50 px-4 py-3.5">
      <h2 className="text-sm font-bold text-gray-900">이번 주 일정</h2>
      <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-xs font-medium text-gray-500">{label}</dt>
            <dd className="tnum text-sm text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
