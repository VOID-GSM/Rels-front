"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
import MarkdownContent from "@/components/common/MarkdownContent";
import SeatMeter from "@/components/lecture/SeatMeter";
import PageShell from "@/components/layout/PageShell";
import BackLink from "@/components/layout/BackLink";
import LectureGradeTags from "@/components/lecture/LectureGradeTags";

const ApplicantList = dynamic(
  () => import("@/components/lecture/ApplicantList"),
  {
    loading: () => (
      <div className="h-32 w-full animate-pulse rounded-2xl bg-surface shadow-e1" />
    ),
  },
);

const AttendanceList = dynamic(
  () => import("@/components/lecture/AttendanceList"),
  {
    loading: () => (
      <div className="h-32 w-full animate-pulse rounded-2xl bg-surface shadow-e1" />
    ),
  },
);

const LiveApplicantList = dynamic(
  () => import("@/components/lecture/LiveApplicantList"),
  {
    loading: () => (
      <div className="h-32 w-full animate-pulse rounded-2xl bg-surface shadow-e1" />
    ),
  },
);

const PrivateRequestList = dynamic(
  () => import("@/components/lecture/PrivateRequestList"),
  {
    loading: () => (
      <div className="h-32 w-full animate-pulse rounded-2xl bg-surface shadow-e1" />
    ),
  },
);

const ConfirmModal = dynamic(() => import("@/components/common/ConfirmModal"), {
  ssr: false,
});
import { toast } from "sonner";
import Pencil from "@/assets/svg/Pencil";
import Delete from "@/assets/svg/Delete";
import DeadlineCountdown from "@/components/lecture/DeadlineCountdown";
import useAuthStore from "@/stores/authStore";
import type {
  ApplicationPhaseType,
  EnrollmentStatusType,
} from "@/entities/lecture";
import LectureMaterialSection from "@/components/lecture/LectureMaterialSection";
import PreQuestionSection from "@/components/lecture/PreQuestionSection";
import PrivateLectureTag from "@/components/lecture/PrivateLectureTag";
import LiveApplyCard from "@/components/lecture/LiveApplyCard";
import type { PreQuestionSectionMode } from "@/components/lecture/PreQuestionSection";
import { usePreQuestionActions } from "./_hooks/usePreQuestionActions";
import { useLectureMaterialActions } from "./_hooks/useLectureMaterialActions";
import { usePrivateRequestActions } from "./_hooks/usePrivateRequestActions";
import { useLiveApplicationActions } from "./_hooks/useLiveApplicationActions";
import {
  getApplicationPhaseLabel,
  getDisplayLectureStatus,
  getLectureApprovalState,
  getApplicationWindow,
  isPrivateLecture,
  useGetLecture,
  useEnrollLecture,
  useCancelEnrollment,
  useGetEnrollments,
  useDecideEnrollment,
  useRemoveEnrollment,
  useGetAttendances,
  useUpdateAttendances,
  useDeleteLecture,
  useGetLiveStatus,
  useGetLiveApplicants,
  useGetPrivateRequests,
  useGetPreQuestions,
  useGetMyPreQuestions,
} from "@/entities/lecture";
import {
  APPROVAL_EXPIRED_GUIDE,
  DEFAULT_LECTURE_DURATION_MINUTES,
  LECTURE_STATUS_TO_BADGE,
  LIVE_MODE_LABEL,
} from "@/constants/lecture";
import {
  addMinutesToTime,
  formatLectureDate,
  formatLectureDeadline,
  formatLectureTime,
} from "@/shared/lib/formatLectureSchedule";
import {
  getLectureEnrollmentOpenAt,
  formatEnrollmentOpenAt,
  isBeforeEnrollmentOpen as checkBeforeEnrollmentOpen,
  isAfterDeadline,
} from "@/shared/lib/enrollmentWindow";
import {
  getUserGrade,
  hasNoGradeSeat as checkNoGradeSeat,
  toGradeKeys,
  usesGradeCapacity,
} from "@/shared/lib/gradeCapacity";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { parseLocalDateTime } from "@/shared/lib/serverDateTime";
import { formatSpeakers } from "@/shared/lib/formatSpeakers";
import {
  getEnrollmentStatus,
  isMyGradeFull as checkMyGradeFull,
  orderByRoster,
  toRoster,
} from "@/shared/lib/enrollmentRoster";

export default function LectureDetailPage() {
  const params = useParams();
  const router = useRouter();
  const lectureId = Number(params.lectureId);
  const { user, accessToken } = useAuthStore();

  const isAdmin = user?.role === "ADMIN";

  const {
    data: lecture,
    isLoading,
    refetch: refetchLecture,
  } = useGetLecture(lectureId);
  const { data: enrollments } = useGetEnrollments(lectureId);
  // 출석부는 학생회만 봅니다. 그 외 계정은 요청 자체를 보내지 않습니다.
  const {
    data: attendances,
    isLoading: isLoadingAttendances,
    isError: isAttendancesError,
  } = useGetAttendances(lectureId, { enabled: isAdmin });
  const { mutate: saveAttendances, isPending: isSavingAttendances } =
    useUpdateAttendances(lectureId, {
      onSuccess: () => toast.success("출석을 저장했습니다."),
      onError: () =>
        toast.error("출석을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요."),
    });

  const { mutate: deleteLecture, isPending: isDeleting } = useDeleteLecture();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // 지금 처리 중인 대기자. 그 줄의 버튼만 잠가서 명단 전체가 멈추지 않게 합니다.
  const [decidingUserId, setDecidingUserId] = useState<number | null>(null);
  const { mutate: decideEnrollment } = useDecideEnrollment(lectureId, {
    onSuccess: () => {
      setDecidingUserId(null);
      toast.success("대기자를 수락했습니다.");
    },
    onError: (error) => {
      setDecidingUserId(null);
      toast.error(
        getApiErrorMessage(error, {
          preferServerMessage: true,
          statusMessages: {
            400: "이미 처리된 신청입니다.",
            403: "개설자와 학생회만 처리할 수 있습니다.",
          },
        }),
      );
    },
  });

  // 대기자는 수락만 할 수 있습니다. 거절은 화면에서 내렸습니다.
  const handleApprove = (userId: number) => {
    setDecidingUserId(userId);
    decideEnrollment({ userId, approved: true });
  };

  // 학생회가 명단에서 뺄 사람. 되돌릴 수 없어서 한 번 더 묻습니다.
  const [removeTarget, setRemoveTarget] = useState<{
    userId: number;
    name: string;
  } | null>(null);
  const { mutate: removeEnrollment, isPending: isRemoving } =
    useRemoveEnrollment(lectureId, {
      onSuccess: () => {
        setRemoveTarget(null);
        toast.success("신청을 취소했습니다.");
      },
      onError: (error) => {
        setRemoveTarget(null);
        toast.error(
          getApiErrorMessage(error, {
            preferServerMessage: true,
            statusMessages: {
              403: "학생회만 취소할 수 있습니다.",
              404: "이미 취소된 신청입니다.",
            },
          }),
        );
      },
    });
  const removingUserId = isRemoving ? (removeTarget?.userId ?? null) : null;

  // 카운트다운이 0에 닿는 순간 이 값이 켜지면서 신청 버튼이 풀립니다.
  const [hasEnrollmentOpened, setHasEnrollmentOpened] = useState(false);
  // 화면을 열어 둔 채 마감을 넘기면 버튼이 살아 있는 상태로 남아 서버가 거절합니다.
  // 마감 카운트다운이 0에 닿는 순간 이 값이 켜지면서 버튼이 닫힙니다.
  const [hasDeadlinePassed, setHasDeadlinePassed] = useState(false);

  // 정규 릴스는 카운트다운이 0에 닿을 때마다 단계가 바뀝니다. 0에 닿은 뒤에도 매초
  // 불리므로 단계마다 한 번만, 확정 여부까지 맞추려고 강연을 다시 받습니다.
  const [endedPhase, setEndedPhase] = useState<ApplicationPhaseType | null>(
    null,
  );

  const [enrollResult, setEnrollResult] = useState<
    EnrollmentStatusType | "ERROR" | null
  >(null);
  // 서버도 16:20 이전 신청을 막습니다. "잠시 후 다시"로 뭉뚱그리면 언제 되는지
  // 알 수 없어서, 서버가 내려준 사유를 그대로 보여 줍니다.
  const [enrollErrorMessage, setEnrollErrorMessage] = useState<string | null>(
    null,
  );

  const showEnrollError = (error: unknown, fallback: string) => {
    setEnrollResult("ERROR");
    setEnrollErrorMessage(
      getApiErrorMessage(error, {
        preferServerMessage: true,
        statusMessages: { 400: fallback, 409: fallback },
      }),
    );
  };

  const { mutate: enrollLecture, isPending: isEnrolling } = useEnrollLecture(
    lectureId,
    {
      onSuccess: (data) => {
        setEnrollErrorMessage(null);
        setEnrollResult(data.enrollmentStatus);
      },
      onError: (error) =>
        showEnrollError(
          error,
          "신청하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        ),
    },
  );
  const { mutate: cancelEnrollment, isPending: isCancelling } =
    useCancelEnrollment(lectureId, {
      onSuccess: () => {
        setEnrollErrorMessage(null);
        setEnrollResult(null);
      },
      onError: (error) =>
        showEnrollError(
          error,
          "취소하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        ),
    });

  // 신청자/대기자 구분은 서버가 정합니다. 여기서는 순서만 그대로 받습니다.
  const roster = useMemo(() => toRoster(enrollments), [enrollments]);

  const enrollStatus = useMemo<EnrollmentStatusType | null>(() => {
    // 서버가 내려준 내 신청 상태가 먼저입니다. 그다음이 명단, 마지막이 방금 누른 결과입니다.
    const mine = lecture?.myEnrollmentStatus;
    if (mine) return mine;

    // 거절된 신청은 명단에 없습니다. 명단으로는 ENROLLED/WAITING만 알 수 있습니다.
    const fromRoster = getEnrollmentStatus(roster, user?.userId);
    if (fromRoster) return fromRoster;
    // 수락 대기는 상세 응답에 늘 담겨 옵니다. 응답에 없다면 거절돼 지워진 것이라 되살리지 않습니다.
    if (enrollResult === "REQUESTED") return null;
    if (enrollResult && enrollResult !== "ERROR") return enrollResult;
    return null;
  }, [lecture, roster, enrollResult, user]);

  // 라이브는 연사가 송출하고, 수강 확정 학생·라이브 신청 학생·학생회가 봅니다.
  // 그 밖의 계정은 상태도 묻지 않습니다.
  const isLiveSpeaker =
    lecture?.speakers?.some((speaker) => speaker.userId === user?.userId) ??
    lecture?.creatorId === user?.userId;
  const isApprovedLecture =
    !!lecture && getLectureApprovalState(lecture) === "approved";
  const canUseLive =
    isApprovedLecture &&
    (isLiveSpeaker ||
      isAdmin ||
      enrollStatus === "ENROLLED" ||
      lecture?.myLiveApplied === true);
  const { data: liveStatus } = useGetLiveStatus(lectureId, {
    enabled: canUseLive,
  });

  // 라이브 시청 신청은 백엔드가 myLiveApplied를 내려줄 때만 씁니다. 값이 없으면
  // 아직 지원하지 않는 서버라서 카드·명단을 그리지 않고 요청도 보내지 않습니다.
  const supportsLiveApplication = lecture?.myLiveApplied !== undefined;
  const canSeeLiveApplicants =
    supportsLiveApplication && isApprovedLecture && (isLiveSpeaker || isAdmin);
  const liveApplicants = useGetLiveApplicants(lectureId, {
    enabled: canSeeLiveApplicants,
  });
  const liveApplicationActions = useLiveApplicationActions(
    lectureId,
    !!lecture && isPrivateLecture(lecture),
  );

  // 사설 강연의 신청은 개설자와 학생회만 수락·거절합니다. 함께하는 연사자는 볼 수 없습니다.
  const canDecideRequests =
    !!lecture &&
    isPrivateLecture(lecture) &&
    (isAdmin || lecture.creatorId === user?.userId);
  const privateRequests = useGetPrivateRequests(lectureId, {
    enabled: canDecideRequests,
  });
  const privateRequestActions = usePrivateRequestActions(lectureId);

  // 사전질문: 연사·학생회는 전체를, 수강이 확정된 학생은 자기 질문만 봅니다.
  const isPreQuestionManager = isLiveSpeaker || isAdmin;
  const isEnrolledStudent = enrollStatus === "ENROLLED" && !isPreQuestionManager;
  const preQuestionEnabled = lecture?.preQuestionEnabled ?? false;
  const allPreQuestions = useGetPreQuestions(lectureId, {
    enabled: preQuestionEnabled && isPreQuestionManager,
  });
  const myPreQuestions = useGetMyPreQuestions(lectureId, {
    enabled: preQuestionEnabled && isEnrolledStudent,
  });
  const preQuestionActions = usePreQuestionActions(lectureId);
  const materialActions = useLectureMaterialActions(lectureId);

  // 사전질문은 강연 시작 전까지만 쓰고 고칠 수 있습니다. 화면을 연 시각으로 판단합니다.
  const [openedAt] = useState(() => Date.now());

  if (isNaN(lectureId)) return notFound();
  if (!accessToken || isLoading) return <Spinner />;
  if (!lecture) return notFound();

  const isCreator = user?.userId === lecture.creatorId;
  // 연사자는 자기 강연에 신청할 수 없습니다. 서버도 403으로 막습니다.
  const isSpeaker =
    lecture.speakers?.some((speaker) => speaker.userId === user?.userId) ??
    false;
  // 대기자를 신청자로 올리는 판단은 학생회 몫입니다. 개설자가 누르면 서버가 403입니다.
  const canDecide = isAdmin;
  const displayStatus = getDisplayLectureStatus(lecture);

  const lectureStartAt = parseLocalDateTime(
    lecture.lectureDate && lecture.lectureTime
      ? `${lecture.lectureDate}T${lecture.lectureTime}`
      : null,
  );
  const hasLectureStarted =
    !!lectureStartAt && lectureStartAt.getTime() <= openedAt;
  const preQuestionMode: PreQuestionSectionMode = isPreQuestionManager
    ? "manage"
    : isEnrolledStudent
      ? hasLectureStarted
        ? "readonly"
        : "write"
      : "locked";
  const preQuestionQuery = isPreQuestionManager
    ? allPreQuestions
    : myPreQuestions;
  const materials = lecture.materials ?? [];
  // 자료가 없으면 올리거나 지울 수 있는 사람(연사·학생회)에게만 빈 섹션을 보여 줍니다.
  const showMaterials = isLiveSpeaker || isAdmin || materials.length > 0;

  // 학생회 승인 전후. 아직 공개되지 않은 강연은 신청도 마감도 의미가 없어서,
  // 개설 상태 대신 승인 상태를 앞세우고 흐르는 값은 모두 멈춰 둡니다.
  const approvalState = getLectureApprovalState(lecture);
  const isAwaitingApproval = approvalState === "pending";
  const isRejected = approvalState === "rejected";
  const isApprovalExpired = approvalState === "expired";
  const isNotPublished = approvalState !== "approved";

  const handleConfirmDelete = () => {
    deleteLecture(lectureId, { onSuccess: () => router.push("/lectures") });
  };

  const totalCapacity =
    lecture.totalCapacity ??
    (lecture.capacityByGrade?.["1"] ?? 0) +
      (lecture.capacityByGrade?.["2"] ?? 0) +
      (lecture.capacityByGrade?.["3"] ?? 0);
  const showsGradeCapacity = usesGradeCapacity(
    lecture.totalCapacity,
    lecture.capacityByGrade,
  );
  // 내 학년에 배정된 자리가 아예 없는 강연인지. 신청을 막지는 않고 대기로 받습니다.
  const hasNoGradeSeat = checkNoGradeSeat({
    totalCapacity: lecture.totalCapacity,
    capacityByGrade: lecture.capacityByGrade,
    studentNumber: user?.studentNumber,
  });
  // 인원수는 서버가 센 값을 그대로 씁니다. 대기자를 신청자로 세지 않도록.
  const enrolledCount = lecture.enrolledCount;
  const waitingCount = lecture.waitingCount;
  const isFull = enrolledCount >= totalCapacity;
  const seatsLeft = Math.max(totalCapacity - enrolledCount, 0);
  // 전체 정원은 남았는데 내 학년 자리만 찬 경우입니다. 이때 들어온 신청은 대기로
  // 서고, 앞사람이 취소하면 서버가 순번대로 신청자로 올려 줍니다. 그래서 신청
  // 자체를 막지 않고, 대기로 들어간다는 것만 버튼에 적습니다.
  const isMyGradeTaken =
    !isFull &&
    checkMyGradeFull({
      enrolled: roster.enrolled,
      totalCapacity: lecture.totalCapacity,
      capacityByGrade: lecture.capacityByGrade,
      studentNumber: user?.studentNumber,
    });
  // 지금 누르면 신청자가 아니라 대기자로 들어가는 상태.
  // 마감이 지나도 신청은 받습니다. 다만 무조건 대기로 서고 담당자가 수락해야 확정됩니다.
  const isWaitlistOnly = isFull || isMyGradeTaken || hasNoGradeSeat;
  const myGrade = getUserGrade(user?.studentNumber);
  // 신청을 닫는 것은 끝난 강연뿐입니다. 정원이 덜 찬 채로 마감된 강연(개설
  // 불확정)도 대기 신청은 계속 받습니다.
  const isLectureEnded = displayStatus === "CLOSED";
  // 지난 강연처럼 조용히 보여야 하는 자리(게이지·카운트다운)는 개설 불확정도 함께 묶습니다.
  const isPast = isLectureEnded || displayStatus === "UNCONFIRMED";

  // 정규 릴스는 1차·추가 모집 기간에만 신청과 취소를 받습니다. 특별 강연이면 null이고
  // 아래의 신청 시작·마감 규칙을 그대로 씁니다.
  const applicationWindow = getApplicationWindow(lecture);
  const isPrivate = isPrivateLecture(lecture);
  const isLiveOnly = lecture.liveOnly === true;
  const phaseLabel = getApplicationPhaseLabel(lecture);
  const handlePhaseEnd = () => {
    if (!applicationWindow || endedPhase === applicationWindow.phase) return;
    setEndedPhase(applicationWindow.phase);
    refetchLecture();
  };

  // 신청은 7교시가 끝나는 16:20부터 받습니다. 개설한 날이 아니라 학생회가
  // 수락한 날이 기준입니다.
  const enrollmentOpenAt = getLectureEnrollmentOpenAt(lecture);
  // 마감이 지나도 신청은 막히지 않고 대기로만 들어갑니다. 상태가 CONFIRMED로 남아
  // 있어도 마찬가지라, 상태가 아닌 마감 시각을 보고 문구를 바꿉니다.
  const isAfterEnrollmentDeadline =
    !applicationWindow &&
    (hasDeadlinePassed || isAfterDeadline(lecture.applicationDeadline));
  // 마감됐거나 이미 신청자가 있으면 신청 시작 시각 계산이 틀린 것이므로 믿지 않습니다.
  const isBeforeEnrollmentOpen =
    !applicationWindow &&
    !hasEnrollmentOpened &&
    checkBeforeEnrollmentOpen({
      openAt: enrollmentOpenAt,
      isClosed: isAfterEnrollmentDeadline,
      hasEnrollments: enrolledCount + waitingCount > 0,
    });

  // 정규 릴스는 지금 받고 있는 기간의 마감만 적습니다. 받지 않는 동안에는 적을 마감이 없습니다.
  const deadlineText = formatLectureDeadline(
    applicationWindow
      ? applicationWindow.next?.isDeadline
        ? applicationWindow.next.at
        : null
      : lecture.applicationDeadline,
  );
  // 이미 신청한 사람이 지금 취소할 수 없는 까닭. 취소할 수 있으면 null입니다.
  // 사설 강연에서 아직 수락되지 않은 신청은 마감 뒤에도 취소할 수 있습니다.
  const cancelBlockedNotice = applicationWindow
    ? enrollStatus === "REQUESTED"
      ? null
      : applicationWindow.cancelNotice
    : enrollStatus === "ENROLLED" && isAfterEnrollmentDeadline
      ? "마감되어 취소할 수 없습니다."
      : null;

  // 제목 아래는 강연자 한 줄, 그 아래 "언제·어디서" 한 줄로만 둡니다. 마감 일시는
  // 신청 버튼 아래로 내려서 상단이 값 목록처럼 보이지 않게 합니다.
  // "16:30–17:30 · 60분". 끝나는 시각은 서버가 계산한 lectureEndDateTime을 쓰고,
  // 없으면 종료 판정(getLectureEndTime)과 같게 "시작 + 진행 시간"으로 셉니다.
  const startTimeText = formatLectureTime(lecture.lectureTime);
  const endTimeText = formatLectureTime(
    lecture.lectureEndDateTime?.split("T")[1] ??
      addMinutesToTime(
        lecture.lectureTime,
        lecture.durationMinutes ?? DEFAULT_LECTURE_DURATION_MINUTES,
      ),
  );
  const scheduleText = [
    formatLectureDate(lecture.lectureDate),
    startTimeText && endTimeText
      ? `${startTimeText}–${endTimeText}`
      : startTimeText,
    lecture.durationMinutes ? `· ${lecture.durationMinutes}분` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const speakerText = formatSpeakers(lecture);
  // 강연자·일정·장소를 한 줄에 두되, 이름만 진하게 해서 시선이 먼저 걸리게 합니다.
  const metaParts = [
    { text: speakerText, strong: true },
    { text: scheduleText, strong: false },
    {
      text: isLiveOnly ? "라이브" : (lecture.lectureLocation ?? ""),
      strong: false,
    },
  ].filter((part) => Boolean(part.text));

  const enrollAction = isRejected ? (
    <Button variant="waiting" disabled className="w-full py-3">
      개설이 거절된 강연입니다
    </Button>
  ) : isApprovalExpired ? (
    <Button variant="waiting" disabled className="w-full py-3">
      이번 주에 열리지 않은 강연입니다
    </Button>
  ) : isAwaitingApproval ? (
    <Button variant="waiting" disabled className="w-full py-3">
      학생회 확인을 기다리는 중입니다
    </Button>
  ) : isCreator || isSpeaker ? (
    <Button variant="waiting" disabled className="w-full py-3">
      {isCreator ? "내가 개설한 강연입니다" : "내가 진행하는 강연입니다"}
    </Button>
  ) : isLectureEnded ? (
    <Button variant="waiting" disabled className="w-full py-3">
      강연 종료
    </Button>
  ) : isBeforeEnrollmentOpen && enrollmentOpenAt ? (
    <Button variant="waiting" disabled className="w-full py-3">
      {formatEnrollmentOpenAt(enrollmentOpenAt)}부터 신청
    </Button>
  ) : enrollStatus === "REJECTED" ? (
    // 거절된 신청은 되돌릴 수 없습니다. 다시 신청해도 서버가 막습니다.
    <Button variant="waiting" disabled className="w-full py-3">
      신청이 거절되었습니다
    </Button>
  ) : enrollStatus ? (
    <>
      {/* 이미 신청한 사람에게는 버튼보다 지금 상태가 먼저 보여야 합니다. */}
      <p className="rounded-xl bg-main-soft py-2.5 text-center text-sm font-bold text-gray-900">
        {enrollStatus === "REQUESTED"
          ? "수락 대기 중입니다"
          : enrollStatus === "WAITING"
            ? "대기 중입니다"
            : isPrivate
              ? "신청이 확정되었습니다"
              : "신청했습니다"}
      </p>
      {/* 마감 뒤에는 확정된 명단이 흔들리면 안 되므로 신청 취소만 막습니다.
        아직 확정되지 않은 대기는 마감 뒤에도 스스로 뺄 수 있어야 합니다.
        정규 릴스는 신청 기간이 아니면 대기 취소도 서버가 막습니다. */}
      {cancelBlockedNotice ? (
        <p className="text-center text-xs text-gray-500">
          {cancelBlockedNotice}
        </p>
      ) : (
        <Button
          variant="cancel"
          onClick={() => cancelEnrollment()}
          disabled={isCancelling}
          className="w-full py-3"
        >
          {isCancelling
            ? "취소하는 중"
            : enrollStatus !== "WAITING"
              ? "신청 취소"
              : "대기 취소"}
        </Button>
      )}
      {enrollStatus === "REQUESTED" && (
        <p className="text-center text-xs text-gray-500">
          개설자가 수락하면 신청이 확정됩니다.
        </p>
      )}
      {enrollStatus === "WAITING" && (
        <p className="text-center text-xs text-gray-500">
          {applicationWindow
            ? "신청 기간에 자리가 나면 순서대로 확정됩니다."
            : "학생회가 수락하면 신청이 확정됩니다."}
        </p>
      )}
    </>
  ) : applicationWindow?.closedLabel ? (
    <Button variant="waiting" disabled className="w-full py-3">
      {applicationWindow.closedLabel}
    </Button>
  ) : (
    <Button
      onClick={() => enrollLecture()}
      disabled={isEnrolling}
      className="w-full py-3 text-base"
    >
      {isEnrolling
        ? "신청하는 중"
        : !isPrivate && (isWaitlistOnly || isAfterEnrollmentDeadline)
          ? "대기로 신청하기"
          : "신청하기"}
    </Button>
  );

  // 라이브 전용은 좌석 신청을 받지 않아 버튼을 두지 않습니다. 승인 상태나 내 강연이라는
  // 안내는 좌석과 상관없어서 남깁니다.
  const showEnrollAction =
    !isLiveOnly || isNotPublished || isCreator || isSpeaker || isLectureEnded;
  // 신청을 받지 않는 동안에는 "신청하면 대기로 간다"는 설명도 띄우지 않습니다.
  const showWaitlistReason =
    !isLiveOnly &&
    !isPrivate &&
    !enrollStatus &&
    (applicationWindow?.isOpen ?? true);
  // 사설 강연은 정원과 상관없이 신청을 받고, 자리는 개설자가 수락할 때 정해집니다.
  const showPrivateNotice =
    isPrivate &&
    !isLiveOnly &&
    !enrollStatus &&
    !isCreator &&
    !isSpeaker &&
    applicationWindow?.isOpen === true;

  return (
    <>
      <PageShell size="narrow">
        <BackLink href="/lectures">전체 강연</BackLink>

        <div className="mt-6 flex flex-col md:mt-8">
          <div className="flex flex-wrap items-center gap-4">
            <Badge
              variant={
                approvalState === "approved"
                  ? LECTURE_STATUS_TO_BADGE[displayStatus]
                  : approvalState
              }
            />
            {isPrivate && <PrivateLectureTag />}
            {phaseLabel && (
              <span className="tnum text-xs font-semibold text-gray-600">
                {phaseLabel}
              </span>
            )}
            {(isCreator || isAdmin) && (
              <>
                <Link
                  href={`/lectures/${lectureId}/edit`}
                  className="focusable inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-gray-600 transition-colors hover:text-gray-900"
                >
                  <Pencil />
                  수정
                </Link>
                {/* 거절된 강연을 여기서 바로 정리할 수 있어야 해서 수정 옆에 둡니다. */}
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="focusable inline-flex cursor-pointer items-center gap-1.5 rounded-lg text-xs font-semibold text-gray-600 transition-colors hover:text-error"
                >
                  <Delete />
                  삭제
                </button>
              </>
            )}
          </div>

          <h1 className="mt-4 text-[40px] font-bold leading-[1.15] tracking-[-0.03em] text-gray-900 md:text-[52px]">
            {lecture.title}
          </h1>

          <p className="mt-3.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[15px]">
            {metaParts.map((part, index) => (
              <span
                key={`${index}-${part.text}`}
                className={
                  part.strong ? "font-semibold text-gray-900" : "text-gray-600"
                }
              >
                {index > 0 && (
                  <span aria-hidden className="mr-2.5 text-gray-300">
                    ·
                  </span>
                )}
                {part.text}
              </span>
            ))}
          </p>

          {lecture.liveMode && (
            <p className="mt-1.5 text-[15px] text-gray-600">
              라이브
              <span aria-hidden className="mx-2.5 text-gray-300">
                ·
              </span>
              {LIVE_MODE_LABEL[lecture.liveMode]}
            </p>
          )}

          <LectureGradeTags
            variant="detail"
            className="mt-4"
            focusGrades={toGradeKeys(lecture.targetGrades)}
            tags={lecture.tags}
          />

          {/* 승인 전이면 자리·마감 숫자보다 이게 먼저 읽혀야 합니다. */}
          {isNotPublished && (
            <div
              className={`mt-8 flex flex-col gap-1.5 rounded-2xl px-5 py-4 ${
                isRejected ? "bg-error-soft" : "bg-main-soft"
              }`}
            >
              <p
                className={`text-sm font-bold ${
                  isRejected ? "text-error" : "text-gray-900"
                }`}
              >
                {isRejected
                  ? "학생회가 개설을 거절했습니다"
                  : isApprovalExpired
                    ? "승인 마감으로 이번 주에 열리지 않았습니다"
                    : "학생회가 확인하고 있습니다"}
              </p>
              <p className="text-sm leading-relaxed text-gray-700">
                {isRejected
                  ? lecture.rejectionReason
                  : isApprovalExpired
                    ? APPROVAL_EXPIRED_GUIDE
                    : "확인이 끝나면 학생들에게 공개됩니다. 그전까지는 개설자와 학생회에게만 보입니다."}
              </p>
              {/* 거절된 채로 마감을 넘긴 강연은 왜 못 열렸는지 사유도 함께 남깁니다. */}
              {isApprovalExpired && lecture.rejectionReason && (
                <p className="text-sm leading-relaxed text-gray-700">
                  거절 사유 · {lecture.rejectionReason}
                </p>
              )}
              {isRejected && (isCreator || isAdmin) && (
                <p className="mt-1 text-xs text-gray-600">
                  위쪽 삭제로 정리할 수 있습니다.
                </p>
              )}
            </div>
          )}

          {/* 카드로 묶는 대신 이번 주 강연 화면과 같게 펼쳐 둡니다. 판단에 쓰는
            숫자 두 개를 나란히 크게 놓는 편이 카드 테두리보다 잘 읽힙니다. */}
          <div className="mt-10 flex flex-wrap items-start gap-x-16 gap-y-8">
            {!isLiveOnly && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-gray-500">
                  남은 자리
                </span>
                <div className="flex items-baseline gap-2">
                  <span
                    className={`tnum text-[32px] font-bold leading-[0.95] tracking-[-0.03em] ${
                      seatsLeft === 0 ? "text-gray-300" : "text-gray-900"
                    }`}
                  >
                    {seatsLeft}
                  </span>
                  <span className="tnum text-sm text-gray-500">
                    / {totalCapacity}자리
                  </span>
                </div>
              </div>
            )}

            {/* 공개되지 않은 강연에서 카운트다운이 돌면 신청을 받고 있는 것처럼
              보입니다. 승인 전에는 시계를 멈춰 둡니다. */}
            {/* 아직 신청이 안 열렸으면 마감이 아니라 시작까지를 셉니다. */}
            {applicationWindow ? (
              applicationWindow.next &&
              !isNotPublished &&
              !isPast && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-gray-500">
                    {applicationWindow.next.label}
                  </span>
                  <DeadlineCountdown
                    deadline={applicationWindow.next.at}
                    endedLabel={applicationWindow.next.endedLabel}
                    urgent={applicationWindow.next.isDeadline}
                    onEnd={handlePhaseEnd}
                    className="text-[32px] leading-[0.95] tracking-[-0.02em]"
                  />
                </div>
              )
            ) : !isNotPublished &&
            isBeforeEnrollmentOpen &&
            enrollmentOpenAt &&
            !isPast ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-gray-500">
                  신청 시작까지
                </span>
                <DeadlineCountdown
                  deadline={enrollmentOpenAt.toISOString()}
                  endedLabel="신청 시작"
                  urgent={false}
                  onEnd={() => setHasEnrollmentOpened(true)}
                  className="text-[32px] leading-[0.95] tracking-[-0.02em]"
                />
              </div>
            ) : (
              lecture.applicationDeadline &&
              displayStatus !== "CLOSED" &&
              !isNotPublished && (
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-gray-500">
                    신청 마감까지
                  </span>
                  <DeadlineCountdown
                    deadline={lecture.applicationDeadline}
                    onEnd={() => setHasDeadlinePassed(true)}
                    className="text-[32px] leading-[0.95] tracking-[-0.02em]"
                  />
                </div>
              )
            )}
          </div>

          {/* 폭이 넓으면 마감 카운트다운의 진행 바로 읽히기 쉬워서, 바로 위에
            무엇에 대한 게이지인지 라벨을 답니다. */}
          {!isLiveOnly && (
            <>
              <div className="mt-9 flex items-baseline justify-between gap-4">
                <span className="text-xs font-medium text-gray-500">신청 현황</span>
                <span className="tnum text-xs text-gray-500">
                  {enrolledCount}명 신청
                  {waitingCount > 0 ? ` · 대기 ${waitingCount}명` : ""}
                </span>
              </div>
              <SeatMeter
                enrolled={enrolledCount}
                capacity={totalCapacity}
                muted={isPast}
                className="mt-2.5 h-2 rounded-full"
              />
              {showsGradeCapacity && (
                <p className="tnum mt-2 text-right text-xs text-gray-500">
                  {(["1", "2", "3"] as const)
                    .map((g) => `${g}학년 ${lecture.capacityByGrade![g] ?? 0}`)
                    .join(" · ")}
                </p>
              )}
            </>
          )}

          <div className="mt-8 flex flex-col gap-2">
            {/* 연사는 강연 시간 전후로 방송 화면에 들어가 시작하고, 보는 사람은 방송 중일 때만 들어갑니다. */}
            {canUseLive &&
              !isLectureEnded &&
              (isLiveSpeaker ? (
                <Link
                  href={`/lectures/${lectureId}/live`}
                  className="focusable flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-e3"
                >
                  {liveStatus?.live && (
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-error" />
                  )}
                  {liveStatus?.live ? "방송 중 · 방송 화면으로" : "방송하기"}
                </Link>
              ) : (
                liveStatus?.live && (
                  <Link
                    href={`/lectures/${lectureId}/live`}
                    className="focusable flex w-full items-center justify-center gap-2 rounded-xl bg-error py-3 text-sm font-bold text-white transition-[box-shadow,transform] duration-200 hover:-translate-y-px hover:shadow-e3"
                  >
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />
                    LIVE 라이브 보기
                  </Link>
                )
              ))}
            {showEnrollAction && enrollAction}
            {/* 남은 자리가 있는데 왜 대기로 가는지 버튼만으로는 알 수 없어서 적어 둡니다. */}
            {showWaitlistReason && isAfterEnrollmentDeadline ? (
              <p className="text-center text-xs text-gray-500">
                마감 뒤 신청은 대기자로 등록되고, 학생회가 수락해야 확정됩니다.
              </p>
            ) : showWaitlistReason && hasNoGradeSeat ? (
              <p className="text-center text-xs text-gray-500">
                {myGrade}학년에 배정된 자리가 없어 대기자로 등록됩니다.
              </p>
            ) : (
              showWaitlistReason &&
              isMyGradeTaken && (
                <p className="text-center text-xs text-gray-500">
                  {myGrade}학년 자리가 모두 차서 대기자로 등록됩니다.
                </p>
              )
            )}
            {showPrivateNotice && (
              <p className="text-center text-xs text-gray-500">
                신청하면 개설자가 확인하고, 수락해야 확정됩니다.
              </p>
            )}
            {enrollResult === "ERROR" && (
              <p className="text-center text-sm text-error">
                {enrollErrorMessage ??
                  "신청하지 못했습니다. 잠시 후 다시 시도해 주세요."}
              </p>
            )}
            {deadlineText &&
              displayStatus !== "CLOSED" &&
              !isRejected &&
              !isApprovalExpired && (
                <p className="tnum text-center text-xs text-gray-500">
                  {deadlineText} 마감
                </p>
              )}
          </div>

          {/* 자리 신청과 따로 받는 라이브 시청 신청. 연사와 학생회는 신청할 필요가 없습니다. */}
          {supportsLiveApplication &&
            isApprovedLecture &&
            !isLiveSpeaker &&
            !isAdmin && (
              <div className="mt-6">
                <LiveApplyCard
                  applicantCount={lecture.liveApplicantCount}
                  isEnrolled={enrollStatus === "ENROLLED"}
                  isApplied={lecture.myLiveApplied ?? false}
                  isRequested={lecture.myLiveRequested ?? false}
                  needsAcceptance={isPrivate}
                  blockedNotice={
                    enrollStatus === "REQUESTED"
                      ? "좌석 신청을 취소하면 라이브를 신청할 수 있습니다."
                      : null
                  }
                  isClosed={isLectureEnded}
                  onApply={liveApplicationActions.apply}
                  onCancel={liveApplicationActions.cancel}
                  isPending={liveApplicationActions.isPending}
                  closedLabel={applicationWindow?.closedLabel}
                  // 사설 강연의 라이브 신청은 마감 뒤에도 취소할 수 있습니다.
                  cancelNotice={
                    isPrivate ? null : applicationWindow?.cancelNotice
                  }
                  liveOnly={isLiveOnly}
                />
              </div>
            )}

          <section className="mt-16">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-gray-900">
              강연 소개
            </h2>
            <MarkdownContent className="mt-5" size="base">
              {lecture.description}
            </MarkdownContent>
          </section>

          {showMaterials && (
            <LectureMaterialSection
              materials={materials}
              canUpload={isLiveSpeaker}
              onUpload={materialActions.upload}
              isUploading={materialActions.isUploading}
              onDownload={materialActions.download}
              downloadingId={materialActions.downloadingId}
              onDelete={
                isLiveSpeaker || isAdmin
                  ? materialActions.requestDelete
                  : undefined
              }
              deletingId={materialActions.deletingId}
            />
          )}

          {lecture.preQuestionEnabled && (
            <PreQuestionSection
              mode={preQuestionMode}
              questions={preQuestionQuery.data ?? []}
              isLoading={preQuestionQuery.isLoading}
              isError={preQuestionQuery.isError}
              onCreate={preQuestionActions.create}
              isCreating={preQuestionActions.isCreating}
              onUpdate={preQuestionActions.update}
              updatingId={preQuestionActions.updatingId}
              // 학생은 시작 전까지 자기 질문을, 학생회는 언제든 지울 수 있습니다.
              onDelete={
                isAdmin || preQuestionMode === "write"
                  ? preQuestionActions.requestDelete
                  : undefined
              }
              deletingId={preQuestionActions.deletingId}
            />
          )}

          <div className="mt-16 grid gap-4 sm:grid-cols-2">
            {canDecideRequests && !isLectureEnded && (
              <PrivateRequestList
                requests={privateRequests.data ?? []}
                isLoading={privateRequests.isLoading}
                isError={privateRequests.isError}
                canAccept={!hasLectureStarted}
                onAccept={privateRequestActions.accept}
                onReject={privateRequestActions.requestReject}
                decidingUserId={privateRequestActions.decidingUserId}
              />
            )}
            {/* 라이브 전용은 좌석이 없어 신청자·대기자 명단과 출석부를 두지 않습니다. */}
            {!isLiveOnly && (
              <>
                {/* 학생회는 같은 신청자 카드에서 바로 출석을 찍습니다. */}
                {isAdmin ? (
                  <AttendanceList
                    currentCount={lecture.enrolledCount}
                    maxCount={totalCapacity}
                    attendances={orderByRoster(attendances ?? [], roster)}
                    isLoading={isLoadingAttendances}
                    isError={isAttendancesError}
                    isSaving={isSavingAttendances}
                    onSave={saveAttendances}
                    onRemove={setRemoveTarget}
                    removingUserId={removingUserId}
                  />
                ) : (
                  <ApplicantList
                    type="applicant"
                    currentCount={enrolledCount}
                    maxCount={totalCapacity}
                    applicants={roster.enrolled}
                  />
                )}
                {/* 사설 강연에는 대기자가 없습니다. 신청은 위의 수락 대기 명단에 모입니다. */}
                {!isPrivate && (
                  <ApplicantList
                    type="waiting"
                    waitingCount={waitingCount}
                    applicants={roster.waiting}
                    copyable={isAdmin}
                    // 대기자를 신청자로 올릴지는 개설자와 학생회가 정합니다.
                    onApprove={canDecide ? handleApprove : undefined}
                    decidingUserId={decidingUserId}
                    // 신청 마감 뒤에도 학생회는 사람을 뺄 수 있습니다.
                    onRemove={isAdmin ? setRemoveTarget : undefined}
                    removingUserId={removingUserId}
                  />
                )}
                {/* 거절 명단은 서버가 개설자·학생회에게만 내려줍니다. */}
                {roster.rejected.length > 0 && (
                  <ApplicantList type="rejected" applicants={roster.rejected} />
                )}
              </>
            )}
            {/* 라이브 시청 신청자는 연사와 학생회만 봅니다. */}
            {canSeeLiveApplicants && (
              <LiveApplicantList
                applicants={liveApplicants.data ?? []}
                isLoading={liveApplicants.isLoading}
                isError={liveApplicants.isError}
              />
            )}
          </div>
        </div>
      </PageShell>

      {showDeleteModal && (
        <ConfirmModal
          title="강연 삭제"
          message="강연을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?"
          confirmLabel="삭제"
          confirmVariant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setShowDeleteModal(false)}
          isPending={isDeleting}
        />
      )}

      {removeTarget && (
        <ConfirmModal
          title="신청 취소"
          message={`${removeTarget.name}님의 신청을 취소합니다. 신청 마감 뒤에도 취소되고, 되돌릴 수 없습니다.`}
          confirmLabel="신청 취소"
          confirmVariant="danger"
          pendingLabel="취소하는 중"
          onConfirm={() => removeEnrollment(removeTarget.userId)}
          onCancel={() => setRemoveTarget(null)}
          isPending={isRemoving}
        />
      )}

      {privateRequestActions.rejectTarget && (
        <ConfirmModal
          title="신청 거절"
          message={`${privateRequestActions.rejectTarget.name}님의 ${
            privateRequestActions.rejectTarget.type === "SEAT"
              ? "좌석"
              : "라이브"
          } 신청을 거절합니다. 신청이 지워지고 되돌릴 수 없습니다.`}
          confirmLabel="거절"
          confirmVariant="danger"
          pendingLabel="거절하는 중"
          onConfirm={privateRequestActions.confirmReject}
          onCancel={privateRequestActions.cancelReject}
          isPending={privateRequestActions.isPending}
        />
      )}

      {preQuestionActions.deleteTarget && (
        <ConfirmModal
          title="사전질문 삭제"
          message="이 사전질문을 지웁니다. 되돌릴 수 없습니다."
          confirmLabel="삭제"
          confirmVariant="danger"
          pendingLabel="지우는 중"
          onConfirm={preQuestionActions.confirmDelete}
          onCancel={preQuestionActions.cancelDelete}
          isPending={preQuestionActions.isDeleting}
        />
      )}

      {materialActions.deleteTarget && (
        <ConfirmModal
          title="자료 삭제"
          message={`${materialActions.deleteTarget.originalName} 파일을 지웁니다. 되돌릴 수 없습니다.`}
          confirmLabel="삭제"
          confirmVariant="danger"
          pendingLabel="지우는 중"
          onConfirm={materialActions.confirmDelete}
          onCancel={materialActions.cancelDelete}
          isPending={materialActions.isDeleting}
        />
      )}
    </>
  );
}
