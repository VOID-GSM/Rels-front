"use client";

import { useState } from "react";
import { formatServerDateTime } from "@/shared/lib/serverDateTime";
import type { PreQuestion } from "@/entities/lecture";
import PreQuestionTextArea from "@/components/lecture/PreQuestionTextArea";

interface PreQuestionItemProps {
  question: PreQuestion;
  /** 연사·학생회 화면이면 작성자를 보여 줍니다. */
  showAuthor: boolean;
  /** 넘기면 수정 버튼을 보여 줍니다. 실패 안내는 부르는 쪽이 띄웁니다. */
  onUpdate?: (preQuestionId: number, content: string) => Promise<unknown>;
  isUpdating?: boolean;
  /** 넘기면 삭제 버튼을 보여 줍니다. 확인 창은 부르는 쪽이 띄웁니다. */
  onDelete?: (question: PreQuestion) => void;
  isDeleting?: boolean;
}

const textButtonClass =
  "focusable cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-gray-600 transition-colors disabled:cursor-not-allowed disabled:opacity-55";

export default function PreQuestionItem({
  question,
  showAuthor,
  onUpdate,
  isUpdating = false,
  onDelete,
  isDeleting = false,
}: PreQuestionItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editDraft, setEditDraft] = useState("");
  const author = [question.authorStudentNumber, question.authorName]
    .filter(Boolean)
    .join(" ");

  const startEdit = () => {
    setEditDraft(question.content);
    setIsEditing(true);
  };

  const handleUpdate = async () => {
    const content = editDraft.trim();
    if (!content || !onUpdate) return;
    try {
      await onUpdate(question.preQuestionId, content);
      setIsEditing(false);
    } catch {
      // 안내는 부르는 쪽이 띄우고, 고치던 내용은 다시 보낼 수 있게 남겨 둡니다.
    }
  };

  return (
    <li className="flex flex-col gap-1.5 rounded-2xl bg-surface px-4 py-3.5 shadow-e1">
      {isEditing ? (
        <PreQuestionTextArea
          ariaLabel="사전질문 고치기"
          value={editDraft}
          onChange={setEditDraft}
          actions={
            <>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className={`${textButtonClass} hover:bg-gray-100`}
              >
                취소
              </button>
              <button
                type="button"
                disabled={!editDraft.trim() || isUpdating}
                onClick={handleUpdate}
                className={`${textButtonClass} text-main-strong hover:bg-main-soft`}
              >
                {isUpdating ? "저장하는 중" : "저장"}
              </button>
            </>
          }
        />
      ) : (
        <>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-900">
            {question.content}
          </p>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            {showAuthor && author && (
              <span className="font-semibold text-gray-700">{author}</span>
            )}
            <span className="tnum">
              {formatServerDateTime(question.createdAt)}
            </span>
            {(onUpdate || onDelete) && (
              <span className="ml-auto flex gap-1">
                {onUpdate && (
                  <button
                    type="button"
                    onClick={startEdit}
                    className={`${textButtonClass} hover:bg-gray-100`}
                  >
                    수정
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDelete(question)}
                    className={`${textButtonClass} hover:bg-error-soft hover:text-error`}
                  >
                    삭제
                  </button>
                )}
              </span>
            )}
          </div>
        </>
      )}
    </li>
  );
}
