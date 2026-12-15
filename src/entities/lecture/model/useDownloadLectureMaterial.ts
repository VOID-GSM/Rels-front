import { useMutation } from "@tanstack/react-query";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import { saveBlob } from "@/shared/lib/saveBlob";
import type { LectureMaterial } from "./types";

/** 큰 파일을 받는 동안 기본 10초에 끊기지 않게 넉넉히 기다립니다. */
const DOWNLOAD_TIMEOUT_MS = 5 * 60 * 1000;

interface UseDownloadLectureMaterialOptions {
  onError?: (error: Error, material: LectureMaterial) => void;
}

/**
 * 강연 자료를 내려받습니다. 강연을 볼 수 있는 사람이면 누구나 받을 수 있습니다.
 * 요청에 로그인 토큰을 실어야 해서 링크 대신 파일을 받아 온 뒤 원래 이름으로 저장합니다.
 */
export const useDownloadLectureMaterial = (
  lectureId: number,
  options?: UseDownloadLectureMaterialOptions,
) => {
  return useMutation({
    mutationFn: async (material: LectureMaterial) => {
      const blob = await get<Blob>(
        lectureUrl.downloadMaterial(lectureId, material.materialId),
        { responseType: "blob", timeout: DOWNLOAD_TIMEOUT_MS },
      );
      saveBlob(blob, material.originalName);
    },
    onError: (error: Error, material) => options?.onError?.(error, material),
  });
};
