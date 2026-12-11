/**
 * 중점 학년·발표 분류 태그 미리보기. 개발 서버 전용입니다.
 * 백엔드가 focusGrades / tags 를 내려주기 시작하면 이 파일은 지워도 됩니다.
 */
import { useSyncExternalStore } from "react";
import type { GradeKey } from "@/shared/lib/gradeCapacity";
import type { LectureType } from "./types";

const PREVIEW_QUERY_KEY = "preview";
const PREVIEW_QUERY_VALUE = "grade-tag";

interface GradeTagPreviewSet {
  focusGrades: GradeKey[];
  tags: string[];
}

/**
 * 레이아웃 극단 상황을 보려고 섞어 둔 예시 세트입니다.
 * 태그 0·1·5개(10자 꽉 찬 것 포함), 학년 0·1·3개를 골고루 섞었습니다.
 */
const PREVIEW_SETS: readonly GradeTagPreviewSet[] = [
  { focusGrades: ["1"], tags: ["웹"] },
  {
    focusGrades: ["1", "2", "3"],
    tags: ["알고리즘문제풀이전략", "TypeScript", "React", "백엔드", "협업"],
  },
  { focusGrades: [], tags: [] },
  { focusGrades: ["2", "3"], tags: ["인공지능", "Python"] },
  { focusGrades: ["3"], tags: [] },
  { focusGrades: [], tags: ["네트워크보안기초실습", "CTF", "리눅스"] },
];

/**
 * 미리보기를 켤지. 개발 서버이고 URL에 `?preview=grade-tag` 가 있을 때만 true입니다.
 * production 에서는 항상 false입니다.
 *
 * 서버 렌더 결과에는 window가 없어 항상 false가 나오므로, 렌더 중에 바로 읽으면
 * hydration 불일치가 납니다. 컴포넌트에서는 이 함수 대신 useGradeTagPreview()를 쓰세요.
 *
 * 개발 서버 전용. 백엔드가 값을 내려주면 지워도 됩니다.
 */
const isGradeTagPreviewEnabled = (): boolean => {
  if (process.env.NODE_ENV !== "development") return false;
  if (typeof window === "undefined") return false;

  return (
    new URLSearchParams(window.location.search).get(PREVIEW_QUERY_KEY) ===
    PREVIEW_QUERY_VALUE
  );
};

/**
 * 비어 있는 focusGrades / tags 를 예시 값으로 채웁니다.
 * 서버가 값을 준 필드(undefined가 아닌 필드)는 그대로 둡니다.
 * lectureId로 세트를 고르므로 같은 강연은 매 렌더 같은 결과가 나옵니다.
 *
 * 켤지 말지는 판단하지 않습니다. useGradeTagPreview()가 true일 때만 부르세요.
 *
 * 개발 서버 전용. 백엔드가 값을 내려주면 지워도 됩니다.
 */
export const withGradeTagPreview = <
  T extends Pick<LectureType, "lectureId" | "focusGrades" | "tags">,
>(
  lecture: T,
): T => {
  if (lecture.focusGrades !== undefined && lecture.tags !== undefined) {
    return lecture;
  }

  const index =
    ((lecture.lectureId % PREVIEW_SETS.length) + PREVIEW_SETS.length) %
    PREVIEW_SETS.length;
  const preview = PREVIEW_SETS[index];

  return {
    ...lecture,
    focusGrades: lecture.focusGrades ?? [...preview.focusGrades],
    tags: lecture.tags ?? [...preview.tags],
  };
};

/** URL 쿼리는 화면에 있는 동안 바뀌지 않는다고 보고 구독하지 않습니다. */
const subscribeNever = () => () => {};
const previewOnServer = () => false;

/**
 * 미리보기를 켤지. 서버 렌더·hydration 때는 false로 두고, hydration이 끝난 뒤
 * 클라이언트 값(URL)으로 다시 그려서 불일치가 나지 않습니다.
 */
export const useGradeTagPreview = (): boolean =>
  useSyncExternalStore(
    subscribeNever,
    isGradeTagPreviewEnabled,
    previewOnServer,
  );
