import Link from "next/link";
import Badge from "@/components/common/Badge";
import type { BadgeVariant } from "@/components/common/Badge";
import type { LectureApprovalStateType } from "@/entities/lecture";
import type { GradeKey } from "@/shared/lib/gradeCapacity";
import PrivateLectureTag from "./PrivateLectureTag";
import SeatMeter from "./SeatMeter";
import LectureGradeTags from "./LectureGradeTags";

interface LectureCardProps {
  title: string;
  speaker: string;
  status: BadgeVariant;
  currentCount: number;
  maxCount?: number;
  waitingCount?: number;
  /** 학생회 승인 전이면 카드를 회색으로 눕히고 상태를 바꿔 답니다. */
  approvalState?: LectureApprovalStateType;
  /** "1차 신청 중" 같은 신청 단계 문구. 없으면 배지만 보여 줍니다. */
  phaseLabel?: string | null;
  /** 학생회 확인 없이 열린 사설 강연이면 표시를 붙입니다. */
  isPrivate?: boolean;
  /** 라이브 전용이면 좌석이 없어서 인원 대신 "라이브"라고 적습니다. */
  liveOnly?: boolean;
  /** 표시용 중점 학년. 신청 제한과는 관계없습니다. */
  focusGrades?: GradeKey[];
  tags?: string[];
}

function LectureCardContent({
  title,
  speaker,
  status,
  currentCount,
  maxCount,
  waitingCount,
  approvalState = "approved",
  phaseLabel,
  isPrivate = false,
  liveOnly = false,
  focusGrades,
  tags,
}: LectureCardProps) {
  // 아직 학생들에게 안 나간 강연은 강연 상태(개설 미정 등)를 말해봐야 의미가
  // 없어서, 배지 자리를 승인 상태로 바꿔 답니다.
  const isNotPublished = approvalState !== "approved";
  const badgeVariant: BadgeVariant =
    approvalState === "approved" ? status : approvalState;

  return (
    <>
      <div className="flex flex-1 flex-col justify-between gap-3 p-5">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge variant={badgeVariant} />
            {isPrivate && <PrivateLectureTag />}
            {phaseLabel && (
              <span className="tnum text-xs font-semibold text-gray-600">
                {phaseLabel}
              </span>
            )}
          </div>
          <p className="line-clamp-2 break-words text-[17px] font-bold leading-snug text-gray-900">
            {title}
          </p>
          <LectureGradeTags
            focusGrades={focusGrades}
            tags={tags}
            variant="card"
          />
        </div>

        <div className="flex flex-col gap-1">
          <p className="truncate text-sm text-gray-600">{speaker}</p>
          {liveOnly ? (
            <p className="text-sm font-semibold text-gray-900">라이브</p>
          ) : (
            <div className="tnum flex items-baseline gap-1.5 text-sm text-gray-600">
              <span className="font-semibold text-gray-900">
                {currentCount}
              </span>
              {maxCount ? (
                <span className="text-gray-500">/ {maxCount}명</span>
              ) : (
                <span className="text-gray-500">명 신청</span>
              )}
              {waitingCount && waitingCount > 0 ? (
                <span className="text-xs text-gray-500">
                  대기 {waitingCount}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {!liveOnly && (
        <SeatMeter
          enrolled={currentCount}
          capacity={maxCount ?? 0}
          muted={
            isNotPublished || status === "closed" || status === "unconfirmed"
          }
        />
      )}
    </>
  );
}

const CARD_SURFACE =
  "flex h-full w-full flex-col overflow-hidden rounded-2xl transition-[box-shadow,transform] duration-200";

export default function LectureCard({
  id,
  ...content
}: LectureCardProps & { id: string }) {
  // 아직 안 올라간 강연은 흰 카드에서 내려 회색 면에 눕힙니다. 옆 카드들과
  // 같은 높이로 떠 있으면 이미 공개된 것처럼 보입니다.
  const isNotPublished =
    content.approvalState !== undefined &&
    content.approvalState !== "approved";

  return (
    <Link
      href={`/lectures/${id}`}
      className={`focusable lift ${CARD_SURFACE} ${
        isNotPublished
          ? "bg-gray-100 shadow-none hover:shadow-e1"
          : "bg-surface shadow-e2 hover:-translate-y-0.5 hover:shadow-e3"
      }`}
    >
      <LectureCardContent {...content} />
    </Link>
  );
}
