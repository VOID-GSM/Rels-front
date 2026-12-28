"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import useAuthStore from "@/stores/authStore";
import {
  useCancelEnrollmentById,
  useDeleteLecture,
  useGetMyLectureEnrollments,
} from "@/entities/lecture";
import { formatLectureDate } from "@/shared/lib/formatLectureSchedule";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import dynamic from "next/dynamic";
import CouncilBadge from "@/components/common/CouncilBadge";
import PageShell from "@/components/layout/PageShell";
import BackLink from "@/components/layout/BackLink";

const ConfirmModal = dynamic(() => import("@/components/common/ConfirmModal"), {
  ssr: false,
});
import HashTag from "@/assets/svg/HashTag";
import Mail from "@/assets/svg/Mail";
import Logout from "@/assets/svg/Logout";
import LectureList from "@/components/mypage/LectureList";
import type { MyPageLectureItem } from "@/components/mypage/LectureItem";
import { ENROLLMENT_STATUS_LABEL } from "@/constants/lecture";

function ProfileFact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  /** 선생님·졸업생은 학번이, 카카오 가입자는 이메일도 없어서 그때는 줄을 그리지 않습니다. */
  value: string | null;
}) {
  if (!value) return null;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs font-medium text-gray-500">{label}</span>
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="shrink-0 text-gray-500">{icon}</span>
        <span className="truncate text-sm font-semibold text-gray-900">
          {value}
        </span>
      </div>
    </div>
  );
}

export default function MyPage() {
  const { user, clearAuth } = useAuthStore();
  const router = useRouter();
  const { data: myLectureEnrollments, isLoading } =
    useGetMyLectureEnrollments();
  const { mutate: deleteLecture, isPending: isDeleting } = useDeleteLecture();
  const { mutate: cancelEnrollment, isPending: isCancelling } =
    useCancelEnrollmentById({
      // 정규 릴스는 신청 기간이 아니면 취소가 막힙니다. 언제 되는지 서버 문구를 그대로 보여 줍니다.
      onError: (error) =>
        toast.error(getApiErrorMessage(error, { preferServerMessage: true })),
    });
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const handleLogout = () => {
    clearAuth();
    router.replace("/login");
  };

  if (!user) {
    return (
      <div className="flex min-h-[calc(100vh-70px)] items-center justify-center">
        <p className="text-sm text-gray-500">로그인이 필요합니다.</p>
      </div>
    );
  }

  const myCreatedLectures: MyPageLectureItem[] = (
    myLectureEnrollments?.createdLectures ?? []
  ).map((lecture) => ({
    ...lecture,
    meta: [lecture.lectureLocation, formatLectureDate(lecture.lectureDate)]
      .filter(Boolean)
      .join(" · "),
  }));

  const enrolledLectures = myLectureEnrollments?.enrolledLectures ?? [];
  const enrolledLectureIds = new Set(
    enrolledLectures.map((lecture) => lecture.lectureId),
  );
  const liveAppliedLectures = myLectureEnrollments?.liveAppliedLectures ?? [];
  const liveAppliedIds = new Set(
    liveAppliedLectures.map((lecture) => lecture.lectureId),
  );
  // 라이브만 신청한 강연. 자리 신청과 겹치면 자리 신청 줄에 "라이브"를 함께 붙입니다.
  const liveOnlyLectures = liveAppliedLectures.filter(
    (lecture) => !enrolledLectureIds.has(lecture.lectureId),
  );

  // 사설 강연은 개설자가 수락하기 전까지 라이브를 볼 수 없습니다.
  const toLiveText = (enrollmentStatus: string) =>
    enrollmentStatus === "LIVE_REQUESTED" ? "라이브 수락 대기 중" : "라이브";

  const toCreatorText = (lecture: {
    creatorName: string;
    creatorStudentNumber?: string;
  }) =>
    lecture.creatorStudentNumber
      ? `${lecture.creatorStudentNumber} ${lecture.creatorName}`
      : lecture.creatorName;

  const myEnrolledLectures: MyPageLectureItem[] = [
    ...enrolledLectures.map((lecture) => ({
      ...lecture,
      meta: [
        toCreatorText(lecture),
        ENROLLMENT_STATUS_LABEL[
          lecture.enrollmentStatus as keyof typeof ENROLLMENT_STATUS_LABEL
        ] ?? lecture.enrollmentStatus,
        // 수강 확정이면 라이브는 당연히 포함이라 붙이지 않습니다. 대기·거절이라
        // 라이브를 따로 신청한 경우만 보여 줍니다.
        lecture.enrollmentStatus !== "ENROLLED" &&
        liveAppliedIds.has(lecture.lectureId)
          ? "라이브"
          : "",
      ]
        .filter(Boolean)
        .join(" · "),
    })),
    ...liveOnlyLectures.map((lecture) => ({
      ...lecture,
      meta: [toCreatorText(lecture), toLiveText(lecture.enrollmentStatus)]
        .filter(Boolean)
        .join(" · "),
      liveOnly: true,
    })),
  ];

  const handleConfirmDelete = () => {
    if (deleteTargetId === null) return;
    deleteLecture(deleteTargetId, {
      onSuccess: () => setDeleteTargetId(null),
      onError: () => setDeleteTargetId(null),
    });
  };

  return (
    <>
      <PageShell>
        <BackLink href="/">이번 주 강연</BackLink>

        {/* 프로필은 세로로 쌓지 않고 가로 띠 하나로 펼칩니다. */}
        <section className="mt-6 flex flex-wrap items-center gap-x-12 gap-y-6 rounded-2xl bg-surface px-6 py-6 shadow-e2 md:px-8">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
            {user.role === "ADMIN" && <CouncilBadge />}
          </div>

          <div className="flex flex-wrap items-center gap-x-12 gap-y-5">
            <ProfileFact
              icon={<HashTag />}
              label="학번"
              value={user.studentNumber}
            />
            <ProfileFact icon={<Mail />} label="이메일" value={user.email} />
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="focusable ml-auto flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-error-soft hover:text-error"
          >
            <Logout />
            로그아웃
          </button>
        </section>

        <div className="mt-10 grid items-start gap-4 lg:grid-cols-2">
          <LectureList
            title="내가 개설한 강연"
            lectures={myCreatedLectures}
            emptyMessage="아직 개설한 강연이 없습니다."
            isLoading={isLoading}
            onAction={setDeleteTargetId}
            actionLabel="삭제"
          />
          <LectureList
            title="내가 신청한 강연"
            lectures={myEnrolledLectures}
            emptyMessage="아직 신청한 강연이 없습니다."
            isLoading={isLoading}
            onAction={cancelEnrollment}
            actionLabel="취소"
            disabled={isCancelling}
          />
        </div>
      </PageShell>

      {deleteTargetId !== null && (
        <ConfirmModal
          title="강연 삭제"
          message="강연을 삭제하면 복구할 수 없습니다. 정말 삭제하시겠습니까?"
          confirmLabel="삭제"
          confirmVariant="danger"
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTargetId(null)}
          isPending={isDeleting}
        />
      )}
    </>
  );
}
