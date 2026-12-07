import Link from "next/link";

import { ToastActivityDemo } from "@/lib/toast-activity-demo";

export default function ToastPlayground() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-10 py-10">
      <div className="text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          Sileo toast surface
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tighter sm:text-5xl">
          Toast activity<span className="text-neutral-300">.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-neutral-400">
          The same activity and notification behavior, rendered by the existing toast component. No
          island.
        </p>
      </div>

      <div className="w-full max-w-md px-6">
        <ToastActivityDemo />
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/play"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Island version
        </Link>
        <Link
          href="/play/toast/fa"
          dir="rtl"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          نسخه فارسی
        </Link>
      </div>
    </main>
  );
}
