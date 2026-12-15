// DataGSM OAuth 토큰 교환 요청 타입
export interface OAuthSignInReqType {
  authCode: string;
  redirectUri: string;
  codeVerifier: string;
}

// 토큰 교환 / 재발급 성공 응답 타입
// 재발급은 refreshToken도 새로 발급(회전)해 내려주므로 응답 형태가 같습니다.
export interface OAuthSignInType {
  accessToken: string;
  refreshToken: string;
}

// 계정 역할 타입 (관리자 / 일반 유저)
export type AccountRoleType = "ADMIN" | "USER";

// 학생 역할 타입
export type StudentRoleType =
  | "GENERAL_STUDENT"
  | "STUDENT_COUNCIL"
  | "DORMITORY_MANAGER"
  | "GRADUATE"
  | "WITHDRAWN";

// 전공 타입
export type MajorType = "SW_DEVELOPMENT" | "SMART_IOT" | "AI";

// 학생 정보 타입
export interface StudentType {
  id: number;
  name: string;
  sex: "MAN" | "WOMAN";
  grade: number;
  classNum: number;
  number: number;
  studentNumber: number;
  major: MajorType;
  specialty: string | null;
  dormitoryFloor: number | null;
  dormitoryRoom: number | null;
  role: StudentRoleType;
  isLeaveSchool: boolean;
}

// 사용자 구분. 학생은 DataGSM, 선생님·졸업생은 Google·카카오로 가입합니다.
export type UserType = "STUDENT" | "TEACHER" | "GRADUATE";

// 사용자 정보 타입 (백엔드 /api/auth/me 응답 기준)
// Google·카카오 가입자는 학번이 없고, 카카오 가입자는 이메일도 없습니다.
export interface UserInfoType {
  userId: number;
  email: string | null;
  name: string;
  role: AccountRoleType;
  studentNumber: string | null;
  userType: UserType;
  major?: string;
}

// 소셜 로그인 제공자 (Google / 카카오)
export type SocialProvider = "GOOGLE" | "KAKAO";

// Google·카카오 계정으로 가입하는 사람의 구분 (선생님 / 졸업생)
export type SignupUserType = Exclude<UserType, "STUDENT">;

// Google·카카오 가입 승인 상태. 학생회가 수락하기 전에는 PENDING입니다.
export type SignupStatusType = "PENDING" | "APPROVED" | "REJECTED";

// 학생회가 보는 Google·카카오 가입 신청 한 건 (GET /api/admin/signup-requests 항목)
export interface SignupRequestType {
  userId: number;
  name: string;
  userType: SignupUserType;
  provider: SocialProvider;
  // 카카오 가입자는 이메일이 없습니다.
  email: string | null;
  status: SignupStatusType;
  // 오프셋 없는 UTC라 parseServerDateTime/formatServerDateTime으로 읽는다.
  requestedAt: string;
  // 거절된 신청에만 채워집니다.
  rejectionReason: string | null;
}

// 가입 신청 승인·거절 요청. PENDING은 보낼 수 없고, 거절 사유는 최대 200자입니다.
export interface SignupDecisionReqType {
  status: Exclude<SignupStatusType, "PENDING">;
  rejectionReason?: string;
}

// 가입 폼에서 사용자가 고르는 값입니다.
export interface SocialSignupFormType {
  userType: SignupUserType;
  name: string;
}

// 가입 신청 요청 타입. signupToken은 로그인 응답으로 받은 10분짜리 토큰입니다.
// 처음 신청, 승인 대기 중 수정, 거절 뒤 재신청을 모두 같은 요청으로 보냅니다.
export interface SocialSignupReqType extends SocialSignupFormType {
  signupToken: string;
}

// Google·카카오 로그인 결과
// SIGNED_IN: 승인된 사용자, 토큰을 받습니다.
// SIGNUP_REQUIRED: 처음 온 사람, signupToken으로 가입 신청합니다.
// PENDING: 승인 대기 중, 토큰이 없습니다.
// REJECTED: 거절됨, signupToken으로 다시 신청할 수 있습니다.
export type SocialSignInStatus =
  | "SIGNED_IN"
  | "SIGNUP_REQUIRED"
  | "PENDING"
  | "REJECTED";

// Google·카카오 로그인·가입 신청 응답. status에 따라 채워지는 칸이 다릅니다.
export interface SocialSignInType {
  status: SocialSignInStatus;
  accessToken: string | null;
  refreshToken: string | null;
  signupToken: string | null;
  suggestedName: string | null;
  rejectionReason: string | null;
}
