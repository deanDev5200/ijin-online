"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";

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
    <div className="clock-pill inline-flex items-center gap-2.5 rounded-full border border-primary/20 bg-primary/5 px-3 py-2 text-primary shadow-xs">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
        <Clock3 className="size-4" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-sm font-semibold tabular-nums">
          {timeFormatter.format(now)} WITA
        </span>
        <span className="block truncate text-[11px] text-primary/75">
          {dateFormatter.format(now)}
        </span>
      </span>
    </div>
  );
}
