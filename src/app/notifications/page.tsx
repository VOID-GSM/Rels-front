"use client";

import { toast } from "sonner";
import Button from "@/components/common/Button";
import Spinner from "@/components/common/Spinner";
import PageShell from "@/components/layout/PageShell";
import PageHeader from "@/components/layout/PageHeader";
import NotificationItem from "@/components/notification/NotificationItem";
import {
  useGetNotifications,
  useGetUnreadCount,
  useReadAllNotifications,
  useReadNotification,
} from "@/entities/notification";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";

const MESSAGE_BOX_CLASS =
  "flex flex-col items-center gap-4 rounded-2xl bg-surface px-6 py-20 text-center text-sm text-gray-500 shadow-e1";

/** 내 알림함. 공지사항은 /notification에 따로 있습니다. */
export default function NotificationsPage() {
  const {
    data: notifications,
    isPending,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useGetNotifications();
  const { data: unreadCount = 0 } = useGetUnreadCount();
  const { mutate: readNotification } = useReadNotification();
  const { mutate: readAll, isPending: isReadingAll } = useReadAllNotifications({
    onError: (error) =>
      toast.error(getApiErrorMessage(error, { preferServerMessage: true })),
  });

  const renderList = () => {
    if (isPending) return <Spinner className="py-20" />;
    // 한 번이라도 받았으면 다시 받기에 실패해도 보던 목록을 그대로 둡니다.
    if (!notifications) {
      return (
        <div className={MESSAGE_BOX_CLASS}>
          <p>알림을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
          <Button
            onClick={() => void refetch()}
            disabled={isRefetching}
            className="px-5 py-2.5 text-sm"
          >
            {isRefetching ? "불러오는 중" : "다시 시도"}
          </Button>
        </div>
      );
    }
    if (notifications.length === 0) {
      return <p className={MESSAGE_BOX_CLASS}>아직 받은 알림이 없습니다.</p>;
    }

    return (
      <>
        <ul className="flex flex-col gap-2.5">
          {notifications.map((notification) => (
            <li key={notification.id}>
              <NotificationItem
                notification={notification}
                onRead={readNotification}
              />
            </li>
          ))}
        </ul>
        {hasNextPage && (
          <div className="mt-6 flex flex-col items-center gap-2.5">
            {isFetchNextPageError && (
              <p className="text-sm text-error">
                알림을 더 불러오지 못했습니다.
              </p>
            )}
            <button
              type="button"
              onClick={() => void fetchNextPage()}
              disabled={isFetchingNextPage}
              className="focusable cursor-pointer rounded-xl bg-surface px-6 py-2.5 text-sm font-semibold text-gray-700 shadow-e1 transition-shadow hover:shadow-e2 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {isFetchingNextPage ? "불러오는 중" : "더 보기"}
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <PageShell size="narrow">
      <PageHeader
        className="pb-8"
        title="알림"
        description="강연 신청과 개설 소식을 모아 둡니다. 90일이 지난 알림은 자동으로 지워집니다."
        actions={
          !!notifications?.length && (
            <button
              type="button"
              onClick={() => readAll()}
              disabled={unreadCount === 0 || isReadingAll}
              className="focusable cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
            >
              모두 읽음
            </button>
          )
        }
      />
      {renderList()}
    </PageShell>
  );
}
