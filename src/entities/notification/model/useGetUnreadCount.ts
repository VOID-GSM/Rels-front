import { useQuery } from "@tanstack/react-query";
import { notificationQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { notificationUrl } from "@/shared/api/apiUrls";
import useAuthStore from "@/stores/authStore";
import type { UnreadCountResponse } from "./types";

/** 새 알림을 알아채려고 이 간격으로 다시 묻습니다. 탭이 가려져 있으면 쉽니다. */
export const NOTIFICATION_POLL_MS = 30000;

const getUnreadCount = async (): Promise<number> => {
  const res = await get<UnreadCountResponse>(notificationUrl.getUnreadCount());
  return res.count;
};

/** 안 읽은 알림 개수. 유저 정보를 받기 전에는 묻지 않습니다. */
export const useGetUnreadCount = () => {
  const userId = useAuthStore((s) => s.user?.userId);

  return useQuery({
    queryKey: notificationQueryKeys.getUnreadCount(userId),
    queryFn: getUnreadCount,
    enabled: userId !== undefined,
    staleTime: 0,
    refetchInterval: NOTIFICATION_POLL_MS,
    retry: false,
  });
};
