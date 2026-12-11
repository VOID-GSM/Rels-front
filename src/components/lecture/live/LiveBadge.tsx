/** 방송 중임을 알리는 빨간 배지. */
export default function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-error px-2 py-0.5 text-[11px] font-bold text-white">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />
      LIVE
    </span>
  );
}
