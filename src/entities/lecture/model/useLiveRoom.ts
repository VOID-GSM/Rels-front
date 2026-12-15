import { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  DisconnectReason,
  Room,
  RoomEvent,
  Track,
  type Participant,
} from "livekit-client";
import { post } from "@/shared/api";
import { lectureUrl } from "@/shared/api/apiUrls";
import type { LiveTokenType } from "./types";

/**
 * idle: 아직 들어가지 않음 / connecting: 들어가는 중 / connected: 접속 중
 * reconnecting: 끊겨서 새 토큰으로 다시 들어가는 중
 * duplicate: 같은 계정이 다른 곳에서 들어와 이쪽이 끊김
 * ended: 방송이 끝나 방이 닫힘 / forbidden: 볼 권한이 없음 / error: 다시 들어가지 못함
 */
export type LiveConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "duplicate"
  | "ended"
  | "forbidden"
  | "error";

export interface LiveRoomTracks {
  screen: Track | null;
  camera: Track | null;
  audio: Track[];
}

/** 자동 재접속은 이만큼만 해 보고, 그래도 안 되면 사용자가 다시 누르게 둡니다. */
const MAX_RECONNECT_ATTEMPTS = 3;
const RECONNECT_DELAY_MS = 2000;

// 토큰은 유효 시간이 10분이라 캐시하지 않고, 들어갈 때마다 새로 받습니다.
const issueLiveToken = (lectureId: number) =>
  post<LiveTokenType>(lectureUrl.issueLiveToken(lectureId));

const EMPTY_TRACKS: LiveRoomTracks = { screen: null, camera: null, audio: [] };

const collectTracks = (room: Room): LiveRoomTracks => {
  const participants: Participant[] = [
    room.localParticipant,
    ...room.remoteParticipants.values(),
  ];
  const tracks: LiveRoomTracks = { screen: null, camera: null, audio: [] };

  for (const participant of participants) {
    for (const publication of participant.trackPublications.values()) {
      const track = publication.track;
      if (!track || publication.isMuted) continue;
      if (track.source === Track.Source.ScreenShare) tracks.screen ??= track;
      else if (track.source === Track.Source.Camera) tracks.camera ??= track;
      // 내 마이크 소리를 내가 다시 들으면 울리므로 남의 소리만 모읍니다.
      else if (track.kind === Track.Kind.Audio && !participant.isLocal) {
        tracks.audio.push(track);
      }
    }
  }
  return tracks;
};

/** 송출 권한이 없는 사람만 셉니다. 연사(송출자)는 시청자 수에 넣지 않습니다. */
const countViewers = (room: Room) => {
  const participants: Participant[] = [
    room.localParticipant,
    ...room.remoteParticipants.values(),
  ];
  return participants.filter((p) => !p.permissions?.canPublish).length;
};

interface UseLiveRoomOptions {
  /** true인 동안 방에 들어가 있습니다. 방송이 꺼지면 false로 바꿔 나옵니다. */
  enabled: boolean;
  /**
   * 접속이 끝난 직후 부릅니다. 연사는 여기서 미리 만든 트랙을 송출합니다.
   * 실패 안내와 트랙 정리는 이 함수가 맡습니다. 던진 에러는 무시하고 화면만 갱신합니다.
   */
  onConnected?: (room: Room, info: LiveTokenType) => void | Promise<void>;
}

/**
 * LiveKit 방에 들어가 화면 공유·캠·소리 트랙과 시청자 수를 알려 줍니다.
 * 영상은 브라우저와 LiveKit이 직접 주고받고, 백엔드는 토큰만 줍니다.
 */
export const useLiveRoom = (
  lectureId: number,
  { enabled, onConnected }: UseLiveRoomOptions,
) => {
  const [state, setState] = useState<LiveConnectionState>("idle");
  const [room, setRoom] = useState<Room | null>(null);
  const [canPublish, setCanPublish] = useState(false);
  const [tracks, setTracks] = useState<LiveRoomTracks>(EMPTY_TRACKS);
  const [viewerCount, setViewerCount] = useState(0);
  const [canPlaybackAudio, setCanPlaybackAudio] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const roomRef = useRef<Room | null>(null);
  // 접속 시도 번호. leave()나 새 connect()가 올리면, 그 전에 시작한 connect()는 await가 끝난 뒤
  // 자기 번호가 최신이 아님을 보고 멈춥니다(페이지를 떠난 뒤 늦게 접속하거나 두 번 접속하지 않게).
  const sessionRef = useRef(0);
  const attemptRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onConnectedRef = useRef(onConnected);
  useEffect(() => {
    onConnectedRef.current = onConnected;
  }, [onConnected]);
  // 재접속 예약 안에서 최신 connect를 부르기 위한 자리입니다.
  const connectRef = useRef<() => Promise<void>>(async () => {});

  const leave = useCallback(() => {
    sessionRef.current += 1;
    if (timerRef.current) clearTimeout(timerRef.current);
    const current = roomRef.current;
    roomRef.current = null;
    current?.removeAllListeners();
    current?.disconnect();
    setRoom(null);
    setTracks(EMPTY_TRACKS);
    setViewerCount(0);
  }, []);

  // 방송이 켜지면 지난 안내(끝남·중복 접속 등)를 지우고 연결 중으로 둡니다.
  // effect 안에서 setState를 부르지 않도록 렌더 중에 이전 값과 비교합니다.
  const [prevEnabled, setPrevEnabled] = useState(enabled);
  if (enabled !== prevEnabled) {
    setPrevEnabled(enabled);
    if (enabled) {
      setState("connecting");
      setErrorMessage(null);
    }
  }

  // 첫 await 전에는 state를 건드리지 않습니다. 상태 전환은 부르는 쪽이 정합니다.
  const connect = useCallback(async () => {
    const session = ++sessionRef.current;
    const isStale = () => session !== sessionRef.current;

    let info: LiveTokenType;
    try {
      info = await issueLiveToken(lectureId);
    } catch (error) {
      if (isStale()) return;
      const status = axios.isAxiosError(error)
        ? error.response?.status
        : undefined;
      // 403은 수강 확정 학생·학생회가 아닌 경우, 409는 그사이 방송이 꺼진 경우입니다.
      if (status === 403) setState("forbidden");
      else if (status === 409) setState("ended");
      else {
        setState("error");
        setErrorMessage("방송에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
      return;
    }
    if (isStale()) return;

    // 탭을 닫거나 새로고침하면 바로 방에서 나갑니다. LiveKit은 연결된 시간만큼 차감돼서
    // SDK 기본값에 기대지 않고 적어 둡니다.
    const next = new Room({
      adaptiveStream: true,
      dynacast: true,
      disconnectOnPageLeave: true,
    });
    roomRef.current = next;

    const refresh = () => {
      if (roomRef.current !== next) return;
      setTracks(collectTracks(next));
      setViewerCount(countViewers(next));
    };

    next
      .on(RoomEvent.TrackSubscribed, refresh)
      .on(RoomEvent.TrackUnsubscribed, refresh)
      .on(RoomEvent.TrackMuted, refresh)
      .on(RoomEvent.TrackUnmuted, refresh)
      .on(RoomEvent.LocalTrackPublished, refresh)
      .on(RoomEvent.LocalTrackUnpublished, refresh)
      .on(RoomEvent.ParticipantConnected, refresh)
      .on(RoomEvent.ParticipantDisconnected, refresh)
      .on(RoomEvent.ParticipantPermissionsChanged, refresh)
      .on(RoomEvent.AudioPlaybackStatusChanged, () =>
        setCanPlaybackAudio(next.canPlaybackAudio),
      )
      .on(RoomEvent.Disconnected, (reason?: DisconnectReason) => {
        if (roomRef.current !== next) return;
        roomRef.current = null;
        setRoom(null);
        setTracks(EMPTY_TRACKS);

        if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
          setState("duplicate");
          return;
        }
        if (reason === DisconnectReason.ROOM_DELETED) {
          setState("ended");
          return;
        }
        if (attemptRef.current >= MAX_RECONNECT_ATTEMPTS) {
          setState("error");
          setErrorMessage("연결이 끊겼어요. 다시 연결해 주세요.");
          return;
        }
        // 토큰은 10분짜리라 다시 들어갈 때는 항상 새로 받습니다.
        attemptRef.current += 1;
        setState("reconnecting");
        timerRef.current = setTimeout(
          () => void connectRef.current(),
          RECONNECT_DELAY_MS,
        );
      });

    try {
      await next.connect(info.url, info.token);
    } catch {
      if (isStale() || roomRef.current !== next) return;
      roomRef.current = null;
      setState("error");
      setErrorMessage("방송에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
      return;
    }
    if (isStale() || roomRef.current !== next) {
      next.removeAllListeners();
      next.disconnect();
      return;
    }

    attemptRef.current = 0;
    setErrorMessage(null);
    setRoom(next);
    setCanPublish(info.canPublish);
    setCanPlaybackAudio(next.canPlaybackAudio);
    try {
      await onConnectedRef.current?.(next, info);
    } catch {
      // 송출 실패 안내와 남은 트랙 정리는 onConnected를 넘긴 쪽이 맡습니다.
      // 여기서는 처리되지 않은 에러로 남지 않게만 받습니다.
    } finally {
      refresh();
    }
    // 연사의 트랙을 모두 올린 뒤에 connected로 바꿉니다. 먼저 바꾸면 화면 공유만 올라간
    // 순간의 송출 방식(SCREEN)이 잡혀, 송출 방식 변경 요청이 시작 직후 두 번 더 나갑니다.
    if (isStale() || roomRef.current !== next) return;
    setState("connected");
  }, [lectureId]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  // 꺼질 때는 직전 실행의 정리 단계(leave)가 방에서 나옵니다.
  useEffect(() => {
    if (!enabled) return;
    attemptRef.current = 0;
    // 바로 위 effect가 최신 connect를 담아 둡니다. connect는 첫 await 뒤에만 state를 바꿉니다.
    void connectRef.current();
    return leave;
  }, [enabled, lectureId, leave]);

  /** 끊긴 뒤 사용자가 다시 누를 때. 새 토큰으로 처음부터 들어갑니다. */
  const reconnect = useCallback(() => {
    leave();
    attemptRef.current = 0;
    setState("connecting");
    setErrorMessage(null);
    void connect();
  }, [connect, leave]);

  /** 브라우저가 자동 재생을 막았을 때 사용자가 눌러 소리를 켭니다. */
  const startAudio = useCallback(async () => {
    await roomRef.current?.startAudio();
    setCanPlaybackAudio(roomRef.current?.canPlaybackAudio ?? true);
  }, []);

  /** 상태를 idle로 돌립니다. 방송이 다시 켜지기 전 안내를 지울 때 씁니다. */
  const reset = useCallback(() => setState("idle"), []);

  const refreshTracks = useCallback(() => {
    const current = roomRef.current;
    if (!current) return;
    setTracks(collectTracks(current));
  }, []);

  return {
    room,
    state,
    canPublish,
    tracks,
    viewerCount,
    canPlaybackAudio,
    errorMessage,
    reconnect,
    startAudio,
    reset,
    refreshTracks,
  };
};
