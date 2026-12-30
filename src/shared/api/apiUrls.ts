// 백엔드 API 엔드포인트는 Next rewrite를 통해 같은 출처의 /api 경로로 프록시됩니다.
export const authUrl = {
  // 변경 시 shared/lib/axios.ts의 AUTH_VERIFY_PATH도 함께 수정해야 합니다.
  getUserInfo: () => "/api/auth/me",
  // 변경 시 shared/lib/axios.ts의 REFRESH_PATH도 함께 수정해야 합니다.
  refresh: () => "/api/auth/refresh",
  // Google·카카오 가입 신청
  signup: () => "/api/auth/signup",
} as const;

export const lectureUrl = {
  getAll: () => "/api/lectures",
  getPending: () => "/api/lectures/pending",
  create: () => "/api/lectures",
  getOne: (id: number) => `/api/lectures/${id}`,
  update: (id: number) => `/api/lectures/${id}`,
  delete: (id: number) => `/api/lectures/${id}`,
  enroll: (id: number) => `/api/lectures/${id}/enrollments`,
  cancelEnrollment: (id: number) => `/api/lectures/${id}/enrollments`,
  // 학생회가 다른 사람의 신청을 지웁니다. 마감 뒤에도 됩니다.
  removeEnrollment: (id: number, userId: number) =>
    `/api/lectures/${id}/enrollments/${userId}`,
  getEnrollments: (id: number) => `/api/lectures/${id}/enrollments`,
  decideEnrollment: (id: number, userId: number) =>
    `/api/lectures/${id}/enrollments/${userId}/decision`,
  updateApproval: (id: number) => `/api/lectures/${id}/approval`,
  getAttendances: (id: number) => `/api/lectures/${id}/attendances`,
  updateAttendances: (id: number) => `/api/lectures/${id}/attendances`,
  getMyEnrollments: () => "/api/lectures/enrollments/me",
  // 라이브 방송: 상태 조회, 시작(모드 변경), 종료, LiveKit 접속 토큰
  getLive: (id: number) => `/api/lectures/${id}/live`,
  startLive: (id: number) => `/api/lectures/${id}/live/start`,
  endLive: (id: number) => `/api/lectures/${id}/live/end`,
  issueLiveToken: (id: number) => `/api/lectures/${id}/live/token`,
  // 라이브 시청 신청: 신청, 취소, 신청자 목록(연사·학생회, 수강 확정자 포함)
  applyLive: (id: number) => `/api/lectures/${id}/live/applications`,
  cancelLiveApplication: (id: number) => `/api/lectures/${id}/live/applications`,
  getLiveApplicants: (id: number) => `/api/lectures/${id}/live/applications`,
  // 사설 강연: 수락 대기 목록, 수락, 거절(개설자·학생회)
  getPrivateRequests: (id: number) => `/api/lectures/${id}/requests`,
  acceptPrivateRequest: (id: number, userId: number) =>
    `/api/lectures/${id}/requests/${userId}/accept`,
  rejectPrivateRequest: (id: number, userId: number) =>
    `/api/lectures/${id}/requests/${userId}/reject`,
  // 사전질문: 전체(연사·학생회), 내 질문, 작성·수정·삭제
  getPreQuestions: (id: number) => `/api/lectures/${id}/pre-questions`,
  getMyPreQuestions: (id: number) => `/api/lectures/${id}/pre-questions/me`,
  createPreQuestion: (id: number) => `/api/lectures/${id}/pre-questions`,
  updatePreQuestion: (id: number, preQuestionId: number) =>
    `/api/lectures/${id}/pre-questions/${preQuestionId}`,
  deletePreQuestion: (id: number, preQuestionId: number) =>
    `/api/lectures/${id}/pre-questions/${preQuestionId}`,
  // 강연 자료: 업로드(multipart), 다운로드, 삭제
  uploadMaterial: (id: number) => `/api/lectures/${id}/materials`,
  downloadMaterial: (id: number, materialId: number) =>
    `/api/lectures/${id}/materials/${materialId}`,
  deleteMaterial: (id: number, materialId: number) =>
    `/api/lectures/${id}/materials/${materialId}`,
} as const;

// 학생회(ADMIN)가 Google·카카오 가입 신청을 조회하고 승인·거절합니다.
export const signupRequestUrl = {
  getAll: () => "/api/admin/signup-requests",
  decide: (userId: number) => `/api/admin/signup-requests/${userId}`,
} as const;

export const userUrl = {
  search: () => "/api/users",
} as const;

export const noticeUrl = {
  getAll: () => "/api/notices",
  getOne: (id: number) => `/api/notices/${id}`,
  create: () => "/api/notices",
  update: (id: number) => `/api/notices/${id}`,
  delete: (id: number) => `/api/notices/${id}`,
} as const;

export const notificationUrl = {
  subscribe: () => "/api/notifications/subscribe",
  // 웹 알림함: 목록(최신순), 안 읽은 개수, 하나 읽음, 모두 읽음
  getAll: () => "/api/notifications",
  getUnreadCount: () => "/api/notifications/unread-count",
  markRead: (id: number) => `/api/notifications/${id}/read`,
  markAllRead: () => "/api/notifications/read-all",
} as const;

// 백엔드 절대 URL (trailing slash 제거).
// dgStart는 window.location 전체 페이지 이동 + OAuth 302 흐름에서 Next rewrite가
// 동작하지 않으므로 예외적으로 절대 백엔드 URL을 사용합니다.
const BACKEND_BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_URL ?? "").replace(
  /\/+$/,
  "",
);

export const authUrls = {
  dgStart: (redirectUri: string) =>
    `${BACKEND_BASE_URL}/api/auth/dg/start?redirectUri=${encodeURIComponent(redirectUri)}`,
  dgCallback: (code: string, state: string) =>
    `/api/auth/dg/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
  // Google·카카오도 dgStart와 같은 이유로 시작 주소만 절대 URL을 씁니다.
  // provider는 "google" | "kakao"입니다.
  socialStart: (provider: string, redirectUri: string) =>
    `${BACKEND_BASE_URL}/api/auth/oauth/${provider}/start?redirectUri=${encodeURIComponent(redirectUri)}`,
  socialCallback: (provider: string, code: string, state: string) =>
    `/api/auth/oauth/${provider}/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`,
} as const;
