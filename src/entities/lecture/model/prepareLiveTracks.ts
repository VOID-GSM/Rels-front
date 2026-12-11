import {
  createLocalAudioTrack,
  createLocalScreenTracks,
  createLocalVideoTrack,
  type LocalTrack,
} from "livekit-client";
import type { LiveMode } from "./types";

/**
 * 연사가 방송 시작을 누른 순간에 화면 공유·캠·마이크를 먼저 확보합니다.
 * 브라우저는 클릭 직후에만 화면 공유 창을 열어 주므로, 시작 API와 접속을 기다린 뒤에
 * 요청하면 막힙니다. 화면 공유를 가장 먼저 요청합니다.
 * 화면 공유나 캠을 못 얻으면 이미 얻은 트랙을 정리하고 에러를 던집니다. 마이크는 없어도 방송합니다.
 */
export const prepareLiveTracks = async (mode: LiveMode) => {
  const tracks: LocalTrack[] = [];
  try {
    if (mode !== "CAM") {
      tracks.push(...(await createLocalScreenTracks({ audio: false })));
    }
    if (mode !== "SCREEN") {
      tracks.push(await createLocalVideoTrack());
    }
  } catch (error) {
    tracks.forEach((track) => track.stop());
    throw error;
  }

  try {
    tracks.push(await createLocalAudioTrack());
  } catch {
    // 마이크가 없거나 막혀도 화면만으로 방송할 수 있게 둡니다.
  }
  return tracks;
};
