"use client";

import { useState } from "react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  SIGNUP_NAME_MAX_LENGTH,
  SIGNUP_USER_TYPE_LABEL,
} from "@/constants/auth";
import type { SignupUserType, SocialSignupFormType } from "@/entities/auth";

export interface SocialSignupFormProps {
  /** 이름 칸에 미리 채울 값. Google·카카오 이름이나 거절 전에 적은 이름입니다. */
  defaultName?: string;
  onSubmit: (data: SocialSignupFormType) => void;
  isPending?: boolean;
}

const USER_TYPES: SignupUserType[] = ["TEACHER", "GRADUATE"];

/** Google·카카오로 처음 로그인한 사람이 학생회 확인용으로 구분과 이름을 남깁니다. */
export default function SocialSignupForm({
  defaultName = "",
  onSubmit,
  isPending = false,
}: SocialSignupFormProps) {
  const [userType, setUserType] = useState<SignupUserType>("TEACHER");
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string>();

  const handleSubmit = () => {
    if (!name.trim()) {
      setError("이름을 입력해 주세요.");
      return;
    }
    onSubmit({ userType, name: name.trim() });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold text-gray-900">가입 정보</h2>
        <p className="text-sm leading-relaxed text-gray-600">
          학생회가 확인할 수 있게 알려 주세요.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-wide text-gray-600">
          구분
        </span>
        <div className="inline-flex w-fit gap-0.5 rounded-xl bg-gray-100 p-1">
          {USER_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={userType === type}
              onClick={() => setUserType(type)}
              className={`focusable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-[background-color,box-shadow,color] ${
                userType === type
                  ? "bg-surface text-gray-900 shadow-e1"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {SIGNUP_USER_TYPE_LABEL[type]}
            </button>
          ))}
        </div>
      </div>

      <Input
        label="이름"
        placeholder="예) 홍길동"
        value={name}
        maxLength={SIGNUP_NAME_MAX_LENGTH}
        onChange={(e) => {
          setName(e.target.value);
          setError(undefined);
        }}
        error={error}
      />

      <Button
        onClick={handleSubmit}
        disabled={isPending}
        className="h-12 w-full text-sm"
      >
        {isPending ? "가입 신청 중" : "가입 신청"}
      </Button>
    </div>
  );
}
