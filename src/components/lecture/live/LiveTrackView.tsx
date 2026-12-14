"use client";

import { useEffect, useRef } from "react";
import type { Track } from "livekit-client";

interface LiveTrackViewProps {
  track: Track;
  className?: string;
}

/** LiveKit 트랙 하나를 video(영상)나 audio(소리) 요소에 붙입니다. */
export default function LiveTrackView({ track, className }: LiveTrackViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isAudio = track.kind === "audio";

  useEffect(() => {
    const element = isAudio ? audioRef.current : videoRef.current;
    if (!element) return;
    track.attach(element);
    return () => {
      track.detach(element);
    };
  }, [track, isAudio]);

  if (isAudio) return <audio ref={audioRef} autoPlay />;

  return (
    <video ref={videoRef} autoPlay playsInline muted className={className} />
  );
}
