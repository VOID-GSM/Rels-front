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
};

export const noticeQueryKeys = {
  all: ["notices"] as const,
  getAll: () => [...noticeQueryKeys.all, "list"] as const,
  getOne: (id: number) => [...noticeQueryKeys.all, id] as const,
};
