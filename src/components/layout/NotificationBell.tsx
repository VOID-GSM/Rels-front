"use client";

import Link from "next/link";
import Notification from "@/assets/svg/Notification";
import { useGetUnreadCount } from "@/entities/notification";

const MAX_BADGE_COUNT = 99;

/** 헤더의 알림 버튼. 안 읽은 알림이 있으면 개수를 답니다. */
export default function NotificationBell({ isCurrent }: { isCurrent: boolean }) {
  const { data: unreadCount = 0 } = useGetUnreadCount();

  return (
    <Link
      href="/notifications"
      aria-label={
        unreadCount > 0 ? `알림, 안 읽은 알림 ${unreadCount}개` : "알림"
      }
      aria-current={isCurrent ? "page" : undefined}
      className={`focusable relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors [&>svg]:h-5 [&>svg]:w-5 hover:bg-gray-100 hover:text-gray-900 ${
        isCurrent ? "text-gray-900" : "text-gray-600"
      }`}
    >
      <Notification />
      {unreadCount > 0 && (
        <span
          aria-hidden
          className="tnum absolute left-1/2 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white"
        >
          {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
        </span>
      )}
    </Link>
  );
}
