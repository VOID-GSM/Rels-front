import { LIVE_REACTIONS, type LiveReactionKey } from "@/constants/lecture";

interface LiveReactionBarProps {
  /** 전체 화면에서 영상 위에 얹을 때 어두운 버튼으로 그립니다. */
  overlay?: boolean;
  onReact: (key: LiveReactionKey) => void;
}

/** 라이브에 보낼 이모티콘 버튼 줄. */
export default function LiveReactionBar({
  overlay = false,
  onReact,
}: LiveReactionBarProps) {
  return (
    <div role="group" aria-label="이모티콘 반응" className="flex items-center gap-1">
      {LIVE_REACTIONS.map(({ key, emoji, label }) => (
        <button
          key={key}
          type="button"
          aria-label={label}
          onClick={() => onReact(key)}
          className={`focusable flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-lg transition-[background-color,scale] active:scale-90 ${
            overlay
              ? "bg-gray-800/70 backdrop-blur-sm hover:bg-gray-600/80"
              : "bg-gray-100 hover:bg-gray-200"
          }`}
        >
          <span aria-hidden>{emoji}</span>
        </button>
      ))}
    </div>
  );
}
