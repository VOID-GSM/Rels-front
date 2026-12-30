import type { LiveReaction } from "@/entities/lecture";

interface LiveReactionLayerProps {
  reactions: LiveReaction[];
  isFullscreen: boolean;
}

/**
 * 영상 위로 떠오르는 이모티콘. 오른쪽 아래 캠과 전체 화면의 버튼 줄을 피해
 * 왼쪽 가장자리에서만 띄우고, 클릭을 가로채지 않습니다.
 */
export default function LiveReactionLayer({
  reactions,
  isFullscreen,
}: LiveReactionLayerProps) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute w-[18%] max-w-[180px] ${
        isFullscreen
          ? "bottom-36 left-8 top-24 md:bottom-28"
          : "bottom-10 left-4 top-12"
      }`}
    >
      {reactions.map(({ id, emoji, offset }) => (
        // 높이를 꽉 채운 줄을 통째로 올려야 영상 크기에 맞춰 떠오릅니다.
        <span
          key={id}
          className="animate-reaction absolute inset-y-0 flex items-end text-2xl leading-none md:text-4xl"
          style={{ left: `${offset * 80}%` }}
        >
          {emoji}
        </span>
      ))}
    </div>
  );
}
