"use client";

import { sileo } from "sileo";
import { useCallback, useEffect, useRef, useState } from "react";

const PASSENGERS = 3;
const ACTIVITY_DURATION = 24 * 60 * 60 * 1000;
const NOTICE_DURATION = 60_000;
const NOTICE_HOLD = 2500;
const FINISH_HOLD = 2200;

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

type Locale = "en" | "fa";
type Phase = "idle" | "running" | "finishing";
type NoticeState = "success" | "warning" | "error" | "info";
type NoticePriority = "high" | "normal";

interface ToastNotice {
  id: number;
  state: NoticeState;
  title: string;
  description: string;
  priority: NoticePriority;
}

interface ActivityCopy {
  nextStop: string;
  stopName: string;
  eta: string;
  progress: string;
  passengers: (count: number) => string;
  duration: string;
  elapsed: string;
}

interface ToastCopy {
  dir: "ltr" | "rtl";
  activityTitle: string;
  activity: ActivityCopy;
  notices: Record<NoticeState, { title: string; description: string; priority: NoticePriority }>;
  status: Record<"idle" | "activity" | "notice" | "finishing", string>;
  queue: (count: number) => string;
  oneSurface: string;
  primary: { start: string; complete: string; closing: string };
  endNow: string;
  notifications: string;
  noticeLabels: Record<NoticeState, string>;
  now: string;
  complete: { title: string; description: (elapsed: string) => string };
  demo: { title: string; description: string };
  formatClock: (seconds: number) => string;
}

const toFa = (value: string | number) =>
  String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function formatClockFa(totalSeconds: number) {
  return toFa(formatClock(totalSeconds));
}

const TOAST_COPY: Record<Locale, ToastCopy> = {
  en: {
    dir: "ltr",
    activityTitle: "On the way",
    activity: {
      nextStop: "Next stop",
      stopName: "Cyrus Avenue",
      eta: "3 min",
      progress: "1/4",
      passengers: (count) => `${count} passengers`,
      duration: "12 min",
      elapsed: "elapsed",
    },
    notices: {
      success: {
        title: "Passenger confirmed",
        description: "Passenger confirmed at Cyrus Avenue.",
        priority: "normal",
      },
      warning: {
        title: "Slow traffic ahead",
        description: "Traffic is building before the next stop.",
        priority: "high",
      },
      error: {
        title: "GPS signal lost",
        description: "Using the last known location.",
        priority: "high",
      },
      info: {
        title: "Message from dispatch",
        description: "Passenger waiting at gate 3.",
        priority: "normal",
      },
    },
    status: {
      idle: "idle",
      activity: "activity",
      notice: "notice",
      finishing: "finishing",
    },
    queue: (count) => `${count} queued`,
    oneSurface: "one toast surface",
    primary: {
      start: "Start activity",
      complete: "Complete trip",
      closing: "Closing…",
    },
    endNow: "End now",
    notifications: "Notifications",
    noticeLabels: {
      success: "success",
      warning: "warning",
      error: "error",
      info: "info",
    },
    now: "now",
    complete: {
      title: "Trip complete",
      description: (elapsed) => `Summary saved · ${elapsed}`,
    },
    demo: {
      title: "Toast activity",
      description:
        "The activity and notices share one Sileo toast surface. Notifications replace the activity card for 2.5s, then the activity returns.",
    },
    formatClock,
  },
  fa: {
    dir: "rtl",
    activityTitle: "در حال سفر",
    activity: {
      nextStop: "ایستگاه بعدی",
      stopName: "خیابان کوروش",
      eta: "۳ دقیقه",
      progress: "۱/۴",
      passengers: (count) => `${toFa(count)} مسافر`,
      duration: "۱۲ دقیقه",
      elapsed: "سپری شده",
    },
    notices: {
      success: {
        title: "مسافر تأیید شد",
        description: "مسافر در ایستگاه کوروش تأیید شد.",
        priority: "normal",
      },
      warning: {
        title: "ترافیک سنگین",
        description: "ترافیک پیش از ایستگاه بعدی سنگین است.",
        priority: "high",
      },
      error: {
        title: "سیگنال GPS قطع شد",
        description: "از آخرین موقعیت شناخته‌شده استفاده می‌شود.",
        priority: "high",
      },
      info: {
        title: "پیام از دیسپچ",
        description: "مسافر در درب ۳ منتظر است.",
        priority: "normal",
      },
    },
    status: {
      idle: "آماده",
      activity: "فعالیت",
      notice: "اعلان",
      finishing: "پایان",
    },
    queue: (count) => `${toFa(count)} در صف`,
    oneSurface: "یک سطح Toast",
    primary: {
      start: "شروع فعالیت",
      complete: "پایان سفر",
      closing: "در حال بسته‌شدن…",
    },
    endNow: "پایان فوری",
    notifications: "اعلان‌ها",
    noticeLabels: {
      success: "موفق",
      warning: "هشدار",
      error: "خطا",
      info: "اطلاع",
    },
    now: "اکنون",
    complete: {
      title: "سفر کامل شد",
      description: (elapsed) => `خلاصه ذخیره شد · ${elapsed}`,
    },
    demo: {
      title: "فعالیت Toast",
      description:
        "همان فعالیت و اعلان‌ها روی یک سطح Toast؛ اعلان‌ها به‌جای کارت فعالیت نمایش داده می‌شوند و سپس فعالیت بازمی‌گردد.",
    },
    formatClock: formatClockFa,
  },
};

const NOTICE_TONE: Record<NoticeState, string> = {
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  error: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
};

function LiveElapsed({
  startedAt,
  format,
}: {
  startedAt: number;
  format: (seconds: number) => string;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return <span>{format(Math.max(0, Math.floor((now - startedAt) / 1000)))}</span>;
}

function ActivityBody({ startedAt, copy }: { startedAt: number; copy: ToastCopy }) {
  const activity = copy.activity;

  return (
    <div className="-mt-1 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/40 dark:text-black/40">
            {activity.nextStop}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-white dark:text-black">
            {activity.stopName}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/70 dark:bg-black/10 dark:text-black/60">
          {activity.eta}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10 dark:bg-black/10">
          <div className="h-full w-1/4 rounded-full bg-emerald-400" />
        </div>
        <span className="text-[11px] tabular-nums text-white/50 dark:text-black/50">
          {activity.progress}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 text-[11px] text-white/50 dark:text-black/50">
        <span>
          {activity.passengers(PASSENGERS)} · {activity.duration}
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          <span className="opacity-60">{activity.elapsed}</span>
          <LiveElapsed startedAt={startedAt} format={copy.formatClock} />
        </span>
      </div>
    </div>
  );
}

export interface ToastActivityDemoProps {
  locale?: Locale;
}

export function ToastActivityDemo({ locale = "en" }: ToastActivityDemoProps) {
  const copy = TOAST_COPY[locale];
  const [phase, setPhase] = useState<Phase>("idle");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [noticeQueue, setNoticeQueue] = useState<ToastNotice[]>([]);
  const noticeIdRef = useRef(0);
  const currentNotice = noticeQueue[0];

  const showActivity = useCallback(() => {
    if (!startedAt) return;
    sileo.success({
      title: copy.activityTitle,
      description: <ActivityBody copy={copy} startedAt={startedAt} />,
      icon: <span className="block size-2 rounded-full bg-emerald-400" />,
      duration: ACTIVITY_DURATION,
      autopilot: { expand: 0, collapse: 0 },
      position: "top-center",
      styles: copy.dir === "rtl" ? { description: "text-right!" } : undefined,
    });
  }, [copy, startedAt]);

  const showNotice = useCallback(
    (notice: ToastNotice) => {
      sileo[notice.state]({
        title: notice.title,
        description: (
          <span className="flex items-end justify-between gap-3">
            <span>{notice.description}</span>
            <span className="shrink-0 text-[11px] opacity-60">{copy.now}</span>
          </span>
        ),
        duration: NOTICE_DURATION,
        autopilot: { expand: 0, collapse: 0 },
        position: "top-center",
        styles: copy.dir === "rtl" ? { description: "text-right!" } : undefined,
      });
    },
    [copy],
  );

  useEffect(() => {
    sileo.clear();
    return () => sileo.clear();
  }, []);

  useEffect(() => {
    if (phase !== "running" || currentNotice) return;
    showActivity();
  }, [currentNotice, phase, showActivity]);

  useEffect(() => {
    if (!currentNotice) return;
    showNotice(currentNotice);
    const timer = window.setTimeout(() => {
      setNoticeQueue((current) => current.slice(1));
    }, NOTICE_HOLD);
    return () => window.clearTimeout(timer);
  }, [currentNotice, showNotice]);

  useEffect(() => {
    if (phase !== "finishing") return;
    const timer = window.setTimeout(() => {
      sileo.clear();
      setPhase("idle");
    }, FINISH_HOLD);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const start = () => {
    setNoticeQueue([]);
    setStartedAt(Date.now());
    setPhase("running");
  };

  const complete = () => {
    if (phase !== "running") return;
    const elapsed = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
    const elapsedLabel = copy.formatClock(elapsed);
    setNoticeQueue([]);
    setStartedAt(null);
    setPhase("finishing");
    sileo.success({
      title: copy.complete.title,
      description: copy.complete.description(elapsedLabel),
      duration: FINISH_HOLD + 200,
      autopilot: { expand: 0, collapse: 0 },
      position: "top-center",
    });
  };

  const stop = () => {
    setNoticeQueue([]);
    setStartedAt(null);
    setPhase("idle");
    sileo.clear();
  };

  const enqueueNotice = (state: NoticeState) => {
    if (phase !== "running") return;
    const config = copy.notices[state];
    const notice: ToastNotice = {
      id: ++noticeIdRef.current,
      state,
      title: config.title,
      description: config.description,
      priority: config.priority,
    };

    setNoticeQueue((current) => {
      if (current.some((item) => item.title === notice.title)) return current;
      if (notice.priority === "high" && current.length > 0) {
        return [current[0], notice, ...current.slice(1)];
      }
      return [...current, notice];
    });
  };

  const statusKey =
    phase === "idle"
      ? "idle"
      : phase === "finishing"
        ? "finishing"
        : currentNotice
          ? "notice"
          : "activity";
  const statusTone =
    phase === "idle"
      ? "bg-accent text-muted-foreground"
      : phase === "finishing"
        ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
        : currentNotice
          ? NOTICE_TONE[currentNotice.state]
          : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";

  const primaryLabel =
    phase === "running"
      ? copy.primary.complete
      : phase === "finishing"
        ? copy.primary.closing
        : copy.primary.start;

  return (
    <div
      dir={copy.dir}
      className="flex flex-col gap-3 rounded-xl border border-border bg-accent/40 p-3.5"
    >
      <div>
        <p className="text-xs font-semibold">{copy.demo.title}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {copy.demo.description}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span
          className={`rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${statusTone}`}
        >
          {copy.status[statusKey]}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {noticeQueue.length > 0 ? copy.queue(noticeQueue.length) : copy.oneSurface}
        </span>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={phase === "running" ? complete : start}
          disabled={phase === "finishing"}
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
          {copy.endNow}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {copy.notifications}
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
              {copy.noticeLabels[state]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
