import Link from "next/link";
import type { InboxNotification } from "@/entities/notification";
import { formatServerDateTime } from "@/shared/lib/serverDateTime";

/** 알림을 눌렀을 때 갈 곳. 갈 곳이 없으면 null이고, 누르면 읽음 처리만 합니다. */
const getNotificationHref = ({
  type,
  lectureId,
}: InboxNotification): string | null => {
  // 여러 강연을 묶어 알리는 안내라 강연 하나로 갈 수 없습니다.
  if (type === "APPROVAL_REMINDER") return "/lectures/pending";
  return lectureId === null ? null : `/lectures/${lectureId}`;
};

interface NotificationItemProps {
  notification: InboxNotification;
  /** 안 읽은 알림을 눌렀을 때만 부릅니다. */
  onRead: (notificationId: number) => void;
}

export default function NotificationItem({
  notification,
  onRead,
}: NotificationItemProps) {
  const { id, title, message, read, createdAt } = notification;
  const href = getNotificationHref(notification);
  const handleClick = () => {
    if (!read) onRead(id);
  };

  const className = `focusable flex w-full gap-3 rounded-2xl p-5 text-left transition-shadow md:px-7 ${
    read ? "bg-surface/60 shadow-e1" : "bg-surface shadow-e2"
  } ${href || !read ? "cursor-pointer hover:shadow-e3" : "cursor-default"}`;

  const content = (
    <>
      {/* 읽은 알림도 자리를 남겨서 제목 시작 위치가 어긋나지 않게 합니다. */}
      <span
        aria-hidden
        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${read ? "" : "bg-main"}`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <span
            className={`text-sm ${
              read ? "font-medium text-gray-600" : "font-bold text-gray-900"
            }`}
          >
            {!read && <span className="sr-only">안 읽음: </span>}
            {title}
          </span>
          <time className="tnum shrink-0 text-xs text-gray-500">
            {formatServerDateTime(createdAt)}
          </time>
        </span>
        <span
          className={`break-words text-sm leading-relaxed ${
            read ? "text-gray-500" : "text-gray-700"
          }`}
        >
          {message}
        </span>
      </span>
    </>
  );

  return href ? (
    <Link href={href} onClick={handleClick} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={handleClick} className={className}>
      {content}
    </button>
  );
}
