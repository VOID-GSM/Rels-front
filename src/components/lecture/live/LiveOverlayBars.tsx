import type { ComponentProps } from "react";
import LiveBadge from "./LiveBadge";
import LiveControls from "./LiveControls";
import LiveReactionBar from "./LiveReactionBar";
import LiveWarning from "./LiveWarning";

interface LiveOverlayHeaderProps {
  isLive: boolean;
  title: string;
  /** "김가영 · 3210" */
  speakerText: string;
  viewerCount: number;
  elapsedText: string;
  /** 종료 10분 전 안내. 있으면 제목 줄 아래에 띄웁니다. */
  endingSoonText?: string;
}

/** 전체 화면 위쪽 정보 줄: LIVE · 제목 · 연사 / 시청 N명 · 경과 시간 */
export function LiveOverlayHeader({
  isLive,
  title,
  speakerText,
  viewerCount,
  elapsedText,
  endingSoonText,
}: LiveOverlayHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {isLive && <LiveBadge size="lg" />}
          <p className="truncate text-[17px] font-bold text-white">{title}</p>
          <p className="shrink-0 text-[13px] text-gray-300">{speakerText}</p>
        </div>
        {endingSoonText && (
          <p className="w-fit rounded-full bg-main px-3 py-1 text-xs font-semibold text-gray-900">
            {endingSoonText}
          </p>
        )}
      </div>
      {isLive && (
        <p className="tnum shrink-0 pt-1 text-[13px] text-gray-200">
          시청 {viewerCount}명 ·{" "}
          <span className="font-semibold text-main">{elapsedText}</span>
        </p>
      )}
    </div>
  );
}

interface LiveOverlayFooterProps
  extends Omit<ComponentProps<typeof LiveControls>, "overlay" | "isFullscreen"> {
  /** 큰 영상 이름 (예: "공유 중인 화면"). 영상이 없으면 넘기지 않습니다. */
  mainLabel?: string;
}

/** 전체 화면 아래쪽 줄: 영상 이름과 캡처 금지 경고 / 컨트롤 버튼 */
export function LiveOverlayFooter({
  mainLabel,
  onReact,
  ...controls
}: LiveOverlayFooterProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 md:flex-nowrap">
      <div className="flex flex-col gap-1">
        {mainLabel && <span className="text-xs text-gray-400">{mainLabel}</span>}
        <LiveWarning overlay />
      </div>
      {onReact && (
        // 모바일에서는 버튼 줄이 좁아서 이모티콘을 윗줄로 올립니다.
        <div className="order-first flex w-full justify-center md:order-none md:w-auto">
          <LiveReactionBar overlay onReact={onReact} />
        </div>
      )}
      <LiveControls overlay isFullscreen {...controls} />
    </div>
  );
}
