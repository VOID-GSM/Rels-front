import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { notificationQueryKeys } from "@/shared/api/queryKeys";
import { patch } from "@/shared/api";
import { notificationUrl } from "@/shared/api/apiUrls";
import useAuthStore from "@/stores/authStore";
import type { InboxNotificationPage } from "./types";

/** 서버 응답을 기다리지 않고 목록과 헤더 숫자를 먼저 읽음으로 바꿉니다. */
const applyRead = async (
  queryClient: QueryClient,
  userId: number | undefined,
  /** 없으면 모두 읽음 */
  notificationId?: number,
) => {
  // 먼저 나간 조회가 늦게 도착해 읽음 표시를 되돌리지 않게 합니다.
  await queryClient.cancelQueries({ queryKey: notificationQueryKeys.all });

  queryClient.setQueryData<InfiniteData<InboxNotificationPage, number>>(
    notificationQueryKeys.getList(userId),
    (prev) =>
      prev && {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          content: page.content.map((notification) =>
            notificationId === undefined || notification.id === notificationId
              ? { ...notification, read: true }
              : notification,
          ),
        })),
      },
  );
  queryClient.setQueryData<number>(
    notificationQueryKeys.getUnreadCount(userId),
    (prev) =>
      // 아직 개수를 모르면 만들어 내지 않습니다.
      prev === undefined
        ? undefined
        : notificationId === undefined
          ? 0
          : Math.max(0, prev - 1),
  );
};

/** 알림 하나를 읽음으로 바꿉니다. 이미 읽은 알림에는 부르지 않습니다. */
export const useReadNotification = () => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.userId);

  return useMutation({
    mutationFn: (notificationId: number) =>
      patch<void>(notificationUrl.markRead(notificationId)),
    onMutate: (notificationId) =>
      applyRead(queryClient, userId, notificationId),
    // 성공해도 실패해도 서버 값으로 다시 맞춥니다.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all }),
  });
};

interface UseReadAllNotificationsOptions {
  onError?: (error: Error) => void;
}

export const useReadAllNotifications = (
  options?: UseReadAllNotificationsOptions,
) => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.userId);

  return useMutation({
    mutationFn: () => patch<void>(notificationUrl.markAllRead()),
    onMutate: () => applyRead(queryClient, userId),
    onError: (error: Error) => options?.onError?.(error),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: notificationQueryKeys.all }),
  });
};
