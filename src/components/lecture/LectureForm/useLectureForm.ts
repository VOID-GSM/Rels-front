"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  LECTURE_TITLE_MAX_LENGTH,
  LECTURE_DESCRIPTION_MAX_LENGTH,
  LECTURE_MIN_CAPACITY,
  LECTURE_MAX_CAPACITY,
  LECTURE_TAG_MAX_COUNT,
  LECTURE_TAG_MAX_LENGTH,
  LECTURE_TAG_SEPARATOR,
  DEFAULT_LECTURE_DURATION_MINUTES,
  DEFAULT_LIVE_MODE,
  type LectureDurationMinutes,
  type LectureTagAddOutcome,
  type LectureTagAddResult,
} from "@/constants/lecture";
import {
  getEnrollmentOpenAt,
  formatEnrollmentOpenAt,
} from "@/shared/lib/enrollmentWindow";
import { parseLocalDateTime } from "@/shared/lib/serverDateTime";
import type { UserSummary } from "@/entities/user";
import type { LiveMode } from "@/entities/lecture";
import { GRADE_KEYS, type GradeKey } from "@/shared/lib/gradeCapacity";
import type { LectureFormValues, LectureFormData, FormErrors } from "./types";

const DEFAULT_VALUES: LectureFormValues = {
  title: "",
  description: "",
  capacityMode: "total",
  totalCapacity: "",
  grade1: "",
  grade2: "",
  grade3: "",
  lectureLocation: "",
  lectureDate: "",
  lectureTime: "",
  durationMinutes: DEFAULT_LECTURE_DURATION_MINUTES,
  applicationDeadline: "",
  applicationOpenAt: "",
  speakers: [],
  focusGrades: [],
  tags: [],
};

/** 다듬은 태그 하나를 지금 목록에 넣을 수 있는지 봅니다. */
const checkTag = (tag: string, current: string[]): LectureTagAddResult => {
  if (tag.length > LECTURE_TAG_MAX_LENGTH) return "tooLong";
  // 대소문자만 다른 태그는 같은 태그로 봅니다. "React"와 "react"가 함께 붙지 않게.
  const lower = tag.toLowerCase();
  if (current.some((t) => t.toLowerCase() === lower)) return "duplicate";
  if (current.length >= LECTURE_TAG_MAX_COUNT) return "full";
  return "added";
};

export function useLectureForm(
  initialValues?: Partial<LectureFormValues>,
  forceCapacityMode?: "total" | "grade",
  /**
   * 신청 오픈 16:20을 세는 기준 시각입니다. 학생회 승인 시각이고, 승인 전이면
   * 개설 시각입니다. 새로 만들 때는 넘기지 않으면 지금 시각으로 봅니다.
   */
  enrollmentBasisAt?: string | null,
  /**
   * 신청한 학생이 있는지. 있으면 서버가 신청 시작 시각을 못 바꾸게 막아서,
   * 검사를 건너뛰고 처음 값을 그대로 보냅니다.
   */
  hasEnrollments = false,
  /**
   * 정규 릴스인지. 일정을 서버가 정하므로 날짜·시간·신청 기간·진행 시간을
   * 검사하지도 보내지도 않습니다.
   */
  isRegular = false,
  /**
   * 사설 강연인지. 승인 절차가 없어서 신청 시작을 직접 정하지 않으면 개설하자마자
   * 열립니다. 그래서 마감이 16:20 이후인지 보지 않습니다.
   */
  isPrivate = false,
) {
  const init = { ...DEFAULT_VALUES, ...initialValues };
  // DEFAULT_VALUES에 기본값을 두면 수정 화면에서도 늘 false가 돼 정해 둔 시각이 지워집니다.
  const initialUseCustomOpenAt =
    initialValues?.useCustomOpenAt ?? Boolean(initialValues?.applicationOpenAt);

  const [title, setTitle] = useState(init.title ?? "");
  const [description, setDescription] = useState(init.description ?? "");
  const [capacityMode, setCapacityMode] = useState<"total" | "grade">(
    forceCapacityMode ?? init.capacityMode,
  );
  const [totalCapacity, setTotalCapacity] = useState(init.totalCapacity ?? "");
  const [grade1, setGrade1] = useState(init.grade1 ?? "");
  const [grade2, setGrade2] = useState(init.grade2 ?? "");
  const [grade3, setGrade3] = useState(init.grade3 ?? "");
  const [lectureLocation, setLectureLocation] = useState(
    init.lectureLocation ?? "",
  );
  const [lectureDate, setLectureDate] = useState(init.lectureDate ?? "");
  const [lectureTime, setLectureTime] = useState(init.lectureTime ?? "");
  const [durationMinutes, setDurationMinutes] = useState<LectureDurationMinutes>(
    init.durationMinutes ?? DEFAULT_LECTURE_DURATION_MINUTES,
  );
  // 서버가 강연이 시작된 뒤에는 진행 시간을 못 바꾸게 막아서, 수정 화면을 연 시점에 잠급니다.
  const [isDurationLocked] = useState(() => {
    if (!initialValues?.lectureDate || !initialValues?.lectureTime) return false;
    const startAt = parseLocalDateTime(
      `${initialValues.lectureDate}T${initialValues.lectureTime}`,
    );
    return startAt !== null && startAt.getTime() <= Date.now();
  });
  // 새로 만들 때만 기본값(캠 + 화면 공유)으로 시작합니다. 수정인데 값을 모르면 undefined로 두고
  // 선택 영역을 숨기고 요청에서도 빼서, 제목만 고쳐도 서버 값이 바뀌지 않게 합니다.
  const [liveMode, setLiveMode] = useState<LiveMode | undefined>(
    initialValues ? initialValues.liveMode : DEFAULT_LIVE_MODE,
  );
  // 송출 방식과 같습니다. 수정인데 값을 모르면 undefined로 두고 숨깁니다.
  const [liveOnly, setLiveOnly] = useState<boolean | undefined>(
    initialValues ? initialValues.liveOnly : false,
  );
  const [applicationDeadline, setApplicationDeadline] = useState(
    init.applicationDeadline ?? "",
  );
  const [useCustomOpenAt, setUseCustomOpenAt] = useState(
    initialUseCustomOpenAt,
  );
  const [applicationOpenAt, setApplicationOpenAt] = useState(
    init.applicationOpenAt ?? "",
  );
  const [speakers, setSpeakers] = useState<UserSummary[]>(init.speakers ?? []);
  const [focusGrades, setFocusGrades] = useState<GradeKey[]>(
    init.focusGrades ?? [],
  );
  const [tags, setTags] = useState<string[]>(init.tags ?? []);
  // 새로 만들 때는 받지 않기로 시작합니다. 수정인데 값을 모르면 undefined로 두고 보내지 않습니다.
  const [preQuestionEnabled, setPreQuestionEnabled] = useState<
    boolean | undefined
  >(initialValues ? initialValues.preQuestionEnabled : false);
  const [errors, setErrors] = useState<FormErrors>({});

  const clearError = (key: keyof FormErrors) => {
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const toggleFocusGrade = (grade: GradeKey) => {
    clearError("focusGrades");
    setFocusGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade],
    );
  };

  /**
   * 쉼표·줄바꿈으로 나눠 앞에서부터 넣습니다. 쉼표가 든 태그는 만들지 않습니다.
   * 하나라도 못 넣었으면 처음 실패한 까닭을, 모두 넣었으면 "added"를 돌려주고,
   * 너무 길거나 꽉 차서 못 넣은 조각은 leftover로 돌려줘 입력칸에 남기게 합니다.
   */
  const addTag = (raw: string): LectureTagAddOutcome => {
    const pieces = raw
      .split(LECTURE_TAG_SEPARATOR)
      .map((piece) => piece.trim())
      .filter(Boolean);
    if (pieces.length === 0) return { result: "empty", leftover: [] };

    const next = [...tags];
    const leftover: string[] = [];
    let failure: LectureTagAddResult | null = null;
    for (const tag of pieces) {
      const result = checkTag(tag, next);
      if (result === "added") next.push(tag);
      else failure ??= result;
      if (result === "tooLong" || result === "full") leftover.push(tag);
    }

    if (next.length !== tags.length) setTags(next);
    return { result: failure ?? "added", leftover };
  };

  const removeTag = (index: number) => {
    setTags((prev) => prev.filter((_, i) => i !== index));
  };

  const handleModeChange = (mode: "total" | "grade") => {
    setCapacityMode(mode);
    setErrors({});
  };

  const handleLiveOnlyChange = (next: boolean) => {
    setLiveOnly(next);
    // 숨겨지는 장소·정원 칸의 오류가 남아 있으면 다시 켰을 때 엉뚱하게 보입니다.
    setErrors({});
  };

  const validate = (): boolean => {
    const next: FormErrors = {};
    const missingFields: string[] = [];
    let capacityToastMessage: string | null = null;
    let dateToastMessage: string | null = null;

    if (!title.trim()) {
      next.title = "강연 제목을 입력해 주세요.";
      missingFields.push("강연 제목");
    } else if (title.trim().length > LECTURE_TITLE_MAX_LENGTH) {
      next.title = `강연 제목은 ${LECTURE_TITLE_MAX_LENGTH}자 이내로 입력해 주세요.`;
    }

    if (!description.trim()) {
      next.description = "강연 내용을 입력해 주세요.";
      missingFields.push("강연 내용");
    } else if (description.trim().length > LECTURE_DESCRIPTION_MAX_LENGTH) {
      next.description = `강연 내용은 ${LECTURE_DESCRIPTION_MAX_LENGTH}자 이내로 입력해 주세요.`;
    }

    // 라이브로만 하면 좌석이 없어서 정원과 장소를 보지 않습니다.
    if (liveOnly) {
      // 검사할 정원이 없습니다.
    } else if (capacityMode === "total") {
      const total = Number(totalCapacity);
      if (totalCapacity === "") {
        next.totalCapacity = "최대 인원을 입력해 주세요.";
        missingFields.push("최대 인원");
      } else if (Number.isNaN(total) || total < 0 || !Number.isInteger(total)) {
        next.totalCapacity = "0명 이상의 정수를 입력해 주세요.";
        capacityToastMessage = "최대 인원은 0명 이상의 정수로 입력해 주세요.";
      } else if (total < LECTURE_MIN_CAPACITY || total > LECTURE_MAX_CAPACITY) {
        next.totalCapacity = `${LECTURE_MIN_CAPACITY}명 이상 ${LECTURE_MAX_CAPACITY}명 이하로 입력해 주세요.`;
        capacityToastMessage = `강연 최대 인원은 ${LECTURE_MIN_CAPACITY}명 이상 ${LECTURE_MAX_CAPACITY}명 이하로 설정해 주세요.`;
      }
    } else {
      const g1 = Number(grade1);
      const g2 = Number(grade2);
      const g3 = Number(grade3);

      if (grade1 === "") {
        next.grade1 = "1학년 인원을 입력해 주세요.";
        missingFields.push("1학년 인원");
      } else if (Number.isNaN(g1) || g1 < 0 || !Number.isInteger(g1)) {
        next.grade1 = "0명 이상의 정수를 입력해 주세요.";
        capacityToastMessage =
          capacityToastMessage ??
          "학년별 인원은 0명 이상의 정수로 입력해 주세요.";
      }
      if (grade2 === "") {
        next.grade2 = "2학년 인원을 입력해 주세요.";
        missingFields.push("2학년 인원");
      } else if (Number.isNaN(g2) || g2 < 0 || !Number.isInteger(g2)) {
        next.grade2 = "0명 이상의 정수를 입력해 주세요.";
        capacityToastMessage =
          capacityToastMessage ??
          "학년별 인원은 0명 이상의 정수로 입력해 주세요.";
      }
      if (grade3 === "") {
        next.grade3 = "3학년 인원을 입력해 주세요.";
        missingFields.push("3학년 인원");
      } else if (Number.isNaN(g3) || g3 < 0 || !Number.isInteger(g3)) {
        next.grade3 = "0명 이상의 정수를 입력해 주세요.";
        capacityToastMessage =
          capacityToastMessage ??
          "학년별 인원은 0명 이상의 정수로 입력해 주세요.";
      }

      if (!next.grade1 && !next.grade2 && !next.grade3) {
        const total = g1 + g2 + g3;
        if (total < LECTURE_MIN_CAPACITY || total > LECTURE_MAX_CAPACITY) {
          const message = `학년별 인원 합계는 ${LECTURE_MIN_CAPACITY}명 이상 ${LECTURE_MAX_CAPACITY}명 이하로 입력해 주세요.`;
          next.grade1 = message;
          next.grade2 = message;
          next.grade3 = message;
          capacityToastMessage = message;
        }
      }
    }

    // 학년별 정원에서 0명인 학년은 신청할 수 없어서, 서버가 중점 학년으로 받지 않습니다.
    if (!liveOnly && capacityMode === "grade") {
      const gradeCapacity: Record<GradeKey, string> = {
        "1": grade1,
        "2": grade2,
        "3": grade3,
      };
      const closedFocusGrades = GRADE_KEYS.filter(
        (grade) =>
          focusGrades.includes(grade) && Number(gradeCapacity[grade]) === 0,
      );
      if (closedFocusGrades.length > 0) {
        const message = `정원이 0명인 ${closedFocusGrades.join("·")}학년은 중점 학년으로 고를 수 없습니다.`;
        next.focusGrades = message;
        capacityToastMessage = capacityToastMessage ?? message;
      }
    }

    if (!liveOnly && !lectureLocation.trim()) {
      next.lectureLocation = "장소를 입력해 주세요.";
      missingFields.push("장소");
    }
    if (!isRegular && !lectureDate) {
      next.lectureDate = "날짜를 입력해 주세요.";
      missingFields.push("날짜");
    }
    if (!isRegular && !lectureTime) {
      next.lectureTime = "시간을 입력해 주세요.";
      missingFields.push("시간");
    }
    if (!isRegular && !applicationDeadline) {
      next.applicationDeadline = "신청 마감일을 입력해 주세요.";
      missingFields.push("신청 마감일");
    }
    // 신청한 학생이 있으면 시작 시각은 처음 값 그대로 보내므로 따로 검사하지 않습니다.
    if (
      !isRegular &&
      !hasEnrollments &&
      useCustomOpenAt &&
      !applicationOpenAt
    ) {
      next.applicationOpenAt = "신청 시작 시각을 입력해 주세요.";
      missingFields.push("신청 시작 시각");
    }

    // 정규 릴스는 일정 칸이 없습니다. 값을 모두 비워 아래 날짜 검사를 건너뜁니다.
    const lectureDateTime =
      !isRegular && lectureDate && lectureTime
        ? parseLocalDateTime(`${lectureDate}T${lectureTime}`)
        : null;
    const deadlineDateTime = isRegular
      ? null
      : parseLocalDateTime(applicationDeadline);
    const isDateChanged =
      lectureDate !== init.lectureDate || lectureTime !== init.lectureTime;
    const isDeadlineChanged = applicationDeadline !== init.applicationDeadline;
    const openDateTime = !isRegular && useCustomOpenAt
      ? parseLocalDateTime(applicationOpenAt)
      : null;
    const isOpenAtChanged = applicationOpenAt !== init.applicationOpenAt;

    if (
      lectureDateTime &&
      isDateChanged &&
      lectureDateTime.getTime() < Date.now()
    ) {
      next.lectureDate = "현재 날짜/시간 이후로 선택해 주세요.";
      next.lectureTime = "현재 날짜/시간 이후로 선택해 주세요.";
      dateToastMessage =
        "강연 날짜와 시간은 현재보다 이전으로 설정할 수 없습니다.";
    }

    if (
      deadlineDateTime &&
      isDeadlineChanged &&
      deadlineDateTime.getTime() < Date.now()
    ) {
      next.applicationDeadline = "현재 날짜/시간 이후로 선택해 주세요.";
      dateToastMessage =
        dateToastMessage ??
        "신청 마감일은 현재보다 이전으로 설정할 수 없습니다.";
    }

    if (
      openDateTime &&
      !hasEnrollments &&
      isOpenAtChanged &&
      openDateTime.getTime() < Date.now()
    ) {
      next.applicationOpenAt = "현재 날짜/시간 이후로 선택해 주세요.";
      dateToastMessage =
        dateToastMessage ??
        "신청 시작 시각은 현재보다 이전으로 설정할 수 없습니다.";
    }

    // 백엔드는 "시작 < 마감"만 통과시킵니다. 같은 시각이면 거절이라 >= 입니다.
    if (
      openDateTime &&
      deadlineDateTime &&
      openDateTime.getTime() >= deadlineDateTime.getTime()
    ) {
      // 시작 시각을 못 바꾸는 상태면 고칠 수 있는 마감 칸에 알립니다.
      if (hasEnrollments) {
        next.applicationDeadline = "신청 마감은 신청 시작 이후여야 합니다.";
      } else {
        next.applicationOpenAt = "신청 시작은 신청 마감 이전이어야 합니다.";
      }
      dateToastMessage =
        dateToastMessage ??
        "신청 시작 시각은 신청 마감일보다 이전으로 정해 주세요.";
    }

    // 직접 정하지 않으면 신청은 16:20에 열립니다. 그전에 마감하면 아무도 신청할 수 없습니다.
    // 직접 정하던 걸 16:20으로 되돌린 경우도 마감이 그대로라 다시 봐야 합니다.
    const isOpenModeChanged = useCustomOpenAt !== initialUseCustomOpenAt;
    const enrollmentOpenAt = useCustomOpenAt || isPrivate
      ? null
      : getEnrollmentOpenAt(enrollmentBasisAt ?? new Date().toISOString());

    if (
      deadlineDateTime &&
      (isDeadlineChanged || isOpenModeChanged) &&
      enrollmentOpenAt &&
      deadlineDateTime.getTime() <= enrollmentOpenAt.getTime()
    ) {
      const openText = formatEnrollmentOpenAt(enrollmentOpenAt);
      next.applicationDeadline = `${openText} 이후로 선택해 주세요.`;
      dateToastMessage =
        dateToastMessage ??
        `신청은 ${openText}부터 받습니다. 마감은 그 이후로 정해 주세요.`;
    }

    if (
      lectureDateTime &&
      deadlineDateTime &&
      // 백엔드는 "마감 < 강연 시작"만 통과시킵니다. 같은 시각이면 거절이라 >= 입니다.
      deadlineDateTime.getTime() >= lectureDateTime.getTime()
    ) {
      next.applicationDeadline = "신청 마감일은 강연 일시 이전이어야 합니다.";
      dateToastMessage =
        dateToastMessage ??
        "신청 마감일은 강연 일시보다 이후로 설정할 수 없습니다.";
    }

    setErrors(next);

    if (missingFields.length > 0) {
      toast.error(`${missingFields.join(", ")} 항목을 입력해 주세요.`);
    } else if (capacityToastMessage) {
      toast.error(capacityToastMessage);
    } else if (dateToastMessage) {
      toast.error(dateToastMessage);
    }

    return Object.keys(next).length === 0;
  };

  const buildSubmitData = (): LectureFormData => ({
    title: title.trim(),
    description: description.trim(),
    ...(liveOnly
      ? { totalCapacity: null, capacityByGrade: null }
      : capacityMode === "total"
        ? { totalCapacity: Number(totalCapacity), capacityByGrade: null }
        : {
            totalCapacity: null,
            capacityByGrade: {
              "1": Number(grade1),
              "2": Number(grade2),
              "3": Number(grade3),
            },
          }),
    lectureLocation: liveOnly ? null : lectureLocation.trim(),
    ...(isRegular
      ? {}
      : {
          lectureDate,
          lectureTime,
          applicationDeadline,
          // 신청한 학생이 있으면 처음 값을 그대로 보내야 서버가 바뀌지 않았다고 봅니다.
          applicationOpenAt: hasEnrollments
            ? initialValues?.applicationOpenAt || null
            : useCustomOpenAt
              ? applicationOpenAt
              : null,
          durationMinutes,
        }),
    speakerIds: speakers.map((speaker) => speaker.userId),
    preQuestionEnabled,
    liveMode,
    liveOnly,
    // 폼에 든 값을 늘 그대로 보냅니다. 모두 지웠으면 빈 배열로 보내 서버 값도 비웁니다.
    targetGrades: GRADE_KEYS.filter((grade) => focusGrades.includes(grade)).map(
      Number,
    ),
    tags,
  });

  return {
    values: {
      title,
      description,
      capacityMode,
      totalCapacity,
      grade1,
      grade2,
      grade3,
      lectureLocation,
      lectureDate,
      lectureTime,
      durationMinutes,
      liveMode,
      liveOnly,
      applicationDeadline,
      useCustomOpenAt,
      applicationOpenAt,
      speakers,
      focusGrades,
      tags,
      preQuestionEnabled,
    },
    setters: {
      setTitle,
      setDescription,
      setTotalCapacity,
      setGrade1,
      setGrade2,
      setGrade3,
      setLectureLocation,
      setLectureDate,
      setLectureTime,
      setDurationMinutes,
      setLiveMode,
      setApplicationDeadline,
      setUseCustomOpenAt,
      setApplicationOpenAt,
      setSpeakers,
      setFocusGrades,
      setTags,
      setPreQuestionEnabled,
      toggleFocusGrade,
      addTag,
      removeTag,
    },
    errors,
    clearError,
    handleModeChange,
    handleLiveOnlyChange,
    isDurationLocked,
    validate,
    buildSubmitData,
  };
}
