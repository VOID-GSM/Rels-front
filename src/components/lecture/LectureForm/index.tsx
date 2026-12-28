"use client";

import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import MarkdownTextArea from "@/components/common/MarkdownTextArea";
import TimeField from "@/components/common/TimeField";
import DateTimeField from "@/components/common/DateTimeField";
import SpeakerPicker from "@/components/lecture/SpeakerPicker";
import FocusGradeToggle from "@/components/lecture/FocusGradeToggle";
import TagInput from "@/components/lecture/TagInput";
import FormSection, { FormActions } from "@/components/layout/FormSection";
import { useLectureForm } from "./useLectureForm";
import { ENROLLMENT_OPEN_TIME } from "@/shared/lib/enrollmentWindow";
import {
  LECTURE_TITLE_MAX_LENGTH as TITLE_MAX_LENGTH,
  LECTURE_DESCRIPTION_MAX_LENGTH as DESCRIPTION_MAX_LENGTH,
  LECTURE_TAG_MAX_COUNT,
  LECTURE_TAG_MAX_LENGTH,
  LECTURE_DURATION_OPTIONS,
  LIVE_MODE_OPTIONS,
} from "@/constants/lecture";
import { addMinutesToTime } from "@/shared/lib/formatLectureSchedule";
import type { LectureFormValues, LectureFormData } from "./types";

export type { LectureFormValues, LectureFormData };

interface LectureFormProps {
  initialValues?: Partial<LectureFormValues>;
  onSubmit: (data: LectureFormData) => void;
  isPending: boolean;
  submitLabel: string;
  extraAction?: React.ReactNode;
  forceCapacityMode?: "total" | "grade";
  /** 개설자 본인. 이미 연사자라서 연사자 검색 결과에서 걸러 냅니다. */
  creatorId?: number;
  /**
   * 신청 오픈 16:20을 세는 기준 시각입니다. 학생회 승인 시각이고, 승인 전이면
   * 개설 시각입니다. 새로 만들 때는 넘기지 않으면 지금 시각으로 봅니다.
   */
  enrollmentBasisAt?: string | null;
  /** 신청한 학생이 있으면 서버가 신청 시작 시각을 못 바꾸게 막아서 잠가 둡니다. */
  hasEnrollments?: boolean;
  /** 정규 릴스는 일정을 서버가 정해서 날짜·시간·신청 기간·진행 시간 칸을 두지 않습니다. */
  isRegular?: boolean;
  /** 사설 강연은 학생회 승인이 없고 신청을 개설자가 수락해서 안내 문구가 다릅니다. */
  isPrivate?: boolean;
  /** 제출 버튼 바로 위에 두는 내용. 개설 전에 받아야 하는 동의에 씁니다. */
  beforeActions?: React.ReactNode;
  /** 개설할 수 없는 요일처럼, 채워도 저장할 수 없을 때 버튼을 잠급니다. */
  submitDisabled?: boolean;
}

export default function LectureForm({
  initialValues,
  onSubmit,
  isPending,
  submitLabel,
  extraAction,
  forceCapacityMode,
  creatorId,
  enrollmentBasisAt,
  hasEnrollments = false,
  isRegular = false,
  isPrivate = false,
  beforeActions,
  submitDisabled = false,
}: LectureFormProps) {
  const {
    values,
    setters,
    errors,
    clearError,
    handleModeChange,
    handleLiveOnlyChange,
    isDurationLocked,
    validate,
    buildSubmitData,
  } = useLectureForm(
    initialValues,
    forceCapacityMode,
    enrollmentBasisAt,
    hasEnrollments,
    isRegular,
    isPrivate,
  );

  const {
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
  } = values;

  const {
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
    setPreQuestionEnabled,
    toggleFocusGrade,
    addTag,
    removeTag,
  } = setters;

  // 좌석 신청자가 있는 강연은 라이브 전용으로 바꿀 수 없습니다. 이미 라이브 전용이면 되돌릴 수는 있습니다.
  const isLiveOnlyLocked = hasEnrollments && !liveOnly;

  // 이미 연 사설 강연은 "개설하면 바로"로 되돌릴 수 없어서 시작 시각 칸만 둡니다.
  const isOpenModeHidden = isPrivate && initialValues !== undefined;

  const handleSubmit = () => {
    if (!validate()) return;
    onSubmit(buildSubmitData());
  };

  return (
    <div className="flex flex-col">
      <FormSection
        title="어떤 강연인가요"
        description="목록에서 가장 먼저 보이는 정보입니다. 무엇을 다루는지 한 줄로 알 수 있게 적어 주세요."
      >
        <div className="flex flex-col gap-1">
          <Input
            label="강연 제목"
            placeholder="예) React 렌더링 최적화 파헤치기"
            value={title}
            maxLength={TITLE_MAX_LENGTH}
            onChange={(e) => {
              setTitle(e.target.value.slice(0, TITLE_MAX_LENGTH));
              clearError("title");
            }}
            error={errors.title}
          />
          <p className="tnum text-right text-xs text-gray-500">
            {title.length}/{TITLE_MAX_LENGTH}
          </p>
        </div>

        <MarkdownTextArea
          label="강연 내용"
          placeholder="다룰 주제, 준비물, 미리 알아두면 좋은 것을 적어 주세요. 마크다운을 쓸 수 있습니다."
          value={description}
          maxLength={DESCRIPTION_MAX_LENGTH}
          rows={7}
          onChange={(v) => {
            setDescription(v);
            clearError("description");
          }}
          error={errors.description}
        />

        {/* 둘 다 표시용 선택 항목입니다. 백엔드 필드가 생기기 전까지 요청에는 넣지 않습니다. */}
        <FocusGradeToggle
          value={focusGrades}
          onToggle={toggleFocusGrade}
          error={errors.focusGrades}
        />

        <TagInput
          tags={tags}
          onAdd={addTag}
          onRemove={removeTag}
          maxCount={LECTURE_TAG_MAX_COUNT}
          maxLength={LECTURE_TAG_MAX_LENGTH}
          helperText={`태그 하나에 ${LECTURE_TAG_MAX_LENGTH}자까지, ${LECTURE_TAG_MAX_COUNT}개까지 넣을 수 있습니다.`}
        />

        {preQuestionEnabled !== undefined && (
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-medium text-gray-700">사전질문</span>
            <div
              role="group"
              aria-label="사전질문"
              className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1"
            >
              {(
                [
                  { enabled: false, label: "받지 않기" },
                  { enabled: true, label: "받기" },
                ] as const
              ).map(({ enabled, label }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={preQuestionEnabled === enabled}
                  onClick={() => setPreQuestionEnabled(enabled)}
                  className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
                    preQuestionEnabled === enabled
                      ? "bg-surface text-gray-900 shadow-e1"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              수강이 확정된 학생이 강연 시작 전까지 질문을 남길 수 있습니다. 연사와
              학생회만 볼 수 있습니다.
            </p>
          </div>
        )}

        <SpeakerPicker
          speakers={speakers}
          onChange={setSpeakers}
          excludeUserId={creatorId}
        />
      </FormSection>

      {liveOnly !== undefined && (
        <FormSection
          title="어떻게 진행하나요"
          description="라이브로만 진행하면 장소와 정원 없이 라이브 신청만 받습니다."
        >
          <div
            role="group"
            aria-label="진행 방식"
            className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1"
          >
            {(
              [
                { value: false, label: "현장 + 라이브" },
                { value: true, label: "라이브로만 진행" },
              ] as const
            ).map(({ value, label }) => (
              <button
                key={label}
                type="button"
                aria-pressed={liveOnly === value}
                disabled={isLiveOnlyLocked}
                onClick={() => handleLiveOnlyChange(value)}
                className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-55 ${
                  liveOnly === value
                    ? "bg-surface text-gray-900 shadow-e1"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {isLiveOnlyLocked && (
            <p className="text-xs text-gray-500">
              이미 좌석을 신청한 학생이 있어 라이브 전용으로 바꿀 수 없습니다.
            </p>
          )}
        </FormSection>
      )}

      {!liveOnly && (
        <FormSection
          title="몇 명까지 받나요"
          description="전체 인원으로 한 번에 정하거나, 학년별로 나눠서 정할 수 있습니다."
        >
          {!forceCapacityMode && (
            <div className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1">
              {(
                [
                  { key: "total", label: "전체 인원" },
                  { key: "grade", label: "학년별 인원" },
                ] as const
              ).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleModeChange(key)}
                  className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
                    capacityMode === key
                      ? "bg-surface text-gray-900 shadow-e1"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {capacityMode === "total" ? (
            <div className="max-w-[240px]">
              <Input
                label="최대 인원"
                type="number"
                min={0}
                placeholder="예) 20"
                value={totalCapacity}
                onChange={(e) => {
                  setTotalCapacity(e.target.value);
                  clearError("totalCapacity");
                }}
                error={errors.totalCapacity}
              />
            </div>
          ) : (
            <div className="grid max-w-[420px] grid-cols-3 gap-3">
              <Input
                label="1학년"
                type="number"
                min={0}
                placeholder="인원"
                value={grade1}
                onChange={(e) => {
                  setGrade1(e.target.value);
                  clearError("grade1");
                  clearError("focusGrades");
                }}
                error={errors.grade1}
              />
              <Input
                label="2학년"
                type="number"
                min={0}
                placeholder="인원"
                value={grade2}
                onChange={(e) => {
                  setGrade2(e.target.value);
                  clearError("grade2");
                  clearError("focusGrades");
                }}
                error={errors.grade2}
              />
              <Input
                label="3학년"
                type="number"
                min={0}
                placeholder="인원"
                value={grade3}
                onChange={(e) => {
                  setGrade3(e.target.value);
                  clearError("grade3");
                  clearError("focusGrades");
                }}
                error={errors.grade3}
              />
            </div>
          )}
        </FormSection>
      )}

      <FormSection
        title={
          !isRegular
            ? liveOnly
              ? "언제 하나요"
              : "언제 어디서 하나요"
            : liveOnly
              ? "어떻게 방송하나요"
              : "어디서 하나요"
        }
        description={
          isRegular
            ? "강연 일시와 신청 기간은 매주 같은 일정으로 자동으로 정해집니다."
            : "신청 마감일이 지나면 목록에서 지난 강연으로 넘어갑니다."
        }
      >
        {!liveOnly && (
          <Input
            label="강연 장소"
            placeholder="예) 컴플렉스존"
            value={lectureLocation}
            onChange={(e) => {
              setLectureLocation(e.target.value);
              clearError("lectureLocation");
            }}
            error={errors.lectureLocation}
          />
        )}

        {!isRegular && (
          <>
            {/* 시각 칸이 오전/오후 버튼까지 안고 있어서 날짜보다 넓게 씁니다. */}
            <div className="grid gap-3 sm:grid-cols-[190px_minmax(0,1fr)]">
              <Input
                label="날짜"
                type="date"
                value={lectureDate}
                onChange={(e) => {
                  setLectureDate(e.target.value);
                  clearError("lectureDate");
                }}
                error={errors.lectureDate}
              />
              <TimeField
                label="시간"
                value={lectureTime}
                onChange={(value) => {
                  setLectureTime(value);
                  clearError("lectureTime");
                }}
                error={errors.lectureTime}
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-sm font-medium text-gray-700">진행 시간</span>
              <div
                role="group"
                aria-label="진행 시간"
                className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1"
              >
                {LECTURE_DURATION_OPTIONS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={durationMinutes === minutes}
                    disabled={isDurationLocked}
                    onClick={() => setDurationMinutes(minutes)}
                    className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-55 ${
                      durationMinutes === minutes
                        ? "bg-surface text-gray-900 shadow-e1"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {minutes}분
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                {isDurationLocked ? (
                  "강연이 시작된 뒤에는 진행 시간을 바꿀 수 없습니다."
                ) : (
                  <>
                    {lectureTime
                      ? `${lectureTime}에 시작하면 ${addMinutesToTime(lectureTime, durationMinutes)}에 끝납니다. `
                      : ""}
                    끝나는 시각이 지나면 강연이 자동으로 종료됩니다.
                  </>
                )}
              </p>
            </div>
          </>
        )}

        {/* 방송은 강연 시작 시각에 맞춰 켜서 일정 옆에 둡니다. */}
        {liveMode !== undefined && (
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-medium text-gray-700">
              라이브 송출 방식
            </span>
            <div
              role="group"
              aria-label="라이브 송출 방식"
              className="inline-flex w-fit flex-wrap gap-0.5 rounded-xl bg-gray-100 p-1"
            >
              {LIVE_MODE_OPTIONS.map(({ mode, label }) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={liveMode === mode}
                  onClick={() => setLiveMode(mode)}
                  className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
                    liveMode === mode
                      ? "bg-surface text-gray-900 shadow-e1"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              {isPrivate
                ? "신청이 열리면 학생들이 라이브 시청을 신청할 수 있습니다."
                : "학생회가 확인하면 학생들이 라이브 시청을 신청할 수 있습니다."}{" "}
              강연 시작 10분 전부터 이 방식으로 방송을 켤 수 있고, 방송 직전에 바꿀
              수도 있습니다.
            </p>
          </div>
        )}

        {!isRegular && (
          <>
            <div className="flex flex-col gap-1.5">
              <DateTimeField
                label="신청 마감일"
                value={applicationDeadline}
                onChange={(value) => {
                  setApplicationDeadline(value);
                  clearError("applicationDeadline");
                }}
                error={errors.applicationDeadline}
              />
              <p className="text-xs text-gray-500">
                {isPrivate
                  ? "마감 뒤에는 좌석과 라이브 신청을 모두 받지 않습니다."
                  : "마감 뒤에 들어온 신청은 대기자로 서고, 학생회가 수락해야 확정됩니다."}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <span className="text-sm font-medium text-gray-700">신청 시작</span>
              {!isOpenModeHidden && (
                <div className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1">
                  {(
                    [
                      {
                        custom: false,
                        label: isPrivate
                          ? "개설하면 바로"
                          : `수락한 날 ${ENROLLMENT_OPEN_TIME}`,
                      },
                      { custom: true, label: "직접 정하기" },
                    ] as const
                  ).map(({ custom, label }) => (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={useCustomOpenAt === custom}
                      disabled={hasEnrollments}
                      onClick={() => {
                        setUseCustomOpenAt(custom);
                        clearError("applicationOpenAt");
                        clearError("applicationDeadline");
                      }}
                      className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] disabled:cursor-not-allowed disabled:opacity-55 ${
                        useCustomOpenAt === custom
                          ? "bg-surface text-gray-900 shadow-e1"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {hasEnrollments && (
                <p className="text-xs text-gray-500">
                  이미 신청한 학생이 있어 신청 시작 시각을 바꿀 수 없습니다.
                </p>
              )}
              {useCustomOpenAt ? (
                <>
                  <DateTimeField
                    label="신청 시작 시각"
                    value={applicationOpenAt}
                    onChange={(value) => {
                      setApplicationOpenAt(value);
                      clearError("applicationOpenAt");
                    }}
                    error={errors.applicationOpenAt}
                    disabled={hasEnrollments}
                  />
                  <p className="text-xs text-gray-500">
                    {isOpenModeHidden
                      ? "정한 시각부터 신청을 받습니다."
                      : isPrivate
                        ? "강연은 개설하면 바로 공개되고, 신청은 정한 시각부터 받습니다."
                        : "학생회가 수락한 강연만 신청을 받습니다. 정한 시각이 지나서 수락되면 수락하는 즉시 신청이 열립니다."}
                  </p>
                </>
              ) : isPrivate ? (
                <p className="text-xs text-gray-500">
                  개설 버튼을 누르는 즉시 신청을 받습니다.
                </p>
              ) : (
                <p className="text-xs text-gray-500">
                  학생회가 수락한 날, 7교시가 끝나는 {ENROLLMENT_OPEN_TIME}부터
                  받습니다. {ENROLLMENT_OPEN_TIME} 이후에 수락되면 다음 날
                  {" "}
                  {ENROLLMENT_OPEN_TIME}부터입니다.
                </p>
              )}
            </div>
          </>
        )}
      </FormSection>

      {beforeActions && <FormActions>{beforeActions}</FormActions>}

      <FormActions>
        <Button
          onClick={handleSubmit}
          disabled={isPending || submitDisabled}
          className="h-11 min-w-[200px] flex-1"
        >
          {isPending ? `${submitLabel} 중` : submitLabel}
        </Button>
        {extraAction}
      </FormActions>
    </div>
  );
}
