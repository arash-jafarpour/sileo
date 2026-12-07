import Link from "next/link";

import { ToastActivityDemo } from "@/lib/toast-activity-demo";

export default function PersianToastPlayground() {
  return (
    <main dir="rtl" className="flex flex-1 flex-col items-center justify-center gap-10 py-10">
      <div className="text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          سطح Toast سایلو
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tighter sm:text-5xl">
          فعالیت Toast<span className="text-neutral-300">.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-neutral-400">
          همان فعالیت و اعلان‌ها، این بار با کامپوننت Toast موجود. بدون جزیره.
        </p>
      </div>

      <div className="w-full max-w-md px-6">
        <ToastActivityDemo locale="fa" />
      </div>

      <div className="flex items-center gap-4">
        <Link
          href="/play/toast"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          نسخه انگلیسی
        </Link>
        <Link
          href="/play"
          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          نسخه جزیره
        </Link>
      </div>
    </main>
  );
}
