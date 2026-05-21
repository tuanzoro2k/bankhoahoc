"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";

interface TokenResponse {
  provider: "bunny" | "minio";
  playbackUrl: string;
  expiresAt: string;
}

interface Props {
  lessonId: string;
  initialPositionSec?: number;
  onProgress?: (info: { positionSec: number; watchedDeltaSec: number }) => void;
}

export function VideoPlayer({ lessonId, initialPositionSec = 0, onProgress }: Props) {
  const [token, setToken] = useState<TokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastReportRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    setToken(null);
    setError(null);
    api
      .get<TokenResponse>(`/lessons/${lessonId}/video-token`)
      .then((res) => {
        if (!cancelled) setToken(res);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !token || token.provider !== "minio") return;
    const onLoaded = () => {
      if (initialPositionSec > 0) v.currentTime = initialPositionSec;
    };
    v.addEventListener("loadedmetadata", onLoaded);
    return () => v.removeEventListener("loadedmetadata", onLoaded);
  }, [token, initialPositionSec]);

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v || !onProgress) return;
    const now = v.currentTime;
    const last = lastReportRef.current;
    // báo cáo mỗi ~5s để parent debounce/post; parent quyết định cadence thực sự
    if (now - last >= 5) {
      onProgress({
        positionSec: Math.floor(now),
        watchedDeltaSec: Math.max(0, Math.floor(now - last)),
      });
      lastReportRef.current = now;
    }
  }

  if (error) {
    return (
      <div className="aspect-video flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 text-sm text-red-600 p-4 text-center">
        {error}
      </div>
    );
  }
  if (!token) {
    return (
      <div className="aspect-video flex items-center justify-center bg-zinc-100 dark:bg-zinc-900 text-sm text-zinc-500">
        Đang tải video…
      </div>
    );
  }

  if (token.provider === "bunny") {
    return (
      <div className="aspect-video bg-black">
        <iframe
          src={token.playbackUrl}
          className="w-full h-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      src={token.playbackUrl}
      controls
      controlsList="nodownload"
      onTimeUpdate={handleTimeUpdate}
      className="w-full aspect-video bg-black"
    />
  );
}
