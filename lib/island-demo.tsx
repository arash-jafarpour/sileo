"use client";

import { DynamicIsland } from "sileo";
import { useCallback, useEffect, useRef, useState } from "react";

const STOPS = ["Cyrus Avenue", "Meydan Square", "Bazaar Street", "Terminal"];
const PASSENGERS = 3;

type Phase = "idle" | "running" | "finishing" | "exiting";

const PHASE_LABEL: Record<Phase, string> = {
  idle: "idle",
  running: "island",
  finishing: "finishing",
  exiting: "exiting",
};

const PHASE_TONE: Record<Phase, string> = {
  idle: "bg-accent text-muted-foreground",
  running: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  finishing: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  exiting: "bg-accent text-muted-foreground",
};

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

type NoticeState = "success" | "warning" | "error" | "info";
type NoticePriority = "high" | "normal";

interface IslandNotice {
  id: number;
  state: NoticeState;
  title: string;
  priority: NoticePriority;
}

const NOTICE_CONFIG: Record<NoticeState, { title: string; priority: NoticePriority }> = {
  success: { title: "Passenger confirmed", priority: "normal" },
  warning: { title: "Slow traffic ahead", priority: "high" },
  error: { title: "GPS signal lost", priority: "high" },
  info: { title: "Message from dispatch", priority: "normal" },
};

const NOTICE_TONE: Record<NoticeState, { chip: string; badge: string }> = {
  success: {
    chip: "bg-emerald-400/15 text-emerald-400",
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    chip: "bg-amber-400/15 text-amber-400",
    badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  error: {
    chip: "bg-rose-400/15 text-rose-400",
    badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  info: {
    chip: "bg-sky-400/15 text-sky-400",
    badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
};

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.5 8.5 6 11l6.5-6.5" />
    </svg>
  );
}

function NoticeIcon({ state, className }: { state: NoticeState; className?: string }) {
  if (state === "success") return <CheckIcon className={className} />;

  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {state === "error" && <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />}
      {state === "warning" && (
        <>
          <path d="M8 4.5v4.25" />
          <circle cx="8" cy="11.5" r=".75" fill="currentColor" stroke="none" />
        </>
      )}
      {state === "info" && (
        <>
          <path d="M8 7.5V11" />
          <circle cx="8" cy="4.5" r=".75" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export function IslandDemo() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [seconds, setSeconds] = useState(0);
  const [step, setStep] = useState(0);
  const [rtl, setRtl] = useState(false);
  const [noticeQueue, setNoticeQueue] = useState<IslandNotice[]>([]);

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const noticeIdRef = useRef(0);
  const currentNotice = noticeQueue[0];

  const visible = phase === "running" || phase === "finishing";
  const succeeded = phase === "finishing" || phase === "exiting";

  useEffect(() => {
    if (phase !== "running") return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (!currentNotice) return;
    const timer = window.setTimeout(() => {
      setNoticeQueue((current) => current.slice(1));
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [currentNotice]);

  useEffect(() => {
    if (phase !== "finishing") return;
    const timer = window.setTimeout(() => setPhase("exiting"), 1200);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const handleExitComplete = useCallback(() => {
    if (phaseRef.current !== "exiting") return;
    setPhase("idle");
  }, []);

  const start = () => {
    setSeconds(0);
    setStep(0);
    setNoticeQueue([]);
    setPhase("running");
  };

  const complete = () => {
    setNoticeQueue([]);
    setPhase((current) => (current === "running" ? "finishing" : current));
  };

  const stop = () => {
    setNoticeQueue([]);
    setPhase("idle");
  };

  const enqueueNotice = (state: NoticeState) => {
    if (phase !== "running") return;
    const config = NOTICE_CONFIG[state];
    const notice: IslandNotice = {
      id: ++noticeIdRef.current,
      state,
      title: config.title,
      priority: config.priority,
    };

    setNoticeQueue((current) => {
      if (current.some((item) => item.state === state && item.title === notice.title)) {
        return current;
      }
      if (notice.priority === "high" && current.length > 0) {
        return [current[0], notice, ...current.slice(1)];
      }
      return [...current, notice];
    });
  };

  const primaryLabel =
    phase === "running"
      ? "Complete trip"
      : phase === "finishing" || phase === "exiting"
        ? "Closing…"
        : "Start activity";
  const primaryDisabled = phase === "finishing" || phase === "exiting";
  const badgeLabel = currentNotice ? "notice" : PHASE_LABEL[phase];
  const badgeTone = currentNotice ? NOTICE_TONE[currentNotice.state].badge : PHASE_TONE[phase];

  return (
    <div dir={rtl ? "rtl" : "ltr"}>
      <DynamicIsland
        visible={visible}
        ariaLabel="Live activity"
        offset={{ top: 16 }}
        onExitComplete={handleExitComplete}
        onOpenChange={() => setNoticeQueue([])}
        compactLeading={
          currentNotice ? (
            <>
              <span
                className={`flex size-4 items-center justify-center rounded-full ${NOTICE_TONE[currentNotice.state].chip}`}
              >
                <NoticeIcon state={currentNotice.state} className="size-2.5" />
              </span>
              <span>{currentNotice.title}</span>
            </>
          ) : succeeded ? (
            <>
              <span className="flex size-4 items-center justify-center rounded-full bg-emerald-400 text-black">
                <CheckIcon className="size-2.5" />
              </span>
              <span>Trip complete</span>
            </>
          ) : (
            <>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              <span>On the way</span>
            </>
          )
        }
        compactTrailing={
          currentNotice ? (
            <span>now</span>
          ) : succeeded ? (
            <span>Done</span>
          ) : (
            <span>{formatClock(seconds)}</span>
          )
        }
        expanded={
          succeeded ? (
            <div className="flex flex-col gap-3 pt-1">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-400">
                  <CheckIcon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Trip complete</p>
                  <p className="text-[11px] text-white/50">
                    {STOPS.length} stops · {PASSENGERS} passengers
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-white/50">
                {phase === "finishing" ? "Preparing the summary…" : "Dismissing…"}
              </p>
            </div>
          ) : (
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
                    onClick={complete}
                    className="h-7 whitespace-nowrap rounded-full bg-white px-3 text-[11px] font-semibold text-black transition-colors hover:bg-white/90 active:scale-95"
                  >
                    Complete
                  </button>
                </div>
              </div>
            </div>
          )
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-accent/40 p-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold">Dynamic island</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Complete the activity: the same island shows success in place, then dismisses.
              Notifications replace the tab for a moment while the trip stays in the body.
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

        <div className="flex items-center justify-between gap-3">
          <span
            className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${badgeTone}`}
          >
            {badgeLabel}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {noticeQueue.length > 0 ? `${noticeQueue.length} queued` : "completes in the island"}
          </span>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={phase === "running" ? complete : start}
            disabled={primaryDisabled}
            className="h-9 flex-1 rounded-xl bg-foreground text-xs font-medium text-background transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={stop}
            disabled={phase === "idle"}
            className="h-9 rounded-xl bg-accent px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
          >
            End now
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Notifications
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(["success", "warning", "error", "info"] as const).map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => enqueueNotice(state)}
                disabled={phase !== "running"}
                className="h-7 rounded-full bg-accent px-2.5 text-[10px] font-medium capitalize text-muted-foreground transition-colors hover:bg-accent-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                {state}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
