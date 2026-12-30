export const authQueryKeys = {
  all: ["auth"] as const,
  getUserInfo: () => [...authQueryKeys.all, "getUserInfo"] as const,
  postSignIn: () => [...authQueryKeys.all, "postSignIn"] as const,
};

export const lectureQueryKeys = {
  all: ["lectures"] as const,
  getAll: () => [...lectureQueryKeys.all, "list"] as const,
  getPending: () => [...lectureQueryKeys.all, "pending"] as const,
  getOne: (id: number) => [...lectureQueryKeys.all, id] as const,
  getEnrollments: (id: number) => [...lectureQueryKeys.all, id, "enrollments"] as const,
  getAttendances: (id: number) => [...lectureQueryKeys.all, id, "attendances"] as const,
  getMyEnrollments: () => [...lectureQueryKeys.all, "enrollments", "me"] as const,
  getLive: (id: number) => [...lectureQueryKeys.all, id, "live"] as const,
  // getLive 아래에 둬서 라이브 상태를 무효화하면 신청자 목록도 같이 새로 받습니다.
  getLiveApplicants: (id: number) =>
    [...lectureQueryKeys.all, id, "live", "applications"] as const,
  getPrivateRequests: (id: number) =>
    [...lectureQueryKeys.all, id, "privateRequests"] as const,
  getPreQuestions: (id: number) => [...lectureQueryKeys.all, id, "preQuestions"] as const,
  getMyPreQuestions: (id: number) => [...lectureQueryKeys.all, id, "preQuestions", "me"] as const,
};

export const signupRequestQueryKeys = {
  all: ["signupRequests"] as const,
  getAll: (status: string) => [...signupRequestQueryKeys.all, "list", status] as const,
};

export const userQueryKeys = {
  all: ["users"] as const,
  search: (keyword: string) => [...userQueryKeys.all, "search", keyword] as const,
};

export const notificationQueryKeys = {
  all: ["notification"] as const,
  // 로그아웃해도 캐시가 남아서, 계정을 바꿨을 때 앞사람 알림이 보이지 않게 사용자별로 나눕니다.
  getList: (userId?: number) =>
    [...notificationQueryKeys.all, "list", userId] as const,
  getUnreadCount: (userId?: number) =>
    [...notificationQueryKeys.all, "unreadCount", userId] as const,
};

export const noticeQueryKeys = {
  all: ["notices"] as const,
  getAll: () => [...noticeQueryKeys.all, "list"] as const,
  getOne: (id: number) => [...noticeQueryKeys.all, id] as const,
};
