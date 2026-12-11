import type { ReactNode } from "react";
import type { Track } from "livekit-client";
import Person from "@/assets/svg/Person";
import LiveBadge from "./LiveBadge";
import LiveTrackView from "./LiveTrackView";

interface LiveStageProps {
  isFullscreen: boolean;
  /** 방송 중이면 왼쪽 위에 LIVE 배지를 답니다. 전체 화면에서는 header가 대신합니다. */
  isLive: boolean;
  /** 크게 보여 줄 영상. 화면 공유가 있으면 화면 공유, 없으면 캠입니다. */
  main: Track | null;
  /** 큰 영상 왼쪽 아래에 적는 이름 (예: "공유 중인 화면") */
  mainLabel?: string;
  /** 화면 공유와 캠을 함께 보낼 때 오른쪽 아래에 작게 띄우는 캠 */
  pip: Track | null;
  /** 캠 자리를 띄울지. 캠이 잠깐 꺼져 있어도 BOTH 모드면 빈 자리를 보여 줍니다. */
  showPip: boolean;
  /** 영상이 없을 때 가운데에 띄울 안내와 버튼 */
  center?: ReactNode;
  /** 오른쪽 위 (소리 켜기 버튼 자리) */
  topRight?: ReactNode;
  /** 전체 화면 위쪽 정보 줄 */
  header?: ReactNode;
  /** 전체 화면 아래쪽 경고·버튼 줄 */
  footer?: ReactNode;
}

/**
 * 방송 영상 영역. 보통 화면에서는 어두운 틀 안에 16:9로, 전체 화면에서는 화면을 꽉 채우고
 * 위아래에 정보 줄과 버튼 줄을 그라데이션 위에 얹습니다.
 */
export default function LiveStage({
  isFullscreen,
  isLive,
  main,
  mainLabel,
  pip,
  showPip,
  center,
  topRight,
  header,
  footer,
}: LiveStageProps) {
  const pipBox = showPip && (
    <div
      className={`absolute right-4 overflow-hidden rounded-xl bg-gray-600 shadow-e3 ${
        isFullscreen ? "bottom-20 w-[22%] max-w-[320px]" : "bottom-4 w-[22%]"
      } aspect-[4/3]`}
    >
      {pip ? (
        <LiveTrackView track={pip} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-gray-300">
          <Person width={28} height={28} />
        </div>
      )}
      <span className="absolute bottom-2 left-2.5 text-[10px] font-medium text-gray-200">
        캠
      </span>
    </div>
  );

  return (
    <div
      className={
        isFullscreen
          ? "relative h-full w-full bg-gray-900"
          : "rounded-3xl bg-gray-800 p-3 shadow-e2"
      }
    >
      <div
        className={`relative overflow-hidden bg-gray-900 ${
          isFullscreen ? "h-full w-full" : "aspect-video w-full rounded-2xl"
        }`}
      >
        {main && (
          <LiveTrackView
            track={main}
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}

        {center && (
          <div className="absolute inset-0 flex items-center justify-center p-6">
            {center}
          </div>
        )}

        {isLive && !isFullscreen && (
          <div className="absolute top-4 left-4">
            <LiveBadge />
          </div>
        )}

        {topRight && (
          <div
            className={`absolute right-4 ${isFullscreen ? "top-16" : "top-4"}`}
          >
            {topRight}
          </div>
        )}

        {main && mainLabel && !isFullscreen && (
          <span className="absolute bottom-4 left-4 text-[11px] font-medium text-gray-300">
            {mainLabel}
          </span>
        )}

        {pipBox}

        {isFullscreen && header && (
          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-gray-900/90 to-transparent px-6 pt-4 pb-10">
            {header}
          </div>
        )}

        {isFullscreen && footer && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900/90 to-transparent px-6 pt-10 pb-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
