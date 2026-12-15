import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { del } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";

interface UseDeleteLectureMaterialOptions {
  onSuccess?: (materialId: number) => void;
  onError?: (error: Error, materialId: number) => void;
}

/** 강연 자료를 지웁니다. 연사와 학생회만 지울 수 있습니다. */
export const useDeleteLectureMaterial = (
  lectureId: number,
  options?: UseDeleteLectureMaterialOptions,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (materialId: number) =>
      del<void>(lectureUrl.deleteMaterial(lectureId, materialId)),
    onSuccess: (_, materialId) => {
      queryClient.invalidateQueries({
        queryKey: lectureQueryKeys.getOne(lectureId),
      });
      options?.onSuccess?.(materialId);
    },
    onError: (error: Error, materialId) =>
      options?.onError?.(error, materialId),
  });
};
