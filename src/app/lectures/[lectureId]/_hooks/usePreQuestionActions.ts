import { useState } from "react";
import { toast } from "sonner";
import {
  useCreatePreQuestion,
  useUpdatePreQuestion,
  useDeletePreQuestion,
} from "@/entities/lecture";
import type { PreQuestion } from "@/entities/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

const showPreQuestionError = (error: Error, fallback: string) =>
  toast.error(
    getApiErrorMessage(error, {
      preferServerMessage: true,
      statusMessages: {
        403: "수강이 확정된 학생만 강연 시작 전까지 남길 수 있습니다.",
        404: "이미 지워진 사전질문입니다.",
      },
    }) || fallback,
  );

/**
 * 강연 상세의 사전질문 쓰기·고치기·지우기를 묶습니다.
 * 결과 토스트와 지울 질문(확인 창 대상)을 여기서 관리합니다.
 */
export function usePreQuestionActions(lectureId: number) {
  const { mutateAsync: create, isPending: isCreating } = useCreatePreQuestion(
    lectureId,
    {
      onSuccess: () => toast.success("사전질문을 남겼습니다."),
      onError: (error) =>
        showPreQuestionError(error, "사전질문을 남기지 못했습니다."),
    },
  );

  const {
    mutateAsync: updateMutation,
    isPending: isUpdating,
    variables: updatingVariables,
  } = useUpdatePreQuestion(lectureId, {
    onSuccess: () => toast.success("사전질문을 고쳤습니다."),
    onError: (error) =>
      showPreQuestionError(error, "사전질문을 고치지 못했습니다."),
  });

  const [deleteTarget, setDeleteTarget] = useState<PreQuestion | null>(null);
  const { mutate: deleteMutation, isPending: isDeleting } =
    useDeletePreQuestion(lectureId, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast.success("사전질문을 지웠습니다.");
      },
      onError: (error) => {
        setDeleteTarget(null);
        showPreQuestionError(error, "사전질문을 지우지 못했습니다.");
      },
    });

  return {
    create,
    isCreating,
    update: (preQuestionId: number, content: string) =>
      updateMutation({ preQuestionId, content }),
    updatingId: isUpdating ? (updatingVariables?.preQuestionId ?? null) : null,
    deleteTarget,
    requestDelete: setDeleteTarget,
    cancelDelete: () => setDeleteTarget(null),
    confirmDelete: () => {
      if (deleteTarget) deleteMutation(deleteTarget.preQuestionId);
    },
    isDeleting,
    deletingId: isDeleting ? (deleteTarget?.preQuestionId ?? null) : null,
  };
}
