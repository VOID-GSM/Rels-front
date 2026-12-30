import Mic from "@/assets/svg/Mic";
import Camera from "@/assets/svg/Camera";
import ScreenShare from "@/assets/svg/ScreenShare";
import Fullscreen from "@/assets/svg/Fullscreen";
import Stop from "@/assets/svg/Stop";
import type { LiveReactionKey } from "@/constants/lecture";
import LiveReactionBar from "./LiveReactionBar";

interface LiveControlsProps {
  /** 전체 화면에서 영상 위에 얹을 때 어두운 버튼으로 그립니다. */
  overlay?: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  /** 보통 화면에서만 씁니다. 전체 화면의 이모티콘은 LiveOverlayFooter가 놓습니다. */
  onReact?: (key: LiveReactionKey) => void;
  /** 연사에게만 넘깁니다. 없으면 마이크·캠·화면 공유 버튼을 그리지 않습니다. */
  publisher?: {
    isMicOn: boolean;
    isCamOn: boolean;
    isScreenOn: boolean;
    onToggleMic: () => void;
    onToggleCam: () => void;
    onToggleScreen: () => void;
  };
  /** 연사·학생회에게만 넘깁니다. */
  onEnd?: () => void;
  isEnding?: boolean;
}

/** 방송 화면 아래 줄의 토글 버튼과 방송 종료 버튼. */
export default function LiveControls({
  overlay = false,
  isFullscreen,
  onToggleFullscreen,
  onReact,
  publisher,
  onEnd,
  isEnding = false,
}: LiveControlsProps) {
  // 전체 화면 버튼은 영상 위에 얹히는 어두운 반투명 사각 버튼이고, 조금 더 큽니다.
  const toggleClass = (active: boolean) =>
    `focusable flex cursor-pointer items-center justify-center rounded-lg transition-colors ${
      overlay
        ? `h-11 w-12 backdrop-blur-sm sm:w-16 ${
            active
              ? "bg-gray-700/70 text-white hover:bg-gray-600/80"
              : "bg-gray-800/70 text-gray-400 hover:text-white"
          }`
        : `h-9 w-12 ${
            active
              ? "bg-gray-100 text-gray-900 hover:bg-gray-200"
              : "bg-gray-100 text-gray-500 hover:bg-gray-200"
          }`
    }`;

  const tools = (
    <div className="flex items-center gap-2">
      {publisher && (
        <>
          <button
            type="button"
            aria-label={publisher.isMicOn ? "마이크 끄기" : "마이크 켜기"}
            aria-pressed={publisher.isMicOn}
            onClick={publisher.onToggleMic}
            className={toggleClass(publisher.isMicOn)}
          >
            <Mic off={!publisher.isMicOn} />
          </button>
          <button
            type="button"
            aria-label={publisher.isCamOn ? "캠 끄기" : "캠 켜기"}
            aria-pressed={publisher.isCamOn}
            onClick={publisher.onToggleCam}
            className={toggleClass(publisher.isCamOn)}
          >
            <Camera off={!publisher.isCamOn} />
          </button>
          <button
            type="button"
            aria-label={
              publisher.isScreenOn ? "화면 공유 끄기" : "화면 공유 켜기"
            }
            aria-pressed={publisher.isScreenOn}
            onClick={publisher.onToggleScreen}
            className={toggleClass(publisher.isScreenOn)}
          >
            <ScreenShare />
          </button>
        </>
      )}
      <button
        type="button"
        aria-label={isFullscreen ? "전체 화면 나가기" : "전체 화면"}
        onClick={onToggleFullscreen}
        className={toggleClass(true)}
      >
        <Fullscreen exit={isFullscreen} />
      </button>
    </div>
  );

  const endButton = onEnd && (
    <button
      type="button"
      onClick={onEnd}
      disabled={isEnding}
      className={`focusable flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-error font-bold text-white transition-[box-shadow,opacity] hover:shadow-e2 disabled:cursor-not-allowed disabled:opacity-55 ${
        overlay ? "h-11 px-3 text-sm sm:px-5" : "h-9 px-4 text-xs"
      }`}
    >
      <Stop />
      {isEnding ? "종료하는 중" : "방송 종료"}
    </button>
  );

  // 전체 화면에서는 오른쪽 아래에 모두 모으고, 보통 화면에서는 도구를 왼쪽·종료를 오른쪽에 둡니다.
  if (overlay) {
    return (
      <div className="flex items-center gap-2.5">
        {tools}
        {endButton}
      </div>
    );
  }

  const reactionBar = onReact && <LiveReactionBar onReact={onReact} />;

  // 연사는 버튼이 많아서 모바일에서 이모티콘을 아랫줄로 내립니다.
  if (publisher) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        {tools}
        {reactionBar && (
          <div className="order-last flex w-full justify-center sm:order-none sm:w-auto">
            {reactionBar}
          </div>
        )}
        {endButton}
      </div>
    );
  }

  // 시청자는 이모티콘을 왼쪽에, 나머지 버튼을 오른쪽에 둡니다.
  return (
    <div className="flex flex-wrap items-center gap-2">
      {reactionBar}
      <div className="ml-auto flex items-center gap-2">
        {tools}
        {endButton}
      </div>
    </div>
  );
}
