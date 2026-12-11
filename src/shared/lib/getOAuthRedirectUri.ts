/**
 * OAuth 제공자가 인가 코드를 들고 돌아올 프론트 주소입니다.
 * DataGSM은 /callback, Google·카카오는 /callback/google·/callback/kakao를 씁니다.
 * 백엔드 허용 목록과 각 제공자 콘솔에 등록한 주소와 글자 하나까지 같아야 합니다.
 */
export function getOAuthRedirectUri(path = "/callback") {
  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_BASE_URL ?? "");

  return `${baseUrl.replace(/\/+$/, "")}${path}`;
}
