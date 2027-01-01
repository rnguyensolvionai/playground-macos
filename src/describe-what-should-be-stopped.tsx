// bloom-deps: react@^18

import { useState, useEffect, useRef, useCallback } from "react";

interface HTMLAudioState {
  volume: number;
  playing: boolean;
}

interface HTMLAudioProps {
  src: string;
  autoReplay?: boolean;
}

interface AudioControls {
  play: () => Promise<void>;
  pause: () => void;
  volume: (value: number) => void;
  seek: (time: number) => void;
  stop: () => void;
}

type UseAudioReturn = [
  JSX.Element,
  HTMLAudioState,
  AudioControls,
  React.RefObject<HTMLAudioElement>
];

export function useAudio({ src, autoReplay = false }: HTMLAudioProps): UseAudioReturn {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [audioState, setAudioState] = useState<HTMLAudioState>({
    volume: 1,
    playing: false,
  });

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = () =>
      setAudioState((prev) => ({ ...prev, playing: true }));

    const handlePause = () =>
      setAudioState((prev) => ({ ...prev, playing: false }));

    const handleEnded = () => {
      if (autoReplay) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        setAudioState((prev) => ({ ...prev, playing: false }));
      }
    };

    const handleVolumeChange = () =>
      setAudioState((prev) => ({ ...prev, volume: audio.volume }));

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("volumechange", handleVolumeChange);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("volumechange", handleVolumeChange);
    };
  }, [autoReplay]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      await audio.play();
    } catch (_e) {
      // Autoplay may be blocked by the browser
    }
  }, []);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
  }, []);

  const volume = useCallback((value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.min(1, Math.max(0, value));
    audio.volume = clamped;
    setAudioState((prev) => ({ ...prev, volume: clamped }));
  }, []);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setAudioState((prev) => ({ ...prev, playing: false }));
  }, []);

  const controls: AudioControls = {
    play,
    pause,
    volume,
    seek,
    stop,
  };

  const element = (
    <audio ref={audioRef} src={src} preload="auto" />
  ) as JSX.Element;

  return [element, audioState, controls, audioRef];
}

export type { HTMLAudioState, HTMLAudioProps, AudioControls, UseAudioReturn };