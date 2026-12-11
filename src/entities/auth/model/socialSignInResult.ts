import type { SocialSignInType } from "./types";

/**
 * Google·카카오 콜백에서 받은 결과(가입 필요·대기·거절)를 로그인 화면으로 넘깁니다.
 * signupToken이 들어 있어 주소에 싣지 않고, 탭이 닫히면 사라지는 sessionStorage에
 * 잠깐 담았다가 로그인 화면이 한 번 꺼내 쓰고 지웁니다.
 */
const STORAGE_KEY = "socialSignInResult";

export const saveSocialSignInResult = (result: SocialSignInType) => {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
  } catch {
    // 저장소가 막힌 환경에서는 로그인 화면이 기본 로그인 카드를 보여 줍니다.
  }
};

export const takeSocialSignInResult = (): SocialSignInType | null => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SocialSignInType) : null;
  } catch {
    return null;
  }
};
