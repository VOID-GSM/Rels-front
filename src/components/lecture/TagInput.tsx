"use client";

import { useId, useState } from "react";
import Cancel from "@/assets/svg/Cancel";

/**
 * onAdd가 돌려주는 결과. raw에 쉼표·줄바꿈이 있으면 나눠 넣고,
 * 하나라도 못 넣었으면 처음 실패한 까닭을 돌려줍니다.
 */
export type TagInputAddResult =
  | "added"
  | "empty"
  | "duplicate"
  | "tooLong"
  | "full";

export interface TagInputProps {
  tags: string[];
  /** 나누기·다듬기·중복·개수 검사는 부르는 쪽이 맡습니다. */
  onAdd: (raw: string) => TagInputAddResult;
  onRemove: (index: number) => void;
  maxCount: number;
  maxLength: number;
  label?: string;
  placeholder?: string;
  helperText?: string;
}

type TagNotice = Extract<TagInputAddResult, "duplicate" | "tooLong" | "full">;

// 입력칸을 비워도 되는 결과. 너무 길거나 꽉 찼으면 고칠 수 있게 남겨 둡니다.
const CLEARABLE_RESULTS: TagInputAddResult[] = ["added", "empty", "duplicate"];

const TAG_SEPARATOR = /[,\r\n]/;

const toNotice = (result: TagInputAddResult): TagNotice | null =>
  result === "duplicate" || result === "tooLong" || result === "full"
    ? result
    : null;

export default function TagInput({
  tags,
  onAdd,
  onRemove,
  maxCount,
  maxLength,
  label = "발표 분류 태그",
  placeholder = "예) React",
  helperText,
}: TagInputProps) {
  const inputId = useId();
  const counterId = `${inputId}-counter`;
  const helperId = `${inputId}-helper`;
  const noticeId = `${inputId}-notice`;
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<TagNotice | null>(null);
  const isFull = tags.length >= maxCount;

  const noticeText: Record<TagNotice, string> = {
    duplicate: "이미 넣은 태그입니다.",
    tooLong: `태그는 ${maxLength}자까지 넣을 수 있습니다.`,
    full: `태그는 ${maxCount}개까지 넣을 수 있습니다.`,
  };

  /** 쉼표·줄바꿈이 섞인 값을 한꺼번에 넣습니다. 못 넣은 조각은 입력칸에 남기지 않습니다. */
  const addAll = (raw: string) => {
    setNotice(toNotice(onAdd(raw)));
    setDraft("");
  };

  const commit = (raw: string) => {
    const result = onAdd(raw);
    setNotice(toNotice(result));
    if (CLEARABLE_RESULTS.includes(result)) setDraft("");
  };

  const remove = (index: number) => {
    setNotice(null);
    onRemove(index);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold tracking-wide text-gray-600"
        >
          {label}
        </label>
        <span id={counterId} className="tnum text-xs text-gray-500">
          {tags.length} / {maxCount}
        </span>
      </div>

      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag, index) => (
            <li key={`${index}-${tag}`}>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 py-1.5 pl-3 pr-2 text-xs font-semibold text-gray-700">
                #{tag}
                <button
                  type="button"
                  aria-label={`${tag} 태그 삭제`}
                  onClick={() => remove(index)}
                  className="focusable cursor-pointer rounded p-0.5 text-gray-500 transition-colors hover:text-error"
                >
                  <span aria-hidden="true">
                    <Cancel />
                  </span>
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <input
        id={inputId}
        className="field h-11 w-full rounded-xl px-3.5 text-sm text-gray-900 placeholder:text-gray-400 aria-disabled:cursor-not-allowed aria-disabled:opacity-55"
        placeholder={
          isFull ? `태그는 ${maxCount}개까지 넣을 수 있습니다` : placeholder
        }
        value={draft}
        maxLength={maxLength}
        // disabled면 포커스가 빠지고 Backspace로 지울 수도 없어서 readOnly로 막습니다.
        readOnly={isFull}
        aria-disabled={isFull || undefined}
        aria-describedby={[counterId, helperText && helperId, noticeId]
          .filter(Boolean)
          .join(" ")}
        onChange={(e) => {
          const next = e.target.value;
          // 끌어 놓기 등으로 쉼표·줄바꿈이 섞여 들어오면 나눠서 한꺼번에 넣습니다.
          if (TAG_SEPARATOR.test(next)) {
            addAll(next);
            return;
          }
          setNotice(null);
          setDraft(next);
        }}
        onPaste={(e) => {
          // maxLength에 잘리기 전의 클립보드 전체를 받아 직접 처리합니다.
          e.preventDefault();
          const pasted = e.clipboardData.getData("text");
          const input = e.currentTarget;
          const start = input.selectionStart ?? draft.length;
          const end = input.selectionEnd ?? draft.length;
          const merged = draft.slice(0, start) + pasted + draft.slice(end);

          if (TAG_SEPARATOR.test(merged)) {
            addAll(merged);
          } else if (isFull) {
            setNotice("full");
          } else if (merged.length > maxLength) {
            setNotice("tooLong");
          } else {
            setNotice(null);
            setDraft(merged);
          }
        }}
        onKeyDown={(e) => {
          // 한글 조합 중의 Enter는 글자를 확정하는 키라서 태그로 넣지 않습니다.
          if (e.nativeEvent.isComposing) return;

          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
            e.preventDefault();
            remove(tags.length - 1);
          }
        }}
      />

      {/* 도움말 자리. 안내가 있으면 도움말 대신 보여 주고, 다음 입력 때 지웁니다. */}
      <div>
        <p id={noticeId} aria-live="polite" className="text-xs text-error">
          {notice ? noticeText[notice] : ""}
        </p>
        {helperText && !notice && (
          <p id={helperId} className="text-xs text-gray-500">
            {helperText}
          </p>
        )}
      </div>
    </div>
  );
}
