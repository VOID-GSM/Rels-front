import Clock from "@/assets/svg/Clock";
import Cancel from "@/assets/svg/Cancel";
import { SIGNUP_USER_TYPE_LABEL } from "@/constants/auth";
import type { SignupUserType } from "@/entities/auth";

interface SignupStatusCardProps {
  status: "PENDING" | "REJECTED";
  name?: string;
  userType?: SignupUserType;
  /** 신청한 날. "2026.12.08"처럼 화면에 보일 글자 그대로 받습니다. */
  requestedAtText?: string;
  onSwitchAccount: () => void;
}

/**
 * 승인을 기다리거나 거절된 Google·카카오 가입자에게 로그인 화면 대신 보여 줍니다.
 * 거절 사유는 학생회만 볼 수 있어서 여기서는 보여 주지 않습니다.
 */
export default function SignupStatusCard({
  status,
  name,
  userType,
  requestedAtText,
  onSwitchAccount,
}: SignupStatusCardProps) {
  const isPending = status === "PENDING";

  return (
    <div className="flex flex-col gap-5">
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${
          isPending ? "bg-main-soft text-main-strong" : "bg-error-soft text-error"
        }`}
      >
        {isPending ? <Clock /> : <Cancel />}
      </span>

      <div className="flex flex-col gap-2">
        <h2
          className={`text-[22px] font-bold ${
            isPending ? "text-gray-900" : "text-error"
          }`}
        >
          {isPending ? "학생회가 가입을 확인하고 있어요" : "가입이 거절되었어요"}
        </h2>
        <p className="text-sm leading-relaxed text-gray-600">
          {isPending
            ? "승인되면 이 계정으로 바로 이용할 수 있어요."
            : "자세한 내용은 학생회에 문의해 주세요."}
        </p>
      </div>

      {isPending && (name || requestedAtText) && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-gray-50 px-4 py-3.5 text-[13px] text-gray-600">
          {name && (
            <span>
              {name}
              {userType && ` · ${SIGNUP_USER_TYPE_LABEL[userType]}`}
            </span>
          )}
          {requestedAtText && <span>신청일 {requestedAtText}</span>}
        </div>
      )}

      <button
        type="button"
        onClick={onSwitchAccount}
        className="focusable h-11 w-full rounded-xl bg-gray-100 text-sm font-semibold text-gray-600 transition-colors hover:text-gray-900"
      >
        다른 계정으로 로그인
      </button>
    </div>
  );
}
