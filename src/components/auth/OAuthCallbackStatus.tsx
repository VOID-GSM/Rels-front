interface OAuthCallbackStatusProps {
  /** 로그인에 실패한 이유. 없으면 처리 중 화면을 보여 줍니다. */
  error?: string | null;
}

/** OAuth 콜백 화면. 처리하는 동안 회전 표시를, 실패하면 이유를 보여 줍니다. */
export default function OAuthCallbackStatus({ error }: OAuthCallbackStatusProps) {
  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-6">
        <div className="flex w-full max-w-[400px] flex-col items-center gap-2 rounded-2xl bg-surface p-9 text-center shadow-e3">
          <p className="text-base font-bold text-error">로그인하지 못했습니다</p>
          <p className="text-sm leading-relaxed text-gray-600">{error}</p>
          <p className="mt-3 text-xs text-gray-500">
            잠시 후 로그인 페이지로 돌아갑니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-main" />
      <p className="text-sm text-gray-600">로그인하는 중</p>
    </div>
  );
}
