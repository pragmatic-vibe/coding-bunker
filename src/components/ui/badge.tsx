import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.055] px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.13em] text-slate-300",
        className,
      )}
      {...props}
    />
  );
}
