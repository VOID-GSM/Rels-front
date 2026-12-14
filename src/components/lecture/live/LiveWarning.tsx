import Warning from "@/assets/svg/Warning";

export const LIVE_CAPTURE_WARNING = "강연자의 동의 없는 캡처나 녹화를 금합니다.";

/** 캡처·녹화 금지 안내. 전체 화면에서는 영상 위에 글자만 얹습니다. */
export default function LiveWarning({ overlay = false }: { overlay?: boolean }) {
  if (overlay) {
    return (
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-error">
        <Warning />
        {LIVE_CAPTURE_WARNING}
      </p>
    );
  }

  return (
    <p className="flex items-center gap-1.5 rounded-xl bg-error-soft px-4 py-2.5 text-xs font-semibold text-error">
      <Warning />
      {LIVE_CAPTURE_WARNING}
    </p>
  );
}
