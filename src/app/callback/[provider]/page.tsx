"use client";

import { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import useAuthStore from "@/stores/authStore";
import { get } from "@/shared/api";
import { authUrl, authUrls } from "@/shared/api/apiUrls";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { SOCIAL_PROVIDER_PATH } from "@/constants/auth";
import { saveSocialSignInResult } from "@/entities/auth";
import type { SocialSignInType, UserInfoType } from "@/entities/auth";
import OAuthCallbackStatus from "@/components/auth/OAuthCallbackStatus";

// DataGSM 콜백과 같은 이유로, 백엔드가 Google·카카오와 통신하는 이 요청에만 넉넉한 시간을 줍니다.
const OAUTH_EXCHANGE_TIMEOUT_MS = 60000;

const PROVIDER_PATHS: string[] = Object.values(SOCIAL_PROVIDER_PATH);

/**
 * Google·카카오 로그인 콜백(/callback/google, /callback/kakao).
 * 승인된 사용자는 바로 홈으로 보내고, 가입 신청이 필요하거나 대기·거절 중인 사람은
 * 결과를 담아 로그인 화면으로 돌려보내 그 자리에서 다음 단계를 보여 줍니다.
 */
function SocialCallbackContent() {
  const router = useRouter();
  const { provider } = useParams<{ provider: string }>();
  const searchParams = useSearchParams();
  const { setTokens, setUser, clearAuth } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const called = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Strict Mode에서 두 번 실행되는 것을 방지
    if (called.current) return;
    called.current = true;

    const fail = (message: string) => {
      setError(message);
      // 로그인 재시도 동선을 위해 홈이 아닌 로그인 페이지로 보냅니다.
      timerRef.current = setTimeout(() => router.replace("/login"), 3000);
    };

    const handleCallback = async () => {
      // 동의 화면에서 취소하면 error=access_denied가 옵니다. 그 밖의 error(invalid_request,
      // redirect_uri_mismatch 등)는 설정 문제라 취소와 다른 문구로 알립니다.
      const oauthError = searchParams.get("error");
      if (oauthError) {
        fail(
          oauthError === "access_denied"
            ? "로그인을 취소했습니다."
            : "로그인 중 문제가 발생했습니다. 다시 시도해주세요.",
        );
        return;
      }

      const code = searchParams.get("code");
      const state = searchParams.get("state");

      if (!PROVIDER_PATHS.includes(provider) || !code || !state) {
        fail("인증 정보가 올바르지 않습니다. 다시 로그인해주세요.");
        return;
      }

      try {
        const result = await get<SocialSignInType>(
          authUrls.socialCallback(provider, code, state),
          { timeout: OAUTH_EXCHANGE_TIMEOUT_MS },
        );

        if (
          result.status === "SIGNED_IN" &&
          result.accessToken &&
          result.refreshToken
        ) {
          setTokens(result.accessToken, result.refreshToken);
          const user = await get<UserInfoType>(authUrl.getUserInfo());
          setUser(user);
          router.replace("/");
          return;
        }

        // 가입 신청, 승인 대기, 거절은 로그인 화면이 이어서 보여 줍니다.
        saveSocialSignInResult(result);
        router.replace("/login");
      } catch (err) {
        // 실패 시 절반만 저장된 토큰이 남지 않도록 정리
        clearAuth();

        fail(
          getApiErrorMessage(err, {
            // state 만료, redirectUri 미등록 등 400의 원인이 여럿이라 백엔드 사유를 먼저 보여 줍니다.
            preferServerMessage: true,
            timeout:
              "로그인 처리가 지연되어 시간이 초과되었습니다. 다시 시도해주세요.",
            statusMessages: {
              400: "인증 정보가 만료되었습니다. 다시 로그인해주세요.",
              404: "지원하지 않는 로그인입니다.",
              500: "로그인 처리 중 서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
              502: "인증 서버와 연결하지 못했습니다. 잠시 후 다시 시도해주세요.",
              503: "아직 준비되지 않은 로그인입니다.",
              504: "인증 서버 응답이 지연되고 있습니다. 잠시 후 다시 시도해주세요.",
            },
          }),
        );
      }
    };

    handleCallback();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [provider, searchParams, setTokens, setUser, clearAuth, router]);

  return <OAuthCallbackStatus error={error} />;
}

export default function SocialCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-canvas">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-main" />
        </div>
      }
    >
      <SocialCallbackContent />
    </Suspense>
  );
}
