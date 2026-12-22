"use client";

import { useEffect, useRef, useState } from "react";

interface CountdownTimerProps {
  expiresAt: string;
  onExpire?: () => void;
  className?: string;
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (val: number) => String(val).padStart(2, "0");

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export default function CountdownTimer({
  expiresAt,
  onExpire,
  className = "",
}: CountdownTimerProps) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const expiredNotifiedRef = useRef(false);

  useEffect(() => {
    expiredNotifiedRef.current = false;

    if (!expiresAt) return undefined;

    const targetMs = new Date(expiresAt).getTime();
    if (Number.isNaN(targetMs)) return undefined;

    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setRemainingMs(diff);
      if (diff === 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        if (typeof onExpire === "function") {
          onExpire();
        }
      }
    };

    const initialTimer = setTimeout(tick, 0);
    const intervalId = setInterval(tick, 1000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(intervalId);
    };
  }, [expiresAt, onExpire]);

  if (!expiresAt) {
    return <span className={`text-xs text-slate-400 ${className}`}>—</span>;
  }

  if (remainingMs === null) {
    return (
      <span
        className={`inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800 ${className}`}
      >
        --:--
      </span>
    );
  }

  if (remainingMs <= 0) {
    return (
      <span
        className={`inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ${className}`}
      >
        Expired
      </span>
    );
  }

  const isUrgent = remainingMs < 2 * 60 * 1000;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
        isUrgent
          ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
          : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
      } ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isUrgent ? "animate-ping bg-rose-500" : "bg-amber-500"
        }`}
      />
      {formatRemaining(remainingMs)}
    </span>
  );
}
