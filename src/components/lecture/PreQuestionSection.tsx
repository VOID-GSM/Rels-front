"use client";

import { useState } from "react";
import type { PreQuestion } from "@/entities/lecture";
import PreQuestionItem from "@/components/lecture/PreQuestionItem";
import PreQuestionTextArea from "@/components/lecture/PreQuestionTextArea";

/**
 * write: 수강 확정 학생, 강연 시작 전. 쓰고 내 질문을 고치거나 지웁니다.
 * readonly: 수강 확정 학생, 강연 시작 뒤. 내 질문만 봅니다.
 * locked: 아직 수강이 확정되지 않은 사람. 안내만 봅니다.
 * manage: 연사·학생회. 모든 질문을 봅니다.
 */
export type PreQuestionSectionMode = "write" | "readonly" | "locked" | "manage";

interface PreQuestionSectionProps {
  mode: PreQuestionSectionMode;
  questions: PreQuestion[];
  isLoading?: boolean;
  isError?: boolean;
  /** 성공하면 입력칸을 비웁니다. 실패 안내는 부르는 쪽이 띄웁니다. */
  onCreate?: (content: string) => Promise<unknown>;
  isCreating?: boolean;
  onUpdate?: (preQuestionId: number, content: string) => Promise<unknown>;
  updatingId?: number | null;
  /** 넘기면 삭제 버튼을 보여 줍니다. 확인 창은 부르는 쪽이 띄웁니다. */
  onDelete?: (question: PreQuestion) => void;
  deletingId?: number | null;
}

const primaryButtonClass =
  "focusable cursor-pointer rounded-xl bg-main px-4 py-2 text-sm font-semibold text-gray-900 shadow-e1 transition-shadow hover:shadow-e2 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:shadow-none";

function Notice({ children }: { children: string }) {
  return (
    <p className="mt-5 rounded-2xl bg-gray-100 px-4 py-3.5 text-sm text-gray-600">
      {children}
    </p>
  );
}

export default function PreQuestionSection({
  mode,
  questions,
  isLoading = false,
  isError = false,
  onCreate,
  isCreating = false,
  onUpdate,
  updatingId = null,
  onDelete,
  deletingId = null,
}: PreQuestionSectionProps) {
  const [draft, setDraft] = useState("");
  const isManage = mode === "manage";
  const canEdit = mode === "write";

  const handleCreate = async () => {
    const content = draft.trim();
    if (!content || !onCreate) return;
    try {
      await onCreate(content);
      setDraft("");
    } catch {
      // 안내는 부르는 쪽이 띄우고, 쓴 내용은 고쳐 다시 보낼 수 있게 남겨 둡니다.
    }
  };

  return (
    <section className="mt-16">
      <div className="flex items-baseline gap-2">
        <h2 className="text-2xl font-bold tracking-[-0.02em] text-gray-900">
          사전질문
        </h2>
        {isManage && !isLoading && !isError && (
          <span className="tnum text-sm text-gray-500">{questions.length}</span>
        )}
      </div>
      <p className="mt-2 text-sm text-gray-600">
        {isManage
          ? "수강이 확정된 학생들이 강연 전에 남긴 질문입니다."
          : "강연에서 다뤄 줬으면 하는 내용을 연사에게 미리 남겨 주세요. 연사와 학생회만 볼 수 있습니다."}
      </p>

      {mode === "write" && (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-e1">
          <PreQuestionTextArea
            ariaLabel="사전질문"
            value={draft}
            onChange={setDraft}
            placeholder="예) useMemo는 언제 쓰는 게 좋을까요?"
            actions={
              <button
                type="button"
                disabled={!draft.trim() || isCreating}
                onClick={handleCreate}
                className={primaryButtonClass}
              >
                {isCreating ? "남기는 중" : "질문 남기기"}
              </button>
            }
          />
        </div>
      )}
      {mode === "readonly" && (
        <Notice>강연이 시작돼 사전질문을 더 남기거나 고칠 수 없습니다.</Notice>
      )}
      {mode === "locked" && (
        <Notice>수강이 확정되면 사전질문을 남길 수 있습니다.</Notice>
      )}

      {mode !== "locked" && isLoading && (
        <p className="mt-5 py-6 text-center text-sm text-gray-500">
          질문을 불러오는 중입니다.
        </p>
      )}
      {mode !== "locked" && isError && (
        <p className="mt-5 py-6 text-center text-sm text-gray-500">
          질문을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      )}

      {mode !== "locked" && !isLoading && !isError && questions.length > 0 && (
        <div className="mt-6 flex flex-col gap-2">
          {!isManage && (
            <h3 className="text-sm font-bold text-gray-900">내가 남긴 질문</h3>
          )}
          <ul className="flex flex-col gap-2">
            {questions.map((question) => (
              <PreQuestionItem
                key={question.preQuestionId}
                question={question}
                showAuthor={isManage}
                onUpdate={canEdit ? onUpdate : undefined}
                isUpdating={updatingId === question.preQuestionId}
                onDelete={onDelete}
                isDeleting={deletingId === question.preQuestionId}
              />
            ))}
          </ul>
        </div>
      )}
      {isManage && !isLoading && !isError && questions.length === 0 && (
        <p className="mt-5 rounded-2xl bg-surface py-10 text-center text-sm text-gray-500 shadow-e1">
          아직 남긴 사전질문이 없습니다.
        </p>
      )}
    </section>
  );
}
