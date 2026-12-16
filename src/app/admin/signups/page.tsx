"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Spinner from "@/components/common/Spinner";
import PageShell from "@/components/layout/PageShell";
import PageHeader from "@/components/layout/PageHeader";
import SignupRequestCard from "@/components/auth/SignupRequestCard";
import useAuthStore from "@/stores/authStore";
import {
  useDecideSignupRequest,
  useGetSignupRequests,
  type SignupStatusType,
} from "@/entities/auth";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

const STATUS_TABS: { status: SignupStatusType; label: string }[] = [
  { status: "PENDING", label: "대기 중" },
  { status: "REJECTED", label: "거절함" },
  { status: "APPROVED", label: "승인함" },
];

const EMPTY_MESSAGE: Record<SignupStatusType, string> = {
  PENDING: "승인을 기다리는 가입 신청이 없습니다.",
  REJECTED: "거절한 가입 신청이 없습니다.",
  APPROVED: "승인한 가입 신청이 없습니다.",
};

const MESSAGE_BOX_CLASS =
  "rounded-2xl bg-surface px-6 py-20 text-center text-sm text-gray-500 shadow-e1";

export default function SignupRequestsPage() {
  const router = useRouter();
  const { user, isLoggedIn } = useAuthStore();
  const isAdmin = user?.role === "ADMIN";

  const [status, setStatus] = useState<SignupStatusType>("PENDING");
  // 여러 건을 연달아 처리해도 각 카드가 끝날 때까지 잠겨 있도록 처리 중인 신청을 모두 붙듭니다.
  const [processingIds, setProcessingIds] = useState<ReadonlySet<number>>(
    () => new Set(),
  );
  const startProcessing = (userId: number) =>
    setProcessingIds((prev) => new Set(prev).add(userId));
  const finishProcessing = (userId: number) =>
    setProcessingIds((prev) => {
      const next = new Set(prev);
      next.delete(userId);
      return next;
    });

  const {
    data: requests,
    isLoading,
    isError,
  } = useGetSignupRequests(status, { enabled: isAdmin });

  const { mutate: decide } = useDecideSignupRequest({
    onSuccess: (_, { userId, status: decided }) => {
      finishProcessing(userId);
      toast.success(
        decided === "APPROVED"
          ? "승인했습니다. 다음 로그인부터 Rels를 쓸 수 있습니다."
          : "거절했습니다.",
      );
    },
    onError: (error, { userId }) => {
      finishProcessing(userId);
      toast.error(getApiErrorMessage(error, { preferServerMessage: true }));
    },
  });

  useEffect(() => {
    if (isLoggedIn && user && user.role !== "ADMIN") {
      router.replace("/");
    }
  }, [isLoggedIn, user, router]);

  // 비로그인은 AuthGuard가 /login으로 보냅니다. 여기서는 유저 정보 복원만 기다립니다.
  if (!user) return <Spinner />;
  if (!isAdmin) return null;

  const approve = (userId: number) => {
    startProcessing(userId);
    decide({ userId, status: "APPROVED" });
  };

  const reject = (userId: number, rejectionReason: string) => {
    startProcessing(userId);
    decide({
      userId,
      status: "REJECTED",
      rejectionReason: rejectionReason.trim() || undefined,
    });
  };

  const renderList = () => {
    // 탭이 사라지지 않도록 목록 자리에서만 로딩을 보여 줍니다.
    if (isLoading) return <Spinner className="py-20" />;
    if (isError) {
      return (
        <p className={MESSAGE_BOX_CLASS}>
          가입 신청을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
        </p>
      );
    }

    const list = requests ?? [];
    if (list.length === 0) {
      return <p className={MESSAGE_BOX_CLASS}>{EMPTY_MESSAGE[status]}</p>;
    }

    return (
      <div className="flex flex-col gap-3">
        {list.map((request) => (
          <SignupRequestCard
            key={request.userId}
            request={request}
            onApprove={() => approve(request.userId)}
            onReject={(reason) => reject(request.userId, reason)}
            isProcessing={processingIds.has(request.userId)}
          />
        ))}
      </div>
    );
  };

  return (
    <PageShell>
      <PageHeader
        className="pb-10"
        title="가입 승인"
        description="Google·카카오로 가입을 신청한 선생님과 졸업생입니다. 승인해야 Rels에 로그인할 수 있고, 거절하면 적은 사유가 신청한 분의 로그인 화면에 보입니다."
      />

      <div className="mb-6 inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.status}
            type="button"
            aria-pressed={status === tab.status}
            onClick={() => setStatus(tab.status)}
            className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
              status === tab.status
                ? "bg-surface text-gray-900 shadow-e1"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {renderList()}
    </PageShell>
  );
}
