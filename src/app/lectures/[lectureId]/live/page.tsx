"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { notFound, useParams } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import { toast } from "sonner";
import type { LocalTrack, Room } from "livekit-client";
import useAuthStore from "@/stores/authStore";
import PageShell from "@/components/layout/PageShell";
import BackLink from "@/components/layout/BackLink";
import Spinner from "@/components/common/Spinner";
import LiveStage from "@/components/lecture/live/LiveStage";
import LiveControls from "@/components/lecture/live/LiveControls";
import LiveWarning from "@/components/lecture/live/LiveWarning";
import {
  LiveOverlayFooter,
  LiveOverlayHeader,
} from "@/components/lecture/live/LiveOverlayBars";
import LiveReactionLayer from "@/components/lecture/live/LiveReactionLayer";
import LiveTrackView from "@/components/lecture/live/LiveTrackView";
import Volume from "@/assets/svg/Volume";
import {
  prepareLiveTracks,
  useEndLive,
  useGetLecture,
  useGetLiveStatus,
  useLiveReactions,
  useLiveRoom,
  useStartLive,
} from "@/entities/lecture";
import type { LiveMode, LiveTokenType } from "@/entities/lecture";
import {
  DEFAULT_LIVE_MODE,
  LIVE_MODE_LABEL,
  LIVE_MODE_OPTIONS,
} from "@/constants/lecture";
import { getApiErrorMessage } from "@/shared/lib/getApiErrorMessage";
import { parseLocalDateTime } from "@/shared/lib/serverDateTime";

const ConfirmModal = dynamic(() => import("@/components/common/ConfirmModal"), {
  ssr: false,
});

const pad = (value: number) => String(value).padStart(2, "0");

const formatElapsed = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
};

const formatClock = (date: Date) =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** 연사가 켜 둔 캠·화면 공유로 송출 방식을 정합니다. 둘 다 꺼져 있으면 정하지 않습니다. */
const toMode = (isCamOn: boolean, isScreenOn: boolean): LiveMode | null => {
  if (isCamOn && isScreenOn) return "BOTH";
  if (isScreenOn) return "SCREEN";
  if (isCamOn) return "CAM";
  return null;
};

/** 경과 시간과 시작 가능 여부를 1초마다 다시 계산합니다. */
const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
};

/** 영상 자리 가운데에 띄우는 안내. */
function StageNotice({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex max-w-[420px] flex-col items-center gap-2 text-center">
      <p className="text-lg font-bold text-white">{title}</p>
      {description && (
        <p className="text-sm leading-relaxed text-gray-400">{description}</p>
      )}
      {children && <div className="mt-3 flex flex-col items-center gap-3">{children}</div>}
    </div>
  );
}

function StageLoading({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-gray-600 border-t-main" />
      <p className="text-sm text-gray-400">{label}</p>
    </div>
  );
}

const stageButtonClass =
  "focusable flex h-10 cursor-pointer items-center justify-center rounded-xl bg-main px-5 text-sm font-semibold text-gray-900 transition-[box-shadow,opacity] hover:shadow-e3 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:shadow-none";

export default function LectureLivePage() {
  const params = useParams();
  const lectureId = Number(params.lectureId);
  const { accessToken, user } = useAuthStore();
  const { data: lecture, isLoading } = useGetLecture(lectureId);
  const { data: status, refetch: refetchStatus } = useGetLiveStatus(lectureId);
  const now = useNow();

  // 연사가 고르기 전에는 강연에 정해 둔 송출 방식을 씁니다. 강연을 비동기로 받아서
  // 초기값으로 넣지 않고 그때그때 꺼내 씁니다.
  const [selectedMode, setSelectedMode] = useState<LiveMode | null>(null);
  const broadcastMode: LiveMode =
    selectedMode ?? lecture?.liveMode ?? DEFAULT_LIVE_MODE;
  const [showEndModal, setShowEndModal] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // 이 화면에서 방송이 켜진 것을 한 번이라도 봤는지. 꺼졌을 때 "방송 전"과 "끝났어요"를 가릅니다.
  const [hasSeenLive, setHasSeenLive] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  // 시작 버튼을 누를 때 확보한 트랙. 접속이 끝나면 송출합니다.
  const pendingTracksRef = useRef<LocalTrack[]>([]);
  // 재접속하면 새 방에 들어가므로, 연사가 켜 두었던 마이크·캠을 다시 켜려고 기억합니다.
  const desiredRef = useRef({ mic: true, cam: true });
  // LiveKit은 방에 연결돼 있는 시간만큼 차감돼서, 방송이 켜져 있어도 입장을 눌러야 접속합니다.
  // 연사는 "방송 시작"을 누르는 것이 곧 입장입니다.
  const [hasJoined, setHasJoined] = useState(false);
  // 같은 모드 변경을 실패할 때마다 다시 보내지 않도록 마지막 요청을 기억합니다.
  const requestedModeRef = useRef<LiveMode | null>(null);

  const isAdmin = user?.role === "ADMIN";
  const isSpeaker =
    lecture?.speakers?.some((speaker) => speaker.userId === user?.userId) ??
    lecture?.creatorId === user?.userId;
  // 내 신청 상태가 내려왔는데 확정도 아니고 라이브 신청도 안 했으면 접속을 시도하지
  // 않고 바로 안내합니다.
  const isKnownIneligible =
    !!lecture &&
    !isSpeaker &&
    !isAdmin &&
    lecture.myEnrollmentStatus !== undefined &&
    lecture.myEnrollmentStatus !== "ENROLLED" &&
    lecture.myLiveApplied !== true;
  const isLive = status?.live ?? false;

  if (isLive && !hasSeenLive) setHasSeenLive(true);
  // 방송이 꺼지면 입장도 풀어서, 다시 켜졌을 때 자동으로 접속하지 않고 입장 버튼부터 보이게 합니다.
  // 켜짐 → 꺼짐으로 바뀔 때만 풉니다. 연사가 시작을 누른 직후(아직 꺼짐)에는 그대로 둡니다.
  const [prevIsLive, setPrevIsLive] = useState(isLive);
  if (isLive !== prevIsLive) {
    setPrevIsLive(isLive);
    if (!isLive) setHasJoined(false);
  }

  // 송출하지 못한 채 남은 트랙을 끕니다. 끄지 않으면 브라우저의 캠·화면 공유 표시가 계속 켜져 있습니다.
  const stopPendingTracks = useCallback(() => {
    pendingTracksRef.current.forEach((track) => track.stop());
    pendingTracksRef.current = [];
  }, []);

  // 시작 API가 성공한 뒤 접속이 끝나기 전에 페이지를 떠나면 여기서 정리합니다.
  useEffect(() => stopPendingTracks, [stopPendingTracks]);

  const onConnected = useCallback(async (room: Room, info: LiveTokenType) => {
    if (!info.canPublish) return;
    const pending = pendingTracksRef.current;
    pendingTracksRef.current = [];
    if (pending.length > 0) {
      for (const [index, track] of pending.entries()) {
        try {
          await room.localParticipant.publishTrack(track);
        } catch {
          // 이미 올라간 트랙은 그대로 송출하고, 못 올린 트랙은 꺼서 캠·화면 공유 표시를 끕니다.
          pending.slice(index).forEach((rest) => rest.stop());
          toast.error("캠이나 화면 공유를 내보내지 못했어요. 아래 버튼으로 다시 켜 주세요.");
          return;
        }
      }
      return;
    }
    // 재접속. 화면 공유는 다시 고르게 해야 해서 마이크·캠만 되살립니다.
    await room.localParticipant
      .setMicrophoneEnabled(desiredRef.current.mic)
      .catch(() => undefined);
    await room.localParticipant
      .setCameraEnabled(desiredRef.current.cam)
      .catch(() => undefined);
  }, []);

  const {
    room,
    state,
    canPublish,
    tracks,
    viewerCount,
    canPlaybackAudio,
    errorMessage,
    reconnect,
    startAudio,
    refreshTracks,
  } = useLiveRoom(lectureId, {
    enabled: isLive && !isKnownIneligible && hasJoined,
    onConnected,
  });
  const { reactions, sendReaction } = useLiveReactions(room);

  const showLiveError = (error: Error, fallback: string) =>
    toast.error(
      getApiErrorMessage(error, {
        preferServerMessage: true,
        statusMessages: { 503: "라이브 서버가 아직 준비되지 않았어요." },
      }) || fallback,
    );

  const { mutate: startLive, isPending: isStarting } = useStartLive(lectureId, {
    onError: (error) =>
      showLiveError(error, "방송을 시작하지 못했어요. 잠시 후 다시 시도해 주세요."),
  });
  const { mutate: endLive, isPending: isEnding } = useEndLive(lectureId, {
    onSuccess: () => setShowEndModal(false),
    onError: (error) =>
      showLiveError(error, "방송을 끄지 못했어요. 잠시 후 다시 시도해 주세요."),
  });

  // 서버가 방을 닫았으면 상태를 바로 다시 물어 "방송이 끝났어요"로 넘어갑니다.
  useEffect(() => {
    if (state === "ended") void refetchStatus();
  }, [state, refetchStatus]);

  // 토큰 발급(403·409·에러)이나 접속에 실패하면 송출할 곳이 없으므로 확보한 트랙을 끕니다.
  useEffect(() => {
    if (
      state === "forbidden" ||
      state === "ended" ||
      state === "error" ||
      state === "duplicate"
    ) {
      stopPendingTracks();
    }
  }, [state, stopPendingTracks]);

  // 전체 화면은 화면을 덮는 레이어로 직접 깔고, 가능하면 브라우저 전체 화면도 함께 켭니다.
  // 브라우저 전체 화면을 Esc 등으로 빠져나오면 레이어도 같이 걷습니다.
  useEffect(() => {
    if (!isFullscreen) return;
    const handleChange = () => {
      if (!document.fullscreenElement) setIsFullscreen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsFullscreen(false);
    };
    document.addEventListener("fullscreenchange", handleChange);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleChange);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen]);

  const local = canPublish ? room?.localParticipant : undefined;
  const isMicOn = local?.isMicrophoneEnabled ?? false;
  const isCamOn = local?.isCameraEnabled ?? false;
  const isScreenOn = local?.isScreenShareEnabled ?? false;
  const currentMode =
    state === "connected" && canPublish ? toMode(isCamOn, isScreenOn) : null;

  // 연사가 캠·화면 공유를 켜고 끄면 시청 화면 배치가 맞도록 송출 방식을 서버에 알립니다.
  useEffect(() => {
    if (!currentMode || !status?.mode || isStarting) return;
    if (currentMode === status.mode) {
      requestedModeRef.current = null;
      return;
    }
    if (requestedModeRef.current === currentMode) return;
    requestedModeRef.current = currentMode;
    startLive(currentMode);
  }, [currentMode, status?.mode, isStarting, startLive]);

  const availableFrom = parseLocalDateTime(status?.availableFrom);
  const endsAt = parseLocalDateTime(status?.endsAt);
  const startedAt = parseLocalDateTime(status?.startedAt);
  const isBeforeWindow = !!availableFrom && now < availableFrom.getTime();
  const isAfterWindow = !!endsAt && now >= endsAt.getTime();
  const canStartNow =
    !!availableFrom && !!endsAt && !isBeforeWindow && !isAfterWindow;
  const startBlockedReason = !availableFrom || !endsAt
    ? "강연 일정이 없어 방송을 시작할 수 없어요."
    : isBeforeWindow
      ? `강연 시작 10분 전인 ${formatClock(availableFrom)}부터 방송을 시작할 수 있어요.`
      : isAfterWindow
        ? "강연 시간이 끝나 방송을 시작할 수 없어요."
        : null;

  const handleStart = async () => {
    let prepared: LocalTrack[];
    try {
      prepared = await prepareLiveTracks(broadcastMode);
    } catch {
      toast.error("화면 공유나 캠을 켜지 못했어요. 브라우저 권한을 확인해 주세요.");
      return;
    }
    pendingTracksRef.current = prepared;
    desiredRef.current = {
      mic: prepared.some((track) => track.kind === "audio"),
      cam: broadcastMode !== "SCREEN",
    };
    requestedModeRef.current = broadcastMode;
    setHasJoined(true);
    startLive(broadcastMode, {
      onError: () => {
        stopPendingTracks();
        setHasJoined(false);
      },
    });
  };

  const handleToggleMic = async () => {
    if (!local) return;
    desiredRef.current.mic = !isMicOn;
    await local.setMicrophoneEnabled(!isMicOn).catch(() => {
      toast.error("마이크를 켜지 못했어요. 브라우저 권한을 확인해 주세요.");
    });
    refreshTracks();
  };

  const handleToggleCam = async () => {
    if (!local) return;
    desiredRef.current.cam = !isCamOn;
    await local.setCameraEnabled(!isCamOn).catch(() => {
      toast.error("캠을 켜지 못했어요. 브라우저 권한을 확인해 주세요.");
    });
    refreshTracks();
  };

  const handleToggleScreen = async () => {
    if (!local) return;
    // 화면 고르기 창에서 취소하면 에러가 나는데, 그대로 두면 됩니다.
    await local
      .setScreenShareEnabled(!isScreenOn, { audio: false })
      .catch(() => undefined);
    refreshTracks();
  };

  const exitFullscreen = () => {
    setIsFullscreen(false);
    if (document.fullscreenElement) void document.exitFullscreen();
  };

  const handleToggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen();
      return;
    }
    setIsFullscreen(true);
    // iOS Safari처럼 요소 전체 화면을 못 쓰면 레이어만으로 화면을 채웁니다.
    stageRef.current?.requestFullscreen?.().catch(() => undefined);
  };

  // 새로고침하면 desiredRef가 처음 값(캠 켬)으로 돌아가서, 화면 공유만 하던 연사가
  // 모르는 사이 캠이 켜지지 않도록 지금 방송 중인 송출 방식으로 맞춘 뒤 들어갑니다.
  const handleResume = () => {
    desiredRef.current.cam = status?.mode !== "SCREEN";
    setHasJoined(true);
  };

  // 확인 창은 전체 화면 밖에 뜨므로, 전체 화면을 먼저 풀고 띄웁니다.
  const handleEndClick = () => {
    if (isFullscreen) exitFullscreen();
    setShowEndModal(true);
  };

  if (isNaN(lectureId)) return notFound();
  if (!accessToken || isLoading) return <Spinner />;
  if (!lecture) return notFound();

  const isConnected = state === "connected";
  const main = tracks.screen ?? tracks.camera;
  const pip = tracks.screen ? tracks.camera : null;
  const liveMode = status?.mode ?? null;
  const showPip =
    isConnected && (!!pip || (liveMode === "BOTH" && !!tracks.screen));
  const mainLabel = tracks.screen ? "공유 중인 화면" : "캠";
  const elapsedText = startedAt
    ? formatElapsed(now - startedAt.getTime())
    : "00:00:00";
  const speakerText = (
    lecture.speakers && lecture.speakers.length > 0
      ? lecture.speakers
      : [{ name: lecture.creatorName, studentNumber: lecture.creatorStudentNumber }]
  )
    .map((speaker) =>
      [speaker.name, speaker.studentNumber].filter(Boolean).join(" · "),
    )
    .join(", ");
  const canEnd = isLive && (isSpeaker || isAdmin);

  // 라이브 시청 신청을 모르는 서버(myLiveApplied 없음)면 예전 안내를 그대로 둡니다.
  const ineligibleNotice =
    lecture.myLiveApplied === undefined ? (
      <StageNotice
        title="수강이 확정된 학생만 볼 수 있어요"
        description="학생회가 신청을 확정하면 이 화면에서 방송을 볼 수 있어요."
      />
    ) : (
      <StageNotice
        title="라이브 시청을 신청한 학생만 볼 수 있어요"
        description="강연 상세에서 라이브 시청을 신청하면 강연 시작 10분 전부터 볼 수 있어요."
      >
        <Link href={`/lectures/${lectureId}`} className={stageButtonClass}>
          라이브 신청하러 가기
        </Link>
      </StageNotice>
    );

  let center: ReactNode = null;
  if (isKnownIneligible) {
    center = ineligibleNotice;
  } else if (!status) {
    center = <StageLoading label="방송 상태를 확인하는 중" />;
  } else if (!isLive) {
    center = isSpeaker ? (
      <StageNotice
        title={hasSeenLive ? "방송이 끝났어요" : "아직 방송 전이에요"}
        description="송출 방식을 고르고 방송을 시작해 주세요. 캠과 화면 공유를 함께 하려면 '캠 + 화면 공유'를 골라요."
      >
        <div
          role="radiogroup"
          aria-label="송출 방식"
          className="inline-flex gap-0.5 rounded-xl bg-gray-800 p-1"
        >
          {LIVE_MODE_OPTIONS.map(({ mode, label }) => (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={broadcastMode === mode}
              onClick={() => setSelectedMode(mode)}
              className={`focusable cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                broadcastMode === mode
                  ? "bg-gray-600 text-white"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={handleStart}
          disabled={!canStartNow || isStarting}
          className={stageButtonClass}
        >
          {isStarting ? "시작하는 중" : "방송 시작"}
        </button>
        {startBlockedReason && (
          <p className="text-xs text-gray-400">{startBlockedReason}</p>
        )}
      </StageNotice>
    ) : hasSeenLive ? (
      <StageNotice
        title="방송이 끝났어요"
        description="강연자가 방송을 다시 켜면 여기서 다시 입장할 수 있어요."
      />
    ) : (
      <StageNotice
        title="아직 방송 전이에요"
        description="방송이 시작되면 여기서 입장할 수 있어요."
      />
    );
  } else if (!hasJoined) {
    // 종료 API는 LiveKit 접속 없이도 부를 수 있어서, 끄려고 들어올 필요가 없게 입장 전에도 둡니다.
    const endBeforeJoin = canEnd && (
      <button
        type="button"
        onClick={handleEndClick}
        className="focusable cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-400 transition-colors hover:text-white"
      >
        방송 종료
      </button>
    );
    center = isSpeaker ? (
      <StageNotice
        title="방송이 켜져 있어요"
        description="이어서 송출하려면 다시 들어와 주세요. 화면 공유는 들어온 뒤 다시 켜야 해요."
      >
        <button
          type="button"
          onClick={handleResume}
          className={stageButtonClass}
        >
          방송 이어가기
        </button>
        {endBeforeJoin}
      </StageNotice>
    ) : (
      <StageNotice
        title="방송 중이에요"
        description="입장하면 방송에 연결돼요."
      >
        <button
          type="button"
          onClick={() => setHasJoined(true)}
          className={stageButtonClass}
        >
          입장
        </button>
        {endBeforeJoin}
      </StageNotice>
    );
  } else if (state === "forbidden") {
    center = ineligibleNotice;
  } else if (state === "duplicate") {
    center = (
      <StageNotice
        title="다른 곳에서 접속해 연결이 끊겼어요"
        description={
          isSpeaker
            ? "한 계정은 한 곳에서만 접속할 수 있어요. 캠과 화면 공유를 함께 하려면 한 기기에서 '캠 + 화면 공유'로 켜 주세요."
            : "한 계정은 한 곳에서만 볼 수 있어요. 이 기기에서 보려면 다시 연결해 주세요."
        }
      >
        <button type="button" onClick={reconnect} className={stageButtonClass}>
          다시 연결
        </button>
      </StageNotice>
    );
  } else if (state === "ended") {
    center = <StageNotice title="방송이 끝났어요" />;
  } else if (state === "error") {
    center = (
      <StageNotice title={errorMessage ?? "연결이 끊겼어요"}>
        <button type="button" onClick={reconnect} className={stageButtonClass}>
          다시 연결
        </button>
      </StageNotice>
    );
  } else if (state === "reconnecting") {
    center = <StageLoading label="연결이 끊겨 다시 연결하는 중" />;
  } else if (!isConnected) {
    center = <StageLoading label="방송에 연결하는 중" />;
  } else if (!main) {
    center = (
      <StageNotice
        title={
          canPublish ? "캠이나 화면 공유를 켜 주세요" : "강연자가 화면을 준비하고 있어요"
        }
      />
    );
  }

  const publisherControls =
    isConnected && canPublish
      ? {
          isMicOn,
          isCamOn,
          isScreenOn,
          onToggleMic: handleToggleMic,
          onToggleCam: handleToggleCam,
          onToggleScreen: handleToggleScreen,
        }
      : undefined;
  const showControls = isLive && isConnected;
  const endingSoonText = "10분 후 방송이 자동으로 끝나요.";

  const fullscreenHeader = (
    <LiveOverlayHeader
      isLive={isLive}
      title={lecture.title}
      speakerText={speakerText}
      viewerCount={viewerCount}
      elapsedText={elapsedText}
      endingSoonText={status?.endingSoon ? endingSoonText : undefined}
    />
  );

  const fullscreenFooter = (
    <LiveOverlayFooter
      mainLabel={main ? mainLabel : undefined}
      onToggleFullscreen={handleToggleFullscreen}
      onReact={sendReaction}
      publisher={publisherControls}
      onEnd={canEnd ? handleEndClick : undefined}
      isEnding={isEnding}
    />
  );

  const soundButton =
    isConnected && !canPublish && !canPlaybackAudio ? (
      <button
        type="button"
        onClick={() => void startAudio()}
        className="focusable flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-surface px-3 text-xs font-bold text-gray-900 shadow-e2"
      >
        <Volume />
        소리 켜기
      </button>
    ) : null;

  return (
    <>
      <PageShell>
        <div className="mx-auto w-full max-w-[1184px]">
          <BackLink href={`/lectures/${lectureId}`}>강연 상세</BackLink>

          {status?.endingSoon && (
            <p className="mt-4 rounded-xl bg-main-soft px-4 py-2.5 text-sm font-semibold text-main-strong">
              {endingSoonText}
            </p>
          )}

          <div
            ref={stageRef}
            className={isFullscreen ? "fixed inset-0 z-[60] bg-gray-900" : "mt-4"}
          >
            <LiveStage
              isFullscreen={isFullscreen}
              isLive={isLive}
              main={isConnected ? main : null}
              mainLabel={mainLabel}
              pip={pip}
              showPip={showPip}
              center={center}
              reactions={
                isConnected && (
                  <LiveReactionLayer
                    reactions={reactions}
                    isFullscreen={isFullscreen}
                  />
                )
              }
              topRight={soundButton}
              header={fullscreenHeader}
              footer={showControls ? fullscreenFooter : undefined}
            />
          </div>

          {/* 남의 소리는 화면에 보이지 않는 audio 요소로 틀어 둡니다. */}
          {tracks.audio.map((track) => (
            <LiveTrackView key={track.mediaStreamTrack.id} track={track} />
          ))}

          {showControls && (
            <div className="mt-3">
              <LiveControls
                isFullscreen={false}
                onToggleFullscreen={handleToggleFullscreen}
                onReact={sendReaction}
                publisher={publisherControls}
                onEnd={canEnd ? handleEndClick : undefined}
                isEnding={isEnding}
              />
            </div>
          )}

          <div className="mt-3">
            <LiveWarning />
          </div>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <h1 className="text-2xl font-bold tracking-[-0.02em] text-gray-900">
                {lecture.title}
              </h1>
              <p className="text-sm">
                <span className="font-semibold text-gray-900">{speakerText}</span>
                {isLive && liveMode && (
                  <span className="text-gray-500"> · {LIVE_MODE_LABEL[liveMode]}</span>
                )}
              </p>
            </div>
            {isLive && (
              <p className="tnum flex items-center gap-4 text-sm text-gray-500">
                <span>
                  시청 <span className="font-semibold text-gray-900">{viewerCount}명</span>
                </span>
                <span>{elapsedText}</span>
              </p>
            )}
          </div>
        </div>
      </PageShell>

      {showEndModal && (
        <ConfirmModal
          title="방송을 끝낼까요?"
          message="보고 있던 사람들의 화면도 함께 꺼져요. 강연 시간 안이라면 다시 켤 수 있어요."
          confirmLabel="방송 종료"
          confirmVariant="danger"
          pendingLabel="종료하는 중"
          onConfirm={() => endLive()}
          onCancel={() => setShowEndModal(false)}
          isPending={isEnding}
        />
      )}
    </>
  );
}
