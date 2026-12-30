import { useCallback, useEffect, useRef, useState } from "react";
import { RoomEvent, type Participant, type Room } from "livekit-client";
import {
  LIVE_REACTION_DURATION_MS,
  LIVE_REACTION_INTERVAL_MS,
  LIVE_REACTION_MAX_VISIBLE,
  LIVE_REACTIONS,
  type LiveReactionKey,
} from "@/constants/lecture";

/** 같은 방의 다른 데이터 메시지와 섞이지 않게 붙이는 이름입니다. */
const REACTION_TOPIC = "reaction";

export interface LiveReaction {
  id: number;
  emoji: string;
  /** 떠오르는 가로 위치. 레이어 너비를 0~1로 본 값입니다. */
  offset: number;
}

/**
 * 라이브 이모티콘 반응을 LiveKit 데이터 메시지로 주고받습니다. 서버에는 저장하지 않습니다.
 * 내가 보낸 메시지는 나에게 돌아오지 않아서, 전송에 성공하면 직접 띄웁니다.
 */
export const useLiveReactions = (room: Room | null) => {
  const [reactions, setReactions] = useState<LiveReaction[]>([]);
  const nextIdRef = useRef(0);
  const lastSentAtRef = useRef(0);
  const timersRef = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const show = useCallback((key: string) => {
    // 다른 참가자가 보낸 값이라, 아는 반응이 아니면 무시합니다.
    const emoji = LIVE_REACTIONS.find((item) => item.key === key)?.emoji;
    if (!emoji || timersRef.current.size >= LIVE_REACTION_MAX_VISIBLE) return;

    const id = nextIdRef.current++;
    const offset = Math.random();
    setReactions((prev) => [...prev, { id, emoji, offset }]);

    // 동작 줄이기 설정에서는 애니메이션이 없으므로 끝남 이벤트 대신 시간으로 지웁니다.
    const timer = setTimeout(() => {
      timersRef.current.delete(timer);
      setReactions((prev) => prev.filter((reaction) => reaction.id !== id));
    }, LIVE_REACTION_DURATION_MS);
    timersRef.current.add(timer);
  }, []);

  useEffect(() => {
    if (!room) return;
    const handleData = (
      payload: Uint8Array,
      _participant?: Participant,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic === REACTION_TOPIC) show(new TextDecoder().decode(payload));
    };
    room.on(RoomEvent.DataReceived, handleData);
    return () => {
      room.off(RoomEvent.DataReceived, handleData);
    };
  }, [room, show]);

  const sendReaction = useCallback(
    async (key: LiveReactionKey) => {
      if (!room) return;
      const now = Date.now();
      if (now - lastSentAtRef.current < LIVE_REACTION_INTERVAL_MS) return;
      lastSentAtRef.current = now;

      try {
        await room.localParticipant.publishData(new TextEncoder().encode(key), {
          reliable: true,
          topic: REACTION_TOPIC,
        });
      } catch {
        // 못 보낸 반응은 띄우지 않습니다. 가벼운 기능이라 따로 알리지는 않습니다.
        return;
      }
      show(key);
    },
    [room, show],
  );

  return { reactions, sendReaction };
};
