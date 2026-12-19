"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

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
      <Image
        src="/brand/live-clock.webp"
        alt=""
        width={56}
        height={56}
        className="size-12 shrink-0 rounded-xl object-cover sm:size-14"
        unoptimized
      />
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
