"use client";

import { useEffect, useState } from "react";
import { ClockFading } from "lucide-react";

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: "Asia/Makassar",
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Makassar",
});

export function LiveClock({ initialNow }: { initialNow: string }) {
  const [now, setNow] = useState(() => new Date(initialNow));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="clock-pill group inline-flex items-center gap-3 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 text-white shadow-[0_14px_34px_-24px_rgba(15,23,42,0.75)] backdrop-blur-sm">
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 text-white shadow-[0_10px_20px_-10px_rgba(29,78,216,0.9)] ring-1 ring-white/20">
        <ClockFading className="size-5" />
        <span className="absolute -top-0.5 -right-0.5 flex size-3">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-blue-200 opacity-70" />
          <span className="relative inline-flex size-3 rounded-full border-2 border-white bg-blue-300" />
        </span>
      </span>
      <span className="min-w-0 leading-tight">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[15px] font-semibold tracking-tight text-white tabular-nums sm:text-base">
            {timeFormatter.format(now)}
          </span>
          <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white ring-1 ring-white/25">
            WITA
          </span>
        </span>
        <span className="block truncate text-[11px] text-blue-100">
          {dateFormatter.format(now)}
        </span>
      </span>
    </div>
  );
}
