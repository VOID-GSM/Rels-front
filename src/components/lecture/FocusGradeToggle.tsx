"use client";

import { GRADE_KEYS, type GradeKey } from "@/shared/lib/gradeCapacity";

export interface FocusGradeToggleProps {
  /** 지금 고른 중점 학년. 순서는 상관없습니다. */
  value: GradeKey[];
  onToggle: (grade: GradeKey) => void;
  label?: string;
  disabled?: boolean;
  error?: string;
}

export default function FocusGradeToggle({
  value,
  onToggle,
  label = "중점 학년",
  disabled = false,
  error,
}: FocusGradeToggleProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold tracking-wide text-gray-600">
        {label}
      </span>
      <div
        role="group"
        aria-label={label}
        className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1"
      >
        {GRADE_KEYS.map((grade) => {
          const isSelected = value.includes(grade);

          return (
            <button
              key={grade}
              type="button"
              aria-pressed={isSelected}
              disabled={disabled}
              onClick={() => onToggle(grade)}
              className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-55 ${
                isSelected
                  ? "bg-main-soft text-main-strong shadow-e1"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {grade}학년
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : (
        <p className="text-xs text-gray-500">
          고르지 않으면 전 학년 대상으로 표시됩니다. 표시만 되고, 신청은 모든
          학년이 할 수 있습니다.
        </p>
      )}
    </div>
  );
}
