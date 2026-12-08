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

// 사용자 정보 타입 (백엔드 /api/auth/me 응답 기준)
export interface UserInfoType {
  userId: number;
  email: string;
  name: string;
  role: AccountRoleType;
  studentNumber: string;
  major?: string;
}

// 소셜 로그인 제공자 (Google / 카카오)
export type SocialProvider = "GOOGLE" | "KAKAO";

// Google·카카오 계정으로 가입하는 사람의 구분 (선생님 / 외부인)
export type SignupUserType = "TEACHER" | "EXTERNAL";

// Google·카카오 가입 승인 상태. 학생회가 수락하기 전에는 PENDING입니다.
export type SignupStatusType = "PENDING" | "APPROVED" | "REJECTED";

// Google·카카오 첫 로그인 뒤 보내는 가입 정보. API가 생기면 이 형태로 보냅니다.
export interface SocialSignupReqType {
  userType: SignupUserType;
  name: string;
}
