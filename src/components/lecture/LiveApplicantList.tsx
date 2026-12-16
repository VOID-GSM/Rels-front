import Camera from "@/assets/svg/Camera";
import type { LiveApplicant } from "@/entities/lecture";
import { formatServerDateTime } from "@/shared/lib/serverDateTime";

export interface LiveApplicantListProps {
  applicants: LiveApplicant[];
  isLoading?: boolean;
  isError?: boolean;
}

/** 연사·학생회가 보는 라이브 시청 신청자 명단. 행 모양은 ApplicantList와 맞춥니다. */
export default function LiveApplicantList({
  applicants,
  isLoading = false,
  isError = false,
}: LiveApplicantListProps) {
  const isReady = !isLoading && !isError;

  return (
    <section className="flex w-full flex-col gap-4 rounded-2xl bg-surface p-5 shadow-e2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-main">
          <Camera />
        </span>
        <h2 className="text-sm font-bold text-gray-900">라이브 신청자</h2>
        {isReady && (
          <span className="tnum text-sm text-gray-500">
            {applicants.length}명
          </span>
        )}
      </div>

      {isLoading ? (
        <p className="py-6 text-center text-xs text-gray-500">
          라이브 신청자를 불러오는 중입니다.
        </p>
      ) : isError ? (
        <p className="py-6 text-center text-xs text-gray-500">
          라이브 신청자를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      ) : applicants.length === 0 ? (
        <p className="py-6 text-center text-xs text-gray-500">
          아직 라이브를 신청한 사람이 없습니다.
        </p>
      ) : (
        <ul className="scrollbar-hide flex max-h-[320px] flex-col gap-1.5 overflow-y-auto">
          {applicants.map((applicant, index) => (
            <li
              key={applicant.userId}
              className="flex items-center gap-3 rounded-xl bg-gray-50 px-3.5 py-2.5"
            >
              <span className="tnum w-4 shrink-0 text-xs font-semibold text-gray-500">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold text-gray-900">
                  {applicant.name}
                </span>
                {/* 선생님·졸업생은 학번이 없습니다. */}
                {applicant.studentNumber && (
                  <span className="tnum text-xs text-gray-600">
                    {applicant.studentNumber}
                  </span>
                )}
              </div>

              {/* 수강 확정자는 직접 신청한 게 아니라 신청 시각 대신 출처를 보여 줍니다. */}
              {applicant.enrolled ? (
                <span className="ml-auto shrink-0 rounded-lg bg-main-soft px-2 py-0.5 text-xs font-semibold text-main-strong">
                  강연 신청
                </span>
              ) : (
                applicant.appliedAt && (
                  <span className="tnum ml-auto shrink-0 text-xs text-gray-500">
                    {formatServerDateTime(applicant.appliedAt)}
                  </span>
                )
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
