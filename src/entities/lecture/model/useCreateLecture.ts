import { useMutation, useQueryClient } from "@tanstack/react-query";
import { lectureQueryKeys } from "@/shared/api/queryKeys";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LectureType, GradeCapacities, LiveMode } from "./types";

interface CreateLectureReqType {
  title: string;
  description: string;
  capacityByGrade?: GradeCapacities | null;
  totalCapacity?: number | null;
  lectureLocation?: string | null;
  lectureDate?: string | null;
  lectureTime?: string | null;
  /**
   * 신청 마감 시각. 정규 릴스는 서버가 정하므로 보내지 않습니다.
   * 특별 강연은 서버가 계산해 주지 않으니 요청에 반드시 담아야 하고,
   * 빠지면 400입니다. 사용자가 입력한 로컬 시각 문자열(`2026-09-10T18:00`)이라
   * 서버가 찍는 UTC 시각과 달리 parseServerDateTime을 쓰면 안 됩니다.
   * 서버는 "마감 < 강연 시작"만 검사합니다.
   */
  applicationDeadline?: string | null;
  /**
   * 강연자가 직접 정한 신청 시작 시각. 비어 있으면 학생회가 수락한 날 16:20부터
   * 받습니다. 사용자가 입력한 로컬 시각 문자열이라 parseServerDateTime을 쓰면 안 됩니다.
   */
  applicationOpenAt?: string | null;
  /** 개설자 외 연사자들의 userId. */
  speakerIds?: number[];
  /** 사전질문을 받을지. 생성에서 빼면 false, 수정에서 빼면 기존 값을 유지합니다. */
  preQuestionEnabled?: boolean;
  /** 진행 시간(분). 60 또는 120만 받고, 빼면 60분입니다. */
  durationMinutes?: number;
  /** 중점 학년(1~3). 빈 배열이면 전 학년 대상입니다. 수정에서 빼면 기존 값을 유지합니다. */
  targetGrades?: number[];
  /** 발표 분류 태그. 서버가 앞뒤 공백·맨 앞 #·대소문자만 다른 중복을 정리합니다. */
  tags?: string[];
  /**
   * 라이브 송출 방식. 개설에서 빼면 백엔드 기본값을 씁니다.
   * 백엔드가 아직 받지 않으면 모르는 필드라 무시됩니다.
   */
  liveMode?: LiveMode;
  /**
   * 라이브로만 진행할지. true면 장소와 정원을 보내도 서버가 버립니다.
   * 빼면 false입니다.
   */
  liveOnly?: boolean;
  /**
   * 사설 강연이면 true. 학생회 승인 없이 바로 공개되고, 일정은 특별 강연처럼
   * 직접 보내야 합니다. 신청 시작 시각을 비우면 개설하자마자 신청을 받습니다.
   */
  privateLecture?: boolean;
}

const createLecture = (data: CreateLectureReqType): Promise<LectureType> => {
  return post<LectureType, CreateLectureReqType>(lectureUrl.create(), data);
};

export const useCreateLecture = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createLecture,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: lectureQueryKeys.all });
    },
  });
};
