import { useInfiniteQuery } from "@tanstack/react-query";
import { notificationQueryKeys } from "@/shared/api/queryKeys";
import { get } from "@/shared/api";
import { notificationUrl } from "@/shared/api/apiUrls";
import useAuthStore from "@/stores/authStore";
import type { InboxNotification, InboxNotificationPage } from "./types";
import { NOTIFICATION_POLL_MS } from "./useGetUnreadCount";

const PAGE_SIZE = 20;

const getNotifications = (page: number): Promise<InboxNotificationPage> => {
  return get<InboxNotificationPage>(notificationUrl.getAll(), {
    params: { page, size: PAGE_SIZE },
  });
};

/** 내 알림을 최신순으로 이어서 불러옵니다. */
export const useGetNotifications = () => {
  const userId = useAuthStore((s) => s.user?.userId);

  return useInfiniteQuery({
    queryKey: notificationQueryKeys.getList(userId),
    queryFn: ({ pageParam }) => getNotifications(pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    // 다음 페이지를 받기 전에 새 알림이 오면 한 칸씩 밀려 같은 알림이 두 번 올 수 있습니다.
    select: (data): InboxNotification[] => [
      ...new Map(
        data.pages
          .flatMap((page) => page.content)
          .map((notification) => [notification.id, notification]),
      ).values(),
    ],
    enabled: userId !== undefined,
    staleTime: 0,
    // 목록을 열어 둔 사이 온 알림도 헤더 숫자와 같은 간격으로 나타나게 합니다.
    refetchInterval: NOTIFICATION_POLL_MS,
  });
};
