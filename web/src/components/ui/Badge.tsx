import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "primary" | "secondary" | "success" | "warning" | "danger" | "gray";

const tones: Record<Tone, string> = {
  primary:   "bg-blush-100 dark:bg-blush-900/40   text-blush-700  dark:text-blush-300",
  secondary: "bg-gold-100  dark:bg-gold-900/40    text-gold-700   dark:text-gold-300",
  success:   "bg-sage-100  dark:bg-sage-900/40    text-sage-700   dark:text-sage-300",
  warning:   "bg-amber-100 dark:bg-amber-900/40   text-amber-700  dark:text-amber-300",
  danger:    "bg-red-100   dark:bg-red-900/40     text-red-700    dark:text-red-300",
  gray:      "bg-ink-100   dark:bg-plum-700       text-ink-700    dark:text-cream-200",
};

export function Badge({
  children,
  tone = "gray",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
