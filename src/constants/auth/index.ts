export const SIGNUP_NAME_MAX_LENGTH = 20;

export const SIGNUP_REJECTION_REASON_MAX_LENGTH = 200;

export const SIGNUP_USER_TYPE_LABEL = {
  TEACHER: "선생님",
  GRADUATE: "졸업생",
} as const;

// 백엔드 /api/auth/oauth/{provider} 경로와 프론트 콜백 /callback/{provider} 경로에 쓰는 이름
export const SOCIAL_PROVIDER_PATH = {
  GOOGLE: "google",
  KAKAO: "kakao",
} as const;
