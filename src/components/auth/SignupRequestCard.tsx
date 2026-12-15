"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Button from "@/components/common/Button";
import Input from "@/components/common/Input";
import Google from "@/assets/svg/Google";
import Kakao from "@/assets/svg/Kakao";
import type { SignupRequestType } from "@/entities/auth";
import { formatServerDateTime } from "@/shared/lib/serverDateTime";
import {
  SIGNUP_REJECTION_REASON_MAX_LENGTH,
  SIGNUP_USER_TYPE_LABEL,
} from "@/constants/auth";

/** 비어 있는 항목도 자리를 남겨, 빠진 값인지 안 보이는 값인지 헷갈리지 않게 합니다. */
function DetailRow({
  label,
  value,
  className = "",
}: {
  label: string;
  value: ReactNode;
  className?: string;
}) {
  const isEmpty = value === "" || value == null;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <dt className="text-xs font-medium text-gray-500">{label}</dt>
      <dd
        className={`tnum text-sm ${isEmpty ? "text-gray-400" : "text-gray-900"}`}
      >
        {isEmpty ? "미입력" : value}
      </dd>
    </div>
  );
}

const PROVIDER_LABEL = {
  GOOGLE: { icon: <Google />, text: "Google" },
  KAKAO: { icon: <Kakao />, text: "카카오" },
} as const;

export interface SignupRequestCardProps {
  request: SignupRequestType;
  onApprove: () => void;
  onReject: (rejectionReason: string) => void;
  /** 승인/거절 요청이 도는 동안 이 카드만 잠급니다. */
  isProcessing: boolean;
}

export default function SignupRequestCard({
  request,
  onApprove,
  onReject,
  isProcessing,
}: SignupRequestCardProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const userTypeLabel = SIGNUP_USER_TYPE_LABEL[request.userType];
  const requestedAtText = formatServerDateTime(request.requestedAt);
  const provider = PROVIDER_LABEL[request.provider];

  // 카카오는 이메일 동의를 받지 않아 비어 있는 게 정상이라 "미입력"과 구분합니다.
  const emailValue =
    request.email ??
    (request.provider === "KAKAO" ? (
      <span className="text-gray-400">카카오 가입은 이메일 없음</span>
    ) : (
      ""
    ));

  const startRejecting = () => {
    setRejectionReason("");
    setIsRejecting(true);
  };

  return (
    <article className="grid gap-x-10 gap-y-3 rounded-2xl bg-surface p-6 shadow-e2 md:grid-cols-[160px_minmax(0,1fr)] md:p-8">
      <div className="flex flex-row items-baseline gap-3 md:flex-col md:gap-1.5">
        <span className="text-sm font-semibold text-gray-900">
          {request.name}
        </span>
        <span className="text-xs text-gray-500">{userTypeLabel}</span>
        <span className="tnum text-xs text-gray-500 md:mt-1">
          {requestedAtText} 신청
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <dl className="grid gap-x-8 gap-y-4 rounded-xl bg-gray-50 px-5 py-4 sm:grid-cols-2">
          <DetailRow label="구분" value={userTypeLabel} />
          <DetailRow
            label="로그인 방법"
            value={
              <span className="inline-flex items-center gap-1.5">
                {provider.icon}
                {provider.text}
              </span>
            }
          />
          <DetailRow label="이메일" value={emailValue} />
          <DetailRow label="신청 시각" value={requestedAtText} />
          {request.status === "REJECTED" && (
            <DetailRow
              label="거절 사유"
              value={
                request.rejectionReason || (
                  <span className="text-gray-400">사유 없음</span>
                )
              }
              className="sm:col-span-2"
            />
          )}
        </dl>

        {request.status === "PENDING" &&
          (isRejecting ? (
            <div className="flex flex-col gap-2.5">
              <Input
                label="거절 사유 (선택)"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                maxLength={SIGNUP_REJECTION_REASON_MAX_LENGTH}
                placeholder="신청한 분의 로그인 화면에 보입니다."
                autoFocus
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="danger"
                  onClick={() => onReject(rejectionReason)}
                  disabled={isProcessing}
                  className="px-4 py-2 text-sm"
                >
                  {isProcessing ? "거절하는 중" : "거절하기"}
                </Button>
                <button
                  type="button"
                  onClick={() => setIsRejecting(false)}
                  disabled={isProcessing}
                  className="focusable cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  취소
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={onApprove}
                disabled={isProcessing}
                className="px-4 py-2 text-sm"
              >
                {isProcessing ? "승인하는 중" : "승인"}
              </Button>
              <Button
                variant="cancel"
                onClick={startRejecting}
                disabled={isProcessing}
                className="px-4 py-2 text-sm"
              >
                거절
              </Button>
            </div>
          ))}

        {/* 잘못 거절한 경우를 되돌릴 수 있게 거절된 신청에도 승인을 열어 둡니다. */}
        {request.status === "REJECTED" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={onApprove}
              disabled={isProcessing}
              className="px-4 py-2 text-sm"
            >
              {isProcessing ? "승인하는 중" : "다시 승인"}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
