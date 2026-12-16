import { useQuery } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import { parseServerDateTime } from "@/shared/lib/serverDateTime";
import type { LiveApplicant } from "./types";

// 응답 모양이 아직 정해지지 않아 배열과 페이지 형태를 모두 받습니다.
type LiveApplicantsResponse = LiveApplicant[] | { content?: LiveApplicant[] };

const toList = (data: LiveApplicantsResponse | null | undefined) => {
  if (Array.isArray(data)) return data;
  return data?.content ?? [];
};

// 신청 시각은 서버가 찍는 값이라 오프셋 없이 UTC로 옵니다.
const getAppliedAtTime = (appliedAt: string | null) =>
  parseServerDateTime(appliedAt)?.getTime() ?? null;

/**
 * 수강 확정자를 먼저, 그다음 먼저 신청한 순서로 세웁니다.
 * 시각이 비어 있으면 서버가 준 순서를 그대로 둡니다.
 */
const sortApplicants = (applicants: LiveApplicant[]) => {
  return [...applicants].sort((a, b) => {
    if (a.enrolled !== b.enrolled) return a.enrolled ? -1 : 1;

    const aTime = getAppliedAtTime(a.appliedAt);
    const bTime = getAppliedAtTime(b.appliedAt);
    if (aTime == null || bTime == null) return 0;

    return aTime - bTime;
  });
};

const getLiveApplicants = async (id: number): Promise<LiveApplicant[]> => {
  const data = await get<LiveApplicantsResponse>(
    lectureUrl.getLiveApplicants(id),
  );
  return sortApplicants(toList(data));
};

interface UseGetLiveApplicantsOptions {
  enabled?: boolean;
}

/** 라이브 시청 신청자 목록. 연사·학생회만 볼 수 있어 화면에서 enabled로 막습니다. */
export const useGetLiveApplicants = (
  lectureId: number,
  options?: UseGetLiveApplicantsOptions,
) => {
  return useQuery({
    queryKey: lectureQueryKeys.getLiveApplicants(lectureId),
    queryFn: () => getLiveApplicants(lectureId),
    enabled: !!lectureId && (options?.enabled ?? true),
    retry: false,
  });
};
