"use client";

import { DynamicIsland } from "sileo";
import { useEffect, useState } from "react";

const STOPS = ["Cyrus Avenue", "Meydan Square", "Bazaar Street", "Terminal"];
const PASSENGERS = 3;

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function IslandDemo() {
  const [active, setActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState(0);
  const [rtl, setRtl] = useState(false);

  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const start = () => {
    setSeconds(0);
    setStep(0);
    setActive(true);
  };

  const stop = () => setActive(false);

  return (
    <div dir={rtl ? "rtl" : "ltr"}>
      <DynamicIsland
        visible={active}
        ariaLabel="Live activity"
        offset={{ top: 16 }}
        compactLeading={
          <>
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            <span>On the way</span>
          </>
        }
        compactTrailing={<span>{formatClock(seconds)}</span>}
        expanded={
          <div className="flex flex-col gap-3.5 pt-1">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40">
                  Next stop
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-white">{STOPS[step]}</p>
              </div>
              <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70">
                3 min
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-[width] duration-500"
                  style={{ width: `${((step + 1) / STOPS.length) * 100}%` }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-white/50">
                {step + 1}/{STOPS.length}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="whitespace-nowrap text-[11px] text-white/50">
                {PASSENGERS} passengers · 12 min
              </span>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => setStep((value) => Math.min(STOPS.length - 1, value + 1))}
                  className="h-7 whitespace-nowrap rounded-full bg-white/10 px-3 text-[11px] font-medium text-white transition-colors hover:bg-white/15 active:scale-95"
                >
                  Next stop
                </button>
                <button
                  type="button"
                  onClick={stop}
                  className="h-7 whitespace-nowrap rounded-full bg-white px-3 text-[11px] font-semibold text-black transition-colors hover:bg-white/90 active:scale-95"
                >
                  End
                </button>
              </div>
            </div>
          </div>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-accent/40 p-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold">Dynamic island</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Start an activity, then tap the pill to expand. Click outside or press Escape to
              collapse.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRtl((value) => !value)}
            className="h-8 shrink-0 rounded-xl bg-accent px-3 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent-hover hover:text-foreground"
          >
            {rtl ? "LTR" : "RTL"}
          </button>
        </div>

        <button
          type="button"
          onClick={active ? stop : start}
          className="h-9 w-full rounded-xl bg-foreground text-xs font-medium text-background transition-all active:scale-[0.98]"
        >
          {active ? "End activity" : "Start activity"}
        </button>
      </div>
    </div>
  );
}
