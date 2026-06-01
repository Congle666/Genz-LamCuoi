import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  footer?: ReactNode;
}

const sizes = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Modal({ open, onClose, title, children, size = "md", footer }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-ink-900/60 dark:bg-ink-950/80 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        className={cn(
          "relative bg-white dark:bg-plum-800 rounded-2xl shadow-soft-lg w-full overflow-hidden animate-slide-up border border-cream-200 dark:border-plum-700",
          sizes[size]
        )}
      >
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-cream-200 dark:border-plum-700">
            <h3 className="font-display text-lg font-bold text-ink-900 dark:text-cream-100">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-cream-100 dark:hover:bg-plum-700 text-ink-500 dark:text-cream-200/70 transition-colors"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="px-6 py-5 max-h-[70vh] overflow-y-auto text-ink-700 dark:text-cream-200">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-cream-200 dark:border-plum-700 bg-cream-50 dark:bg-plum-900/50">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
