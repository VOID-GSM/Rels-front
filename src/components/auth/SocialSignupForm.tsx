"use client";

import { useState } from "react";
import Input from "@/components/common/Input";
import Button from "@/components/common/Button";
import {
  SIGNUP_NAME_MAX_LENGTH,
  SIGNUP_USER_TYPE_LABEL,
  SOCIAL_PROVIDER_LABEL,
} from "@/constants/auth";
import type {
  SignupUserType,
  SocialProvider,
  SocialSignupReqType,
} from "@/entities/auth";

export interface SocialSignupFormProps {
  /** 로그인한 소셜 계정 제공자. 이메일 라벨 문구에만 쓰입니다. */
  provider: SocialProvider;
  /** Google·카카오 계정 이메일. 사용자가 고칠 수 없어서 글자로만 보여 줍니다. */
  email?: string;
  onSubmit: (data: SocialSignupReqType) => void;
  isPending?: boolean;
}

const USER_TYPES: SignupUserType[] = ["TEACHER", "EXTERNAL"];

/** Google·카카오로 처음 로그인한 사람이 학생회 확인용으로 구분과 이름을 남깁니다. */
export default function SocialSignupForm({
  provider,
  email,
  onSubmit,
  isPending = false,
}: SocialSignupFormProps) {
  const [userType, setUserType] = useState<SignupUserType>("TEACHER");
  const [name, setName] = useState("");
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

      {email && (
        <div className="flex flex-col gap-1">
          <span className="text-xs text-gray-500">
            {`${SOCIAL_PROVIDER_LABEL[provider]} 계정`}
          </span>
          <span className="text-sm text-gray-700">{email}</span>
        </div>
      )}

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
