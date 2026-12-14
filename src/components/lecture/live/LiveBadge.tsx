/** 방송 중임을 알리는 빨간 배지. 전체 화면에서는 lg로 조금 크게 씁니다. */
export default function LiveBadge({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-error font-bold text-white ${
        size === "lg" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]"
      }`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />
      LIVE
    </span>
  );
}
