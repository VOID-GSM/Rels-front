import { GRADE_KEYS, type GradeKey } from "@/shared/lib/gradeCapacity";

export interface LectureGradeTagsProps {
  focusGrades?: GradeKey[];
  tags?: string[];
  /** card: 목록 카드용 한 줄 요약. detail: 상세 화면용 칩. */
  variant: "card" | "detail";
  className?: string;
}

/** 카드에서 이름까지 보여 줄 태그 수. 나머지는 "+N"으로 줄입니다. */
const CARD_VISIBLE_TAG_COUNT = 2;

/**
 * ["3", "2"] → "2·3학년". 셋 다 골랐거나 하나도 고르지 않았으면 "전 학년"입니다.
 * 백엔드는 중점 학년이 비어 있으면 전체 학년으로 봅니다.
 */
const sortFocusGrades = (focusGrades?: GradeKey[]) =>
  GRADE_KEYS.filter((grade) => focusGrades?.includes(grade));

/** 하나도 고르지 않았거나 모든 학년을 골랐으면 전 학년 대상입니다. */
const isAllFocusGrades = (sorted: GradeKey[]) =>
  sorted.length === 0 || sorted.length === GRADE_KEYS.length;

export const formatFocusGrades = (focusGrades?: GradeKey[]) => {
  const sorted = sortFocusGrades(focusGrades);
  if (isAllFocusGrades(sorted)) {
    return "전 학년";
  }

  return `${sorted.join("·")}학년`;
};

export default function LectureGradeTags({
  focusGrades,
  tags,
  variant,
  className = "",
}: LectureGradeTagsProps) {
  const gradeText = formatFocusGrades(focusGrades);
  const isAllGrades = isAllFocusGrades(sortFocusGrades(focusGrades));
  const tagList = tags ?? [];

  if (variant === "card") {
    const visibleTags = tagList.slice(0, CARD_VISIBLE_TAG_COUNT);
    const hiddenCount = tagList.length - visibleTags.length;
    const tagText = visibleTags.map((tag) => `#${tag}`).join(" ");
    const moreText = hiddenCount > 0 ? `+${hiddenCount}` : "";
    const mainText = [gradeText, tagText].filter(Boolean).join(" · ");
    const fullText = [mainText, moreText].filter(Boolean).join(" ");

    // 학년·태그만 말줄임하고 "+N"은 늘 보이게 둡니다. 잘린 내용은 title로 볼 수 있습니다.
    return (
      <p
        title={fullText}
        className={`flex min-w-0 gap-1 text-xs text-gray-600 ${className}`}
      >
        {mainText && <span className="min-w-0 truncate">{mainText}</span>}
        {moreText && <span className="shrink-0">{moreText}</span>}
      </p>
    );
  }

  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`}>
      <li className="rounded-lg bg-main-soft px-2.5 py-1 text-xs font-semibold text-main-strong">
        {/* 전 학년이면 "중점"이 어색해서 대상으로 씁니다. */}
        {gradeText} {isAllGrades ? "대상" : "중점"}
      </li>
      {tagList.map((tag, index) => (
        <li
          key={`${index}-${tag}`}
          className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700"
        >
          #{tag}
        </li>
      ))}
    </ul>
  );
}
