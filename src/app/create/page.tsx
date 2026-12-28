"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PageShell from "@/components/layout/PageShell";
import PageHeader from "@/components/layout/PageHeader";
import BackLink from "@/components/layout/BackLink";
import LectureForm from "@/components/lecture/LectureForm";
import type { LectureFormData } from "@/components/lecture/LectureForm";
import PrivateLectureRules, {
  PrivateLectureAgreement,
} from "@/components/lecture/PrivateLectureRules";
import WeeklyScheduleNotice from "@/components/lecture/WeeklyScheduleNotice";
import { useCreateLecture } from "@/entities/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { isWeeklyCreationDay } from "@/shared/lib/weeklySchedule";
import useAuthStore from "@/stores/authStore";

export default function CreateLecturePage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { mutate: createLecture, isPending } = useCreateLecture();
  // 학생회가 열면 일정을 직접 정하는 특별 강연, 그 밖에는 주간 일정을 따르는 정규 릴스입니다.
  // 사설 강연은 누구나 승인 없이 엽니다.
  const isAdmin = user?.role === "ADMIN";
  const [isPrivate, setIsPrivate] = useState(false);
  const [hasAgreed, setHasAgreed] = useState(false);
  const isRegular = !isAdmin && !isPrivate;
  const [openedAt] = useState(() => new Date());

  const handleSubmit = (data: LectureFormData) => {
    createLecture(isPrivate ? { ...data, privateLecture: true } : data, {
      onSuccess: () => router.push("/"),
      // 400은 원인이 여러 가지라 서버가 준 사유를 그대로 보여 줍니다.
      onError: (error) =>
        toast.error(getApiErrorMessage(error, { preferServerMessage: true })),
    });
  };

  return (
    <PageShell size="narrow">
      <BackLink href="/lectures">전체 강연</BackLink>
      <PageHeader
        className="mt-5 pb-4"
        title="강연 개설"
        description="다른 학생들이 신청할 수 있는 강연을 엽니다. 개설 후에도 마감 전까지 수정할 수 있습니다."
      />
      <div className="mb-5 flex flex-col gap-2.5">
        <span className="text-sm font-medium text-gray-700">강연 종류</span>
        <div
          role="group"
          aria-label="강연 종류"
          className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1"
        >
          {[
            { value: false, label: isAdmin ? "특별 강연" : "정규 릴스" },
            { value: true, label: "사설 강연" },
          ].map(({ value, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={isPrivate === value}
              onClick={() => setIsPrivate(value)}
              className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
                isPrivate === value
                  ? "bg-surface text-gray-900 shadow-e1"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {isRegular && (
        <div className="mb-3">
          <WeeklyScheduleNotice now={openedAt} />
        </div>
      )}
      {isPrivate ? (
        <div className="mb-8">
          <PrivateLectureRules />
        </div>
      ) : (
        <>
          {/* 개설 버튼을 누른 뒤 목록에 안 보인다는 문의가 없도록, 쓰기 전에 알립니다. */}
          <p className="mb-8 rounded-xl bg-main-soft px-4 py-3.5 text-sm leading-relaxed text-gray-700">
            <span className="font-bold text-gray-900">
              학생회가 확인한 뒤에 공개됩니다.
            </span>{" "}
            개설하면 바로 올라가지 않고 학생회 확인을 기다립니다. 확인 전까지는
            개설자 본인과 학생회에게만 보이고, 거절되면 사유를 강연 상세에서 확인할
            수 있습니다.
          </p>
        </>
      )}
      <LectureForm
        onSubmit={handleSubmit}
        isPending={isPending}
        submitLabel="강연 개설"
        creatorId={user?.userId}
        isRegular={isRegular}
        isPrivate={isPrivate}
        beforeActions={
          isPrivate && (
            <PrivateLectureAgreement
              checked={hasAgreed}
              onChange={setHasAgreed}
            />
          )
        }
        submitDisabled={
          isPrivate ? !hasAgreed : isRegular && !isWeeklyCreationDay(openedAt)
        }
      />
    </PageShell>
  );
}
