import { useState } from "react";
import { toast } from "sonner";
import {
  useUploadLectureMaterial,
  useDownloadLectureMaterial,
  useDeleteLectureMaterial,
} from "@/entities/lecture";
import type { LectureMaterial } from "@/entities/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

/**
 * 강연 상세의 자료 올리기·받기·지우기를 묶습니다.
 * 연사가 올리고, 연사·학생회가 지우고, 강연을 볼 수 있는 사람은 누구나 받습니다.
 */
export function useLectureMaterialActions(lectureId: number) {
  const { mutate: upload, isPending: isUploading } = useUploadLectureMaterial(
    lectureId,
    {
      onSuccess: () => toast.success("자료를 올렸습니다."),
      onError: (error) =>
        toast.error(
          getApiErrorMessage(error, {
            preferServerMessage: true,
            statusMessages: {
              403: "연사만 자료를 올릴 수 있습니다.",
              413: "파일은 50MB 이하만 올릴 수 있습니다.",
            },
          }) || "자료를 올리지 못했습니다.",
        ),
    },
  );

  const {
    mutate: download,
    isPending: isDownloading,
    variables: downloadingMaterial,
  } = useDownloadLectureMaterial(lectureId, {
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, {
          statusMessages: { 404: "자료를 찾을 수 없습니다." },
        }) || "자료를 받지 못했습니다. 잠시 후 다시 시도해 주세요.",
      ),
  });

  const [deleteTarget, setDeleteTarget] = useState<LectureMaterial | null>(
    null,
  );
  const { mutate: deleteMutation, isPending: isDeleting } =
    useDeleteLectureMaterial(lectureId, {
      onSuccess: () => {
        setDeleteTarget(null);
        toast.success("자료를 지웠습니다.");
      },
      onError: (error) => {
        setDeleteTarget(null);
        toast.error(
          getApiErrorMessage(error, {
            preferServerMessage: true,
            statusMessages: {
              403: "연사와 학생회만 자료를 지울 수 있습니다.",
              404: "이미 지워진 자료입니다.",
            },
          }) || "자료를 지우지 못했습니다.",
        );
      },
    });

  return {
    upload,
    isUploading,
    download,
    downloadingId: isDownloading
      ? (downloadingMaterial?.materialId ?? null)
      : null,
    deleteTarget,
    requestDelete: setDeleteTarget,
    cancelDelete: () => setDeleteTarget(null),
    confirmDelete: () => {
      if (deleteTarget) deleteMutation(deleteTarget.materialId);
    },
    isDeleting,
    deletingId: isDeleting ? (deleteTarget?.materialId ?? null) : null,
  };
}
