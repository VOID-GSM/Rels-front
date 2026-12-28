import { LECTURE_APPROVAL_NOTICE } from "@/constants/lecture";

export type BadgeVariant =
  | "open"
  | "confirmed"
  | "closed"
  | "unconfirmed"
  | "pending"
  | "rejected"
  | "expired";

interface BadgeProps {
  variant: BadgeVariant;
}

/**
 * 상태는 카드에서 가장 눈에 띄어야 할 정보가 아니라 가장 먼저 훑고 지나가는
 * 정보라, 채워진 알약 대신 점 하나와 라벨로만 구분합니다.
 */
const BADGE_CONFIG: Record<
  BadgeVariant,
  { label: string; dot: string; text: string }
> = {
  confirmed: {
    label: "개설 확정",
    dot: "bg-main",
    text: "text-gray-900",
  },
  open: {
    // 아직 확정 전이라는 뜻이 담기도록 속이 빈 점을 씁니다.
    label: "개설 미정",
    dot: "shadow-[inset_0_0_0_2px_var(--color-main)]",
    text: "text-gray-600",
  },
  unconfirmed: {
    label: "개설 불확정",
    dot: "shadow-[inset_0_0_0_2px_var(--color-gray-300)]",
    text: "text-gray-500",
  },
  closed: {
    label: "강연 종료",
    dot: "bg-gray-500",
    text: "text-gray-500",
  },
  // 학생회 승인 전. 개설자 본인에게만 보입니다.
  pending: {
    label: LECTURE_APPROVAL_NOTICE.pending,
    dot: "shadow-[inset_0_0_0_2px_var(--color-gray-400)]",
    text: "text-gray-500",
  },
  rejected: {
    label: LECTURE_APPROVAL_NOTICE.rejected,
    dot: "bg-error",
    text: "text-error",
  },
  // 승인 마감까지 승인되지 않아 그 주에 열리지 못한 정규 릴스.
  expired: {
    label: LECTURE_APPROVAL_NOTICE.expired,
    dot: "bg-gray-500",
    text: "text-gray-500",
  },
};

export default function Badge({ variant }: BadgeProps) {
  // 서버가 프론트가 모르는 상태를 내려주면 여기서 undefined를 펼치다 화면 전체가
  // 죽습니다. 배지 하나 때문에 페이지를 통째로 잃지 않도록 아무 것도 그리지 않고
  // 물러납니다.
  const config = BADGE_CONFIG[variant];
  if (!config) return null;

  const { label, dot, text } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${text}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
