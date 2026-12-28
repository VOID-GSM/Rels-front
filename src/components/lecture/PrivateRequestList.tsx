import Clock from "@/assets/svg/Clock";
import type { PrivateLectureRequest } from "@/entities/lecture";
import { formatServerDateTime } from "@/shared/lib/serverDateTime";

export interface PrivateRequestListProps {
  requests: PrivateLectureRequest[];
  isLoading?: boolean;
  isError?: boolean;
  /** 강연이 시작되면 서버가 수락을 막습니다. 거절은 그대로 할 수 있습니다. */
  canAccept: boolean;
  onAccept: (request: PrivateLectureRequest) => void;
  onReject: (request: PrivateLectureRequest) => void;
  /** 지금 처리 중인 사람. 그 사람의 버튼만 잠깁니다. */
  decidingUserId?: number | null;
}

/** 사설 강연의 개설자와 학생회가 신청을 수락·거절하는 명단. 행 모양은 ApplicantList와 맞춥니다. */
export default function PrivateRequestList({
  requests,
  isLoading = false,
  isError = false,
  canAccept,
  onAccept,
  onReject,
  decidingUserId = null,
}: PrivateRequestListProps) {
  const seatUserIds = new Set(
    requests.filter(({ type }) => type === "SEAT").map(({ userId }) => userId),
  );

  return (
    <section className="flex w-full flex-col gap-4 rounded-2xl bg-surface p-5 shadow-e2">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-main">
          <Clock />
        </span>
        <h2 className="text-sm font-bold text-gray-900">수락 대기</h2>
        {!isLoading && !isError && (
          <span className="tnum text-sm text-gray-500">{requests.length}</span>
        )}
      </div>

      {isLoading || isError || requests.length === 0 ? (
        <p className="py-6 text-center text-xs text-gray-500">
          {isLoading
            ? "신청을 불러오는 중입니다."
            : isError
              ? "신청을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요."
              : "수락을 기다리는 신청이 없습니다."}
        </p>
      ) : (
        <>
          <p className="text-xs text-gray-600">
            {canAccept
              ? "수락해야 신청이 확정됩니다. 강연이 시작되면 수락할 수 없습니다."
              : "강연이 시작되어 더 이상 수락할 수 없습니다."}
          </p>
          <ul className="scrollbar-hide flex max-h-[320px] flex-col gap-1.5 overflow-y-auto">
            {requests.map((request) => {
              const { userId, name, studentNumber, type, requestedAt } = request;
              const isDeciding = decidingUserId === userId;
              // 서버는 한 사람의 좌석 신청을 먼저 처리합니다. 라이브 줄에서 누르면
              // 좌석이 처리되므로, 좌석이 남아 있는 동안에는 버튼을 두지 않습니다.
              const isSeatFirst = type === "LIVE" && seatUserIds.has(userId);

              return (
                <li
                  key={`${userId}-${type}`}
                  className="flex items-center gap-3 rounded-xl bg-gray-50 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-gray-900">
                      {name}
                    </span>
                    <span className="tnum text-xs text-gray-600">
                      {[
                        type === "SEAT" ? "좌석" : "라이브",
                        studentNumber,
                        requestedAt && formatServerDateTime(requestedAt),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>

                  {isSeatFirst ? (
                    <span className="ml-auto shrink-0 text-xs text-gray-500">
                      좌석 신청 먼저
                    </span>
                  ) : (
                    <div className="ml-auto flex shrink-0 items-center gap-1">
                      {canAccept && (
                        <button
                          type="button"
                          onClick={() => onAccept(request)}
                          disabled={isDeciding}
                          aria-label={`${name} 신청 수락`}
                          className="focusable cursor-pointer rounded-lg bg-main px-2.5 py-1.5 text-xs font-semibold text-gray-900 transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-55"
                        >
                          수락
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onReject(request)}
                        disabled={isDeciding}
                        aria-label={`${name} 신청 거절`}
                        className="focusable cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-gray-600 transition-colors hover:bg-error-soft hover:text-error disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        거절
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
