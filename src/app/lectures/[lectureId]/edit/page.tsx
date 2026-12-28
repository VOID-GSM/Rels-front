"use client";

import { useState } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import PageShell from "@/components/layout/PageShell";
import PageHeader from "@/components/layout/PageHeader";
import BackLink from "@/components/layout/BackLink";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";

const ConfirmModal = dynamic(() => import("@/components/common/ConfirmModal"), {
  ssr: false,
});
import Delete from "@/assets/svg/Delete";
import LectureForm from "@/components/lecture/LectureForm";
import type { LectureFormData } from "@/components/lecture/LectureForm";
import {
  isPrivateLecture,
  isRegularLecture,
  useGetLecture,
  useGetPrivateRequests,
  useUpdateLecture,
  useDeleteLecture,
} from "@/entities/lecture";
import type { LectureType } from "@/entities/lecture";
import { toLectureDuration } from "@/constants/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { toGradeKeys } from "@/shared/lib/gradeCapacity";

function EditForm({ lecture }: { lecture: LectureType }) {
  const router = useRouter();
  const lectureId = lecture.lectureId;
  // 라이브 전용은 정원이 모두 비어 있습니다. 현장 강연으로 되돌리면 기본인 전체 인원으로 시작합니다.
  const capacityMode =
    lecture.liveOnly || lecture.totalCapacity != null ? "total" : "grade";

  // 사설 강연의 수락 대기 신청은 신청 인원에 세지 않아서 따로 확인합니다.
  const { data: privateRequests = [] } = useGetPrivateRequests(lectureId, {
    enabled: isPrivateLecture(lecture),
  });
  const hasSeatApplications =
    lecture.enrolledCount + lecture.waitingCount > 0 ||
    privateRequests.some(({ type }) => type === "SEAT");

  const { mutate: updateLecture, isPending: isUpdating } =
    useUpdateLecture(lectureId);
  const { mutate: deleteLecture, isPending: isDeleting } = useDeleteLecture();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const handleSubmit = (data: LectureFormData) => {
    updateLecture(data, {
      onSuccess: () => router.push(`/lectures/${lectureId}`),
      // 시작 뒤 진행 시간 변경처럼 400 사유가 여러 가지라 서버 문구를 그대로 보여 줍니다.
      onError: (error) =>
        toast.error(getApiErrorMessage(error, { preferServerMessage: true })),
    });
  };

  const handleConfirmDelete = () => {
    deleteLecture(lectureId, { onSuccess: () => router.push("/") });
  };

  return (
    <>
      <PageShell size="narrow">
        <BackLink href={`/lectures/${lectureId}`}>강연 상세</BackLink>
        <PageHeader
          className="mt-5 pb-4"
          title="강연 수정"
          description="이미 신청한 학생이 있다면 인원과 일정 변경에 주의해 주세요."
        />
        <LectureForm
          initialValues={{
            title: lecture.title,
            description: lecture.description,
            capacityMode,
            totalCapacity: String(lecture.totalCapacity ?? ""),
            grade1: String(lecture.capacityByGrade?.["1"] ?? ""),
            grade2: String(lecture.capacityByGrade?.["2"] ?? ""),
            grade3: String(lecture.capacityByGrade?.["3"] ?? ""),
            lectureLocation: lecture.lectureLocation ?? "",
            lectureDate: lecture.lectureDate ?? "",
            lectureTime: lecture.lectureTime ?? "",
            durationMinutes: toLectureDuration(lecture.durationMinutes),
            applicationDeadline: lecture.applicationDeadline ?? "",
            applicationOpenAt: lecture.applicationOpenAt ?? "",
            // 서버가 내려주는 speakers에는 개설자도 들어 있어서 빼고 넘깁니다.
            speakers: (lecture.speakers ?? []).filter(
              (speaker) => speaker.userId !== lecture.creatorId,
            ),
            focusGrades: toGradeKeys(lecture.targetGrades),
            tags: lecture.tags ?? [],
            preQuestionEnabled: lecture.preQuestionEnabled ?? false,
            liveMode: lecture.liveMode ?? undefined,
            liveOnly: lecture.liveOnly,
          }}
          onSubmit={handleSubmit}
          isPending={isUpdating}
          submitLabel="저장"
          creatorId={lecture.creatorId}
          isRegular={isRegularLecture(lecture)}
          isPrivate={isPrivateLecture(lecture)}
          enrollmentBasisAt={lecture.approvedAt ?? lecture.createdAt}
          // 신청자가 있으면 서버가 신청 시작 시각 변경을 거절해서 폼에서 미리 잠급니다.
          hasEnrollments={hasSeatApplications}
          extraAction={
            <Button
              variant="cancel"
              onClick={() => setShowDeleteModal(true)}
              disabled={isUpdating || isDeleting}
              className="h-11 w-fit gap-2 px-7"
            >
              <Delete />
              삭제
            </Button>
          }
        />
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
    </>
  );
}

export default function EditLecturePage() {
  const params = useParams();
  const lectureId = Number(params.lectureId);
  const { data: lecture, isLoading } = useGetLecture(lectureId);

  if (isNaN(lectureId)) return notFound();
  if (isLoading || !lecture) return <Spinner />;

  return <EditForm lecture={lecture} />;
}
