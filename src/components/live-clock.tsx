"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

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
    <div className="inline-flex items-center gap-3 rounded-2xl border border-white/20 bg-white/12 px-3.5 py-2.5 text-white shadow-[0_14px_34px_-24px_rgba(15,23,42,0.75)] backdrop-blur-sm">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
        <Clock className="size-5 text-white" aria-hidden="true" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="flex items-baseline gap-2">
          <span className="text-lg font-semibold tracking-tight text-white tabular-nums sm:text-xl">
            {timeFormatter.format(now)}
          </span>
          <span className="rounded-md bg-white/18 px-1.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-blue-50 ring-1 ring-white/20">
            WITA
          </span>
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-blue-100/95 sm:text-xs">
          {dateFormatter.format(now)}
        </span>
      </span>
    </div>
  );
}
