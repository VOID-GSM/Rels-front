import type { ReactNode } from "react";
import { PRE_QUESTION_MAX_LENGTH } from "@/constants/lecture";

interface PreQuestionTextAreaProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  /** 글자 수 오른쪽에 둘 버튼들 */
  actions: ReactNode;
}

const fieldClass =
  "field w-full resize-none whitespace-pre-wrap break-words rounded-xl px-3.5 py-3 text-sm leading-relaxed text-gray-900 placeholder:text-gray-400";

/** 사전질문 작성·수정칸. 최대 글자 수를 넘지 않게 자르고 글자 수를 보여 줍니다. */
export default function PreQuestionTextArea({
  value,
  onChange,
  ariaLabel,
  placeholder,
  actions,
}: PreQuestionTextAreaProps) {
  return (
    <>
      <textarea
        aria-label={ariaLabel}
        value={value}
        maxLength={PRE_QUESTION_MAX_LENGTH}
        rows={3}
        onChange={(e) =>
          onChange(e.target.value.slice(0, PRE_QUESTION_MAX_LENGTH))
        }
        placeholder={placeholder}
        className={fieldClass}
      />
      <div className="flex items-center gap-1">
        <span className="tnum mr-auto text-xs text-gray-500">
          {value.length}/{PRE_QUESTION_MAX_LENGTH}
        </span>
        {actions}
      </div>
    </>
  );
}
