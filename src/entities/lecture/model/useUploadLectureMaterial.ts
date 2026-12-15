import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LectureMaterial } from "./types";

/** 50MB를 올리는 데 기본 10초는 짧아서 업로드만 넉넉히 기다립니다. */
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;

interface UseUploadLectureMaterialOptions {
  onSuccess?: (material: LectureMaterial) => void;
  onError?: (error: Error) => void;
}

/**
 * 강연 자료를 올립니다. 연사만 올릴 수 있고, PPT(.ppt, .pptx)·PDF만 파일당 50MB,
 * 강연당 10개까지 받습니다. 올린 자료는 강연 상세 응답의 materials로 내려옵니다.
 */
export const useUploadLectureMaterial = (
  lectureId: number,
  options?: UseUploadLectureMaterialOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      // 기본 Content-Type이 JSON이라 그대로 두면 FormData를 JSON으로 바꿔 버립니다.
      // multipart로 알려 주면 브라우저가 경계값을 붙여 보냅니다.
      return post<LectureMaterial, FormData>(
        lectureUrl.uploadMaterial(lectureId),
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: UPLOAD_TIMEOUT_MS,
        },
      );
    },
    onSuccess: (material) => {
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getOne(lectureId),
      });
      options?.onSuccess?.(material);
    },
    onError: (error: Error) => options?.onError?.(error),
  });
};
